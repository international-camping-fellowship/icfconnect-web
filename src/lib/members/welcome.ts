import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/mail";
import { countryName } from "@/lib/countries";
import { certificatePdf, invoicePdf, type InvoiceLine } from "./documents";
import { FILES, kitAttachments, saveDocument, storageFile, type Attachment } from "./kit";
import { emails, fill, settings, signatureHtml, templates, toHtml, type TemplateKey } from "./mail-texts";

// Paquete de bienvenida o renovación (lo que hacía Applications.gs): certificado, factura, logos con ™ y guía de marca,
// por correo desde membership@. Aparte (sendNotices): avisos a membership@, al tesorero por donaciones y por cada
// Business Affiliate nuevo.
// Fuera de producción, sendMail desvía todo a la dirección de prueba.

export const TYPE_LABEL: Record<string, string> = {
  camp: "Camp Membership", association: "Association Membership", business: "Business Affiliate", individual: "Individual Membership",
  affiliate: "Affiliate (free) + donation",
};
const WELCOME: Record<string, TemplateKey> = {
  camp: "welcome_camp", association: "welcome_association", business: "welcome_business", individual: "welcome_individual",
};
export const FUNDS = { butterfly: "ICF Butterfly Fund", bowker: "Bill & Jenny Bowker Scholarship Fund" } as const;
const METHOD: Record<string, string> = {
  bank_transfer: "Bank transfer", cash: "Cash", stripe: "Stripe", paypal: "PayPal", other: "Other", legacy: "Previous system",
  organizer: "Organizer",
};

/** 2027-03-05 → 05/03/2027, como en el Apps Script. */
export const ddmmyyyy = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");

