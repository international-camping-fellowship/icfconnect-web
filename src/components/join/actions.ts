"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isLocale, defaultLocale, locales, type Locale } from "@/i18n/config";
import { adminDb } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/server";
import { requestLoginCode, logAction } from "@/lib/members/login-code";
import { findPerson, getViewer, normalizeEmail } from "@/lib/members/viewer";
import { countryField, memberFields, optionalText } from "@/lib/members/fields";
import { JOIN_KINDS, PRICES, type JoinKind } from "@/lib/members/periods";
import { completeApplication, sendApplicationMails, totalOf, type Application } from "@/lib/members/applications";
import { money } from "@/lib/members/welcome";

// Formulario único de alta y renovación (/membership/join). Ver docs/miembros.md, "Fase 3".
// Quien ya tiene una membresía entra con su código para renovarla; quien es nuevo llena el formulario sin código.

export type JoinState = {
  step: "email" | "code" | "form" | "done";
  email: string;
  status?: "invalid-email" | "wait" | "error" | "bad-code" | "invalid" | "not-yours";
  result?: "affiliate" | "pending";
  total?: string;
  at?: number;
};

const localeOf = (v: FormDataEntryValue | null): Locale => (typeof v === "string" && isLocale(v) ? v : defaultLocale);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const amountField = z.string().trim().default("").transform((v) => (v === "" ? 0 : Number(v.replace(",", "."))))
  .refine((v) => Number.isFinite(v) && v >= 0 && v < 100000);
const contactFields = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: optionalText(40),
  country: countryField,
  language: z.enum(locales),
});
const orgFields = memberFields.pick({ name: true, country: true, city: true, website: true, founding_year: true, phone: true, in_directory: true });

/** Vuelve a la página con lo elegido, ya con la sesión abierta. */
function backToForm(locale: Locale, form: FormData): never {
  const choice = String(form.get("choice") ?? "");
  const kind = choice.startsWith("new:") ? choice.slice(4) : "";
  redirect(`/${locale}/membership/join${kind ? `?kind=${kind}` : ""}#apply`);
}

export async function joinAction(prev: JoinState, form: FormData): Promise<JoinState> {
  const locale = localeOf(form.get("locale"));
  const intent = String(form.get("intent") ?? "");
  const now = Date.now();

  if (intent === "restart") return { step: "email", email: prev.email };

  // 1. Correo: si ya es de la ICF (membresía, Affiliate…) se manda un código; si es nuevo, sigue al formulario.
  if (intent === "email" || intent === "resend") {
    const email = normalizeEmail(String(form.get("email") ?? prev.email));
    if (!EMAIL.test(email)) return { step: "email", email, status: "invalid-email", at: now };
    try {
      const r = await requestLoginCode(email, locale);
      if (r === "unknown") return { step: "form", email, at: now };
      if (r === "wait") return { step: intent === "resend" ? "code" : "email", email, status: "wait", at: now };
      return { step: "code", email, at: now };
    } catch (e) {
      console.error("join email", e);
      return { step: "email", email, status: "error", at: now };
    }
  }

  // 2. Código: abre la sesión y vuelve a la página, ya con sus membresías para renovar.
  if (intent === "verify") {
    const token = String(form.get("code") ?? "").replace(/\D/g, "");
    if (token.length !== 6) return { step: "code", email: prev.email, status: "bad-code", at: now };
    const auth = await sessionClient();
    const { error } = await auth.auth.verifyOtp({ email: prev.email, token, type: "email" });
    if (error) return { step: "code", email: prev.email, status: "bad-code", at: now };
    const person = await findPerson(prev.email);
    if (person) await logAction({ id: person.id, email: prev.email }, "sign_in", "people", person.id);
    backToForm(locale, form);
  }

  // 3. Enviar la solicitud.
  if (String(form.get("company_url") ?? "") !== "") return { step: "done", email: prev.email, result: "pending", at: now }; // robot
  const viewer = await getViewer();
  const email = viewer?.email ?? normalizeEmail(prev.email);
  if (!EMAIL.test(email)) return { step: "email", email, status: "invalid-email", at: now };
  if (!viewer) {
    // Un correo que ya es de la ICF necesita su código (no se puede renovar ni cambiar datos ajenos sin él).
    const known = await requestLoginCode(email, locale).catch(() => "error" as const);
    if (known !== "unknown") return { step: "code", email, status: known === "wait" ? "wait" : undefined, at: now };
  }

  const choice = String(form.get("choice") ?? "");
  const renewId = choice.startsWith("renew:") ? choice.slice(6) : null;
  const renewing = renewId ? viewer?.memberships.find((m) => m.id === renewId) : null;
  if (renewId && !renewing) return { step: "form", email, status: "not-yours", at: now };
  const kind = (renewing?.kind ?? choice.slice(4)) as JoinKind;
  if (!JOIN_KINDS.includes(kind)) return { step: "form", email, status: "invalid", at: now };

  const raw = Object.fromEntries(form);
  const contact = contactFields.safeParse({
    full_name: raw.full_name ?? "", phone: raw.phone ?? "", country: raw.contact_country ?? "", language: raw.language ?? locale,
  });
  if (!contact.success) return { step: "form", email, status: "invalid", at: now };
  let member: Record<string, unknown> = {};
  if (kind === "camp" || kind === "association" || kind === "business") {
    const org = orgFields.safeParse({ ...raw, website: raw.website ?? "", founding_year: raw.founding_year ?? "", phone: raw.org_phone ?? "",
      city: raw.city ?? "", country: raw.country ?? "" });
    if (!org.success) return { step: "form", email, status: "invalid", at: now };
    member = org.data;
  } else if (kind === "individual") {
    member = { name: contact.data.full_name, country: contact.data.country, in_directory: raw.in_directory === "on" };
  }
  const donations = z.object({ donation_amount: amountField, bowker_amount: amountField }).safeParse(raw);
  if (!donations.success) return { step: "form", email, status: "invalid", at: now };
  const free = kind === "affiliate";
  const db = adminDb();

  // No más de 5 solicitudes por correo en una hora.
  const since = new Date(now - 3600_000).toISOString();
  const { count } = await db.from("membership_applications").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since);
  if ((count ?? 0) >= 5) return { step: "form", email, status: "wait", at: now };

  const { data: created, error } = await db.from("membership_applications").insert({
    kind, renew_member_id: renewing?.id ?? null, email, contact: contact.data, member,
    duration_years: PRICES[kind].years, amount: PRICES[kind].amount,
    donation_amount: free ? 0 : donations.data.donation_amount, bowker_amount: free ? 0 : donations.data.bowker_amount,
    currency: "USD", method: free ? "none" : "bank_transfer", locale,
  }).select("*").single();
  if (error || !created) {
    console.error("join insert", error);
    return { step: "form", email, status: "error", at: now };
  }
  const app = created as Application;
  try {
    if (free) {
      await completeApplication(app.id, { method: "none", amount: 0, donation_amount: 0, bowker_amount: 0, currency: "USD" },
        { id: viewer?.person.id ?? null, email: "website" });
      return { step: "done", email, result: "affiliate", at: now };
    }
    await sendApplicationMails(app, String(member.name ?? contact.data.full_name), renewing?.name);
  } catch (e) {
    console.error("join submit", e);
    return { step: "form", email, status: "error", at: now };
  }
  return { step: "done", email, result: "pending", total: money(totalOf(app), "USD"), at: now };
}
