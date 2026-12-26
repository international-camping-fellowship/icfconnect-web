import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/mail";
import { countryName } from "@/lib/countries";
import { logAction } from "./login-code";
import { createPeriod, personFor, renewalStart, todayIso, type ContactInput } from "./periods";
import { registerAffiliate, sendDonationNotices, sendMembershipPackage, sendNotices, money, TYPE_LABEL, type PackageResult } from "./welcome";
import { emails, fill, settings, signatureHtml, templates, toHtml } from "./mail-texts";
import { FILES, storageFile } from "./kit";
import { publishApplicationLogo } from "./logos";
import { MAX_EXTRA_CONTACTS } from "./delete";

// Solicitudes del formulario público /membership/join (fase 3, ver docs/miembros.md).
// Una solicitud queda "pending" hasta que se confirma el pago (panel, o Stripe/PayPal cuando haya llaves);
// al completarse crea o renueva la membresía con las mismas funciones del panel y manda paquete y avisos.

export type Application = {
  id: string; created_at: string; status: "pending" | "completed" | "cancelled";
  kind: "camp" | "association" | "business" | "individual" | "affiliate";
  renew_member_id: string | null; email: string;
  contact: { full_name: string | null; phone: string | null; country: string | null; language: string };
  member: Record<string, unknown>;
  duration_years: number; amount: number; donation_amount: number; bowker_amount: number; currency: string;
  method: string | null; provider_ref: string | null; locale: string;
  completed_at: string | null; completed_by: string | null; member_id: string | null; period_id: string | null; note: string | null;
  extra_contacts: string[]; logo_path: string | null; payer_only: boolean;
};

export const totalOf = (a: Pick<Application, "amount" | "donation_amount" | "bowker_amount">) =>
  Number(a.amount) + Number(a.donation_amount) + Number(a.bowker_amount);

export async function getApplication(id: string): Promise<Application | null> {
  const { data } = await adminDb().from("membership_applications").select("*").eq("id", id).maybeSingle();
  return data as Application | null;
}

const contactOf = (a: Application): ContactInput => ({
  email: a.email, full_name: a.contact.full_name, phone: a.contact.phone, country: a.contact.country, language: a.contact.language,
});

export type CompleteResult = { memberId: string | null; periodId: string | null; mail?: PackageResult };

/**
 * Completa una solicitud: Affiliate → marca a la persona como Affiliate; renovación → nuevo periodo desde que vence el
 * actual (o desde hoy si ya venció); nueva → crea la membresía con su contacto principal. Luego paquete y avisos.
 */
export async function completeApplication(
  id: string,
  payment: { method: string; amount: number; donation_amount: number; bowker_amount: number; currency: string;
    paid_at?: string | null; note?: string | null; provider_ref?: string | null; collected_by?: string | null },
  by: { id: string | null; email: string },
  opts: { sendPackage: boolean } = { sendPackage: true },
): Promise<CompleteResult> {
  const db = adminDb();
  // Se reserva la solicitud primero, para que dos confirmaciones al mismo tiempo no creen dos membresías.
  const { data: claimed } = await db.from("membership_applications")
    .update({ status: "completed", completed_at: new Date().toISOString(), completed_by: by.email })
    .eq("id", id).eq("status", "pending").select("*").maybeSingle();
  if (!claimed) throw new Error("La solicitud ya no está pendiente");
  const a = claimed as Application;
  try {
    const personId = await personFor(contactOf(a));

    if (a.kind === "affiliate") {
      // Gratis: queda como Affiliate al enviar el formulario. Si además donó, aquí se registra el donativo.
      await registerAffiliate(personId);
      if (payment.method !== "none" && payment.donation_amount + payment.bowker_amount > 0) {
        const { data: pay, error } = await db.from("payments").insert({
          purpose: "donation", person_id: personId, provider: payment.method, status: "paid", amount: 0,
          donation_amount: payment.donation_amount, bowker_amount: payment.bowker_amount, currency: payment.currency,
          collected_by: payment.collected_by ?? null, note: payment.note ?? null, provider_ref: payment.provider_ref ?? null,
          paid_at: payment.paid_at ?? new Date().toISOString(),
        }).select("id").single();
        if (error) throw new Error(error.message);
        await sendDonationNotices(pay.id, personId);
      }
      await logAction(by, "application_affiliate", "people", personId, { application: id, ...payment });
      return { memberId: null, periodId: null };
    }

    let memberId = a.renew_member_id;
    let start = todayIso();
    const member = { ...a.member };
    if (memberId) {
      const { data: current } = await db.from("member_status").select("expiry_date, active").eq("id", memberId).single();
      start = renewalStart(current?.active ? current.expiry_date : null);
      // Quien paga sin ser contacto (la empresa ya era miembro) no cambia datos ni contactos.
      if (!a.payer_only && Object.keys(member).length) await db.from("members").update(member).eq("id", memberId);
    } else {
      const { data: created, error } = await db.from("members").insert({ ...member, kind: a.kind }).select("id").single();
      if (error) throw new Error(error.message);
      memberId = created.id;
      const { error: e2 } = await db.from("member_contacts").insert({ member_id: memberId, person_id: personId, is_primary: true });
      if (e2) throw new Error(e2.message);
    }
    if (!a.payer_only) await addExtraContacts(memberId!, personId, a.extra_contacts ?? []);
    if (a.logo_path) await publishApplicationLogo(memberId!, a.logo_path).catch((e) => console.error("logo", e));
    const periodId = await createPeriod(memberId!, a.kind, {
      start_date: start, duration_years: a.duration_years, method: payment.method, amount: payment.amount,
      donation_amount: payment.donation_amount, bowker_amount: payment.bowker_amount, currency: payment.currency,
      paid_at: payment.paid_at ?? null, note: payment.note ?? null, provider_ref: payment.provider_ref ?? null,
      collected_by: payment.collected_by ?? null,
    }, "web");
    await db.from("membership_applications").update({ member_id: memberId, period_id: periodId }).eq("id", id);
    await logAction(by, "application_completed", "members", memberId!, { application: id, period: periodId, ...payment });
    const renewal = Boolean(a.renew_member_id);
    const mail = opts.sendPackage ? await sendMembershipPackage(periodId, { renewal }) : undefined;
    await sendNotices(periodId, { renewal, by: by.email, packageResult: mail });
    return { memberId, periodId, mail };
  } catch (e) {
    // Si algo falló, la solicitud vuelve a quedar pendiente para intentarlo otra vez.
    await db.from("membership_applications").update({ status: "pending", completed_at: null, completed_by: null }).eq("id", id);
    throw e;
  }
}