export function money(amount: number, currency = "USD") {
  const n = amount.toLocaleString("en-US", { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return currency === "USD" ? `$${n} USD` : `${n} ${currency}`;
}

type Payment = {
  id: string; provider: string; amount: number | null; donation_amount: number; bowker_amount: number; currency: string;
  collected_by: string | null; provider_ref: string | null; note: string | null; paid_at: string | null;
};

export function paidWith(p: Payment) {
  const how = p.provider === "collector" ? `Collected by ${p.collected_by ?? "a member"}` : (METHOD[p.provider] ?? p.provider);
  return [how, p.provider_ref].filter(Boolean).join(" · ");
}

export type PackageResult =
  | { status: "sent"; deliveredTo: string }
  | { status: "skipped"; reason: "do-not-email" | "no-contact" }
  | { status: "failed"; message: string };

/** Datos de un periodo para los correos: miembro, contacto principal, pago, donaciones y los {{campos}}. */
async function periodContext(periodId: string) {
  const db = adminDb();
  const { data: period, error } = await db.from("membership_periods")
    .select("id, member_id, kind, start_date, expiry_date, duration_years, payment_id, members(name, country, do_not_email)")
    .eq("id", periodId).single();
  if (error || !period) throw new Error(error?.message ?? "periodo no encontrado");
  const member = period.members as unknown as { name: string; country: string | null; do_not_email: boolean };
  const { data: contacts } = await db.from("member_contacts")
    .select("is_primary, people(id, email, full_name, language, do_not_email)").eq("member_id", period.member_id);
  const contact = (contacts ?? []).sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.people as unknown as
    { id: string; email: string; full_name: string | null; language: string; do_not_email: boolean } | undefined;
  const payment = period.payment_id
    ? ((await db.from("payments").select("*").eq("id", period.payment_id).single()).data as Payment | null)
    : null;

  const [texts, conf] = await Promise.all([templates(), settings()]);
  const country = countryName(member.country, "en");
  const start = ddmmyyyy(period.start_date);
  const expiry = ddmmyyyy(period.expiry_date);
  const years = String(period.duration_years ?? "");
  const type = TYPE_LABEL[period.kind] ?? period.kind;
  const currency = payment?.currency ?? "USD";
  const donations = [
    { fund: FUNDS.butterfly, key: "thanks_butterfly" as const, amount: Number(payment?.donation_amount ?? 0) },
    { fund: FUNDS.bowker, key: "thanks_bowker" as const, amount: Number(payment?.bowker_amount ?? 0) },
  ].filter((d) => d.amount > 0);
  const values: Record<string, string> = {
    contact_name: contact?.full_name || member.name, contact_email: contact?.email ?? "", member_name: member.name, country,
    years, start_date: start, expiry_date: expiry, membership: type,
  };
  return { period, member, contact, payment, texts, conf, country, start, expiry, years, type, currency, donations, values };
}

/** Arma y manda el paquete de un periodo al contacto principal. `renewal`: usa el texto de renovación. */
export async function sendMembershipPackage(periodId: string, opts: { renewal: boolean; resend?: boolean }): Promise<PackageResult> {
  const db = adminDb();
  try {
    const { period, member, contact, payment, texts, conf, country, start, expiry, years, type, currency, donations, values } =
      await periodContext(periodId);

    // Documentos: el certificado siempre; la factura si hubo pago.
    const attachments: Attachment[] = [];
    const cert = await certificatePdf({ memberName: member.name, country, membershipType: type, startDate: start, expiryDate: expiry });
    const certPath = await saveDocument(`documents/${period.member_id}/certificate-${period.id}.pdf`, cert);
    if (!opts.resend) await db.from("documents").insert({ kind: "certificate", member_id: period.member_id, period_id: period.id, storage_path: certPath });
    attachments.push({ filename: `ICF Certificate ${member.name}.pdf`, content: Buffer.from(cert), contentType: "application/pdf" });

    const fee = Number(payment?.amount ?? 0);
    const total = fee + donations.reduce((s, d) => s + d.amount, 0);
    if (payment && total > 0) {
      const invoice = await invoiceFor(period, payment, { member, contact, country, type, start, expiry, years, fee, total, donations, conf, resend: opts.resend });
      attachments.push({ filename: `ICF Invoice ${invoice.number} ${member.name}.pdf`, content: Buffer.from(invoice.pdf), contentType: "application/pdf" });
    }

    if (!contact) return { status: "skipped", reason: "no-contact" };
    if (contact.do_not_email || member.do_not_email) return { status: "skipped", reason: "do-not-email" };

    const t = texts[opts.renewal ? "renewal" : (WELCOME[period.kind] ?? "welcome_camp")];
    const thanks = donations.map((d) => toHtml(texts[d.key].body, { amount: money(d.amount, currency) })).join("\n");
    const logo: Attachment = { filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" };
    const subject = fill(t.subject ?? "ICF Membership", values);
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">
${toHtml(t.body, values, { donation_thanks: thanks })}
${signatureHtml(conf.signature ?? "", "icf-logo")}</div>`;
    const { deliveredTo } = await sendMail({
      to: contact.email, subject, html, attachments: [...attachments, ...(await kitAttachments(contact.language)), logo],
    });
    await db.from("email_log").insert({
      kind: opts.renewal ? "renewal" : "welcome", ref: opts.resend ? null : period.id, member_id: period.member_id,
      person_id: contact.id, to_email: contact.email, delivered_to: deliveredTo, subject,
    });
    return { status: "sent", deliveredTo };
  } catch (e) {
    console.error("sendMembershipPackage", e);
    return { status: "failed", message: e instanceof Error ? e.message : String(e) };
  }
}

const PACKAGE_TEXT: Record<string, string> = {
  sent: "sent", skipped: "not sent (the member asked for no emails, or has no contact)", failed: "FAILED – please send it from the panel",
};

/**
 * Avisos internos de un alta o renovación (salen aunque no se mande el paquete al miembro):
 * a membership@ siempre, al tesorero por cada fondo con donación y, si es un Business Affiliate nuevo, al tesorero y a Alexia.
 */
export async function sendNotices(periodId: string, opts: { renewal: boolean; by: string; packageResult?: PackageResult }) {
  try {
    const { period, payment, texts, conf, currency, donations, values } = await periodContext(periodId);
    const fee = Number(payment?.amount ?? 0);
    const amounts = [fee > 0 ? `${money(fee, currency)} membership` : null, ...donations.map((d) => `${money(d.amount, currency)} ${d.fund}`)]
      .filter(Boolean).join(" + ");
    const summary = payment ? `${amounts || "No amount entered"} · ${paidWith(payment)}` : "No payment registered";
    await notice(texts.notice_membership, emails(conf.notify_membership), period.member_id, {
      ...values, event: opts.renewal ? "Renewal" : "New membership", payment_summary: summary, by: opts.by,
      package: opts.packageResult ? PACKAGE_TEXT[opts.packageResult.status] : "not sent (box unchecked)",
    }, conf.signature);
    for (const d of donations) {
      await notice(texts.notice_donation, emails(conf.notify_donations), period.member_id, {
        ...values, fund: d.fund, amount: money(d.amount, currency), payment: payment ? paidWith(payment) : "",
        paid_at: ddmmyyyy(payment?.paid_at),
      }, conf.signature);
    }
    if (period.kind === "business" && !opts.renewal) {
      await notice(texts.notice_business, emails(conf.notify_business), period.member_id, values, conf.signature);
    }
  } catch (e) {
    console.error("sendNotices", e); // un aviso que falla no detiene el alta
  }
}

type InvoiceCtx = {
  member: { name: string }; contact?: { email: string; full_name: string | null }; country: string; type: string;
  start: string; expiry: string; years: string; fee: number; total: number;
  donations: { fund: string; amount: number }[]; conf: Record<string, string>; resend?: boolean;
};

/** Factura con número correlativo por año (2026-0001…). Al reenviar se reusa la que ya existe. */
async function invoiceFor(period: { id: string; member_id: string }, payment: Payment, c: InvoiceCtx) {
  const db = adminDb();
  const year = Number((payment.paid_at ?? new Date().toISOString()).slice(0, 4));
  const { data: existing } = await db.from("documents").select("number, year").eq("kind", "invoice").eq("period_id", period.id).maybeSingle();
  const lines: InvoiceLine[] = [];
  if (c.fee > 0) lines.push({ label: `${c.type} – ${c.years} year(s) (${c.start} – ${c.expiry})`, amount: money(c.fee, payment.currency) });
  for (const d of c.donations) lines.push({ label: `${d.fund} donation`, amount: money(d.amount, payment.currency) });
  const make = (number: number, y: number) => invoicePdf({
    number: `${y}-${String(number).padStart(4, "0")}`, date: ddmmyyyy(payment.paid_at) || ddmmyyyy(new Date().toISOString()),
    from: (c.conf.invoice_from ?? "International Camping Fellowship").split("\n"), organization: c.member.name, country: c.country,
    contactName: c.contact?.full_name ?? "", email: c.contact?.email ?? "", lines, total: money(c.total, payment.currency),
    paidWith: paidWith(payment), signer: (c.conf.invoice_signer ?? "").split("\n"),
  });
  if (existing) {
    const pdf = await make(existing.number, existing.year);
    await saveDocument(`documents/${period.member_id}/invoice-${existing.year}-${existing.number}.pdf`, pdf);
    return { pdf, number: `${existing.year}-${String(existing.number).padStart(4, "0")}` };
  }
  // Contador por año en la base: un número usado nunca se repite, aunque después se borre la membresía.
  const { data: number, error: counterError } = await db.rpc("next_invoice_number", { y: year });
  if (counterError || typeof number !== "number") throw new Error(counterError?.message ?? "No se pudo asignar número de factura");
  const path = `documents/${period.member_id}/invoice-${year}-${number}.pdf`;
  const { error } = await db.from("documents").insert({ kind: "invoice", member_id: period.member_id, period_id: period.id, number, year, storage_path: path });
  if (error) throw new Error(error.message);
  const pdf = await make(number, year);
  await saveDocument(path, pdf);
  return { pdf, number: `${year}-${String(number).padStart(4, "0")}` };
}

async function notice(t: { subject: string | null; body: string } | undefined, to: string[], memberId: string | null,
  values: Record<string, string>, signature: string | undefined) {
  if (!t || !to.length) return;
  const subject = fill(t.subject ?? "ICF notice", values);
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">${toHtml(t.body, values)}${signatureHtml(signature ?? "")}</div>`;
  try {
    const { deliveredTo } = await sendMail({ to: to.join(", "), subject, html, fromName: "ICF Membership System" });
    await adminDb().from("email_log").insert({ kind: "notice", member_id: memberId, to_email: to[0], delivered_to: deliveredTo, subject });
  } catch (e) {
    console.error("notice", e); // un aviso que falla no detiene la bienvenida
  }
}

/** Bienvenida a un Affiliate nuevo (gratis, sin certificado ni factura) y aviso a membership@. */
export async function sendAffiliateWelcome(personId: string): Promise<PackageResult> {
  const db = adminDb();
  try {
    const { data: p } = await db.from("people").select("email, full_name, country, affiliate_since, do_not_email").eq("id", personId).single();
    if (!p) return { status: "skipped", reason: "no-contact" };
    const [texts, conf] = await Promise.all([templates(), settings()]);
    const values: Record<string, string> = {
      contact_name: p.full_name || "", member_name: p.full_name || p.email, contact_email: p.email, start_date: ddmmyyyy(p.affiliate_since),
      expiry_date: "", membership: "Affiliate", years: "", country: countryName(p.country, "en"), event: "New Affiliate",
      payment_summary: "Free", by: "ICF website", package: "welcome email",
    };
    const t = texts.welcome_affiliate;
    let result: PackageResult = { status: "skipped", reason: "do-not-email" };
    if (t && !p.do_not_email) {
      const subject = fill(t.subject ?? "Welcome to ICF", values);
      const logo: Attachment = { filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" };
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">${toHtml(t.body, values)}${signatureHtml(conf.signature ?? "", "icf-logo")}</div>`;
      const { deliveredTo } = await sendMail({ to: p.email, subject, html, attachments: [logo] });
      await db.from("email_log").insert({ kind: "welcome_affiliate", person_id: personId, to_email: p.email, delivered_to: deliveredTo, subject });
      result = { status: "sent", deliveredTo };
    }
    const n = texts.notice_membership;
    const to = emails(conf.notify_membership);
    if (n && to.length) {
      const subject = fill(n.subject ?? "New Affiliate", values);
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">${toHtml(n.body, values)}${signatureHtml(conf.signature ?? "")}</div>`;
      const { deliveredTo } = await sendMail({ to: to.join(", "), subject, html, fromName: "ICF Membership System" });
      await db.from("email_log").insert({ kind: "notice", person_id: personId, to_email: to[0], delivered_to: deliveredTo, subject });
    }
    return result;
  } catch (e) {
    console.error("sendAffiliateWelcome", e);
    return { status: "failed", message: e instanceof Error ? e.message : String(e) };
  }
}

/** Marca a la persona como Affiliate (si no lo era) y solo entonces manda la bienvenida. */
export async function registerAffiliate(personId: string) {
  const { data } = await adminDb().from("people").update({ affiliate_since: new Date().toISOString().slice(0, 10) })
    .eq("id", personId).is("affiliate_since", null).select("id");
  if (data?.length) await sendAffiliateWelcome(personId);
}

/** Donativo sin membresía (p. ej. un Affiliate): agradecimiento al donante y aviso al tesorero por cada fondo. */
export async function sendDonationNotices(paymentId: string, personId: string) {
  try {
    const db = adminDb();
    const [{ data: pay }, { data: p }, texts, conf] = await Promise.all([
      db.from("payments").select("*").eq("id", paymentId).single(),
      db.from("people").select("email, full_name, do_not_email").eq("id", personId).single(),
      templates(), settings(),
    ]);
    if (!pay || !p) return;
    const payment = pay as Payment;
    const donations = [
      { fund: FUNDS.butterfly, key: "thanks_butterfly" as const, amount: Number(payment.donation_amount ?? 0) },
      { fund: FUNDS.bowker, key: "thanks_bowker" as const, amount: Number(payment.bowker_amount ?? 0) },
    ].filter((d) => d.amount > 0);
    if (!donations.length) return;
    const name = p.full_name || p.email;
    if (!p.do_not_email) {
      const body = donations.map((d) => toHtml(texts[d.key].body, { amount: money(d.amount, payment.currency) })).join("\n");
      const logo: Attachment = { filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" };
      const subject = "Thank you for your donation to ICF";
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;"><p>Hello ${name.replace(/[<>&"]/g, "")},</p>${body}${signatureHtml(conf.signature ?? "", "icf-logo")}</div>`;
      const { deliveredTo } = await sendMail({ to: p.email, subject, html, attachments: [logo] });
      await db.from("email_log").insert({ kind: "donation_thanks", person_id: personId, to_email: p.email, delivered_to: deliveredTo, subject });
    }
    for (const d of donations) {
      await notice(texts.notice_donation, emails(conf.notify_donations), null, {
        fund: d.fund, member_name: `${name} (Affiliate)`, contact_name: name, contact_email: p.email,
        amount: money(d.amount, payment.currency), payment: paidWith(payment), paid_at: ddmmyyyy(payment.paid_at),
      }, conf.signature);
    }
  } catch (e) {
    console.error("sendDonationNotices", e);
  }
}