/** Correos de una solicitud que espera el pago: al solicitante (con las instrucciones) y aviso a membership@. */
export async function sendApplicationMails(a: Application, memberName: string, currentName?: string) {
  const [texts, conf] = await Promise.all([templates(), settings()]);
  const total = money(totalOf(a), a.currency);
  const values: Record<string, string> = {
    contact_name: a.contact.full_name || memberName, contact_email: a.email, member_name: memberName,
    membership: TYPE_LABEL[a.kind] ?? a.kind, years: String(a.duration_years), country: countryName(a.contact.country ?? (a.member.country as string) ?? null, "en"),
    total, method: a.method === "bank_transfer" ? "Bank transfer / other" : (a.method ?? ""),
    event: a.renew_member_id ? `Renewal of ${currentName ?? memberName}` : "New membership",
    payment_instructions: conf.payment_instructions ?? "",
  };
  const wrap = (inner: string, sig: string) =>
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">${inner}${sig}</div>`;
  const db = adminDb();
  try {
    const t = texts.application_received;
    if (t) {
      const subject = fill(t.subject ?? "Your ICF membership application", values);
      const logo = { filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" };
      const { deliveredTo } = await sendMail({ to: a.email, subject, html: wrap(toHtml(t.body, values), signatureHtml(conf.signature ?? "", "icf-logo")), attachments: [logo] });
      await db.from("email_log").insert({ kind: "application", ref: a.id, to_email: a.email, delivered_to: deliveredTo, subject });
    }
  } catch (e) { console.error("application_received", e); }
  try {
    const t = texts.notice_application;
    const to = emails(conf.notify_membership);
    if (t && to.length) {
      const subject = fill(t.subject ?? "New application", values);
      const { deliveredTo } = await sendMail({ to: to.join(", "), subject, html: wrap(toHtml(t.body, values), signatureHtml(conf.signature ?? "")), fromName: "ICF Membership System" });
      await db.from("email_log").insert({ kind: "notice", ref: a.id, to_email: to[0], delivered_to: deliveredTo, subject });
    }
  } catch (e) { console.error("notice_application", e); }
}

/** Agrega los contactos extra de la solicitud (reciben noticias; no entran a la zona de miembros), hasta el máximo. */
async function addExtraContacts(memberId: string, primaryId: string, list: string[]) {
  const db = adminDb();
  const { data: current } = await db.from("member_contacts").select("person_id").eq("member_id", memberId);
  let room = 1 + MAX_EXTRA_CONTACTS - (current ?? []).length;
  for (const email of list) {
    if (room <= 0) break;
    const personId = await personFor({ email, full_name: null, phone: null, country: null, language: "en" });
    if (personId === primaryId || (current ?? []).some((c) => c.person_id === personId)) continue;
    const { error } = await db.from("member_contacts").insert({ member_id: memberId, person_id: personId, is_primary: false });
    if (!error) room--;
  }
}
