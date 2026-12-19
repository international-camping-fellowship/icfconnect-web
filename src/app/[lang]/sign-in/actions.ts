"use server";

import { redirect } from "next/navigation";
import { isLocale, defaultLocale, type Locale } from "@/i18n/config";
import { sessionClient } from "@/lib/supabase/server";
import { requestLoginCode, logAction, type RequestResult } from "@/lib/members/login-code";
import { findPerson, normalizeEmail } from "@/lib/members/viewer";

export type SignInState = {
  step: "email" | "code";
  email: string;
  status?: RequestResult | "bad-code" | "invalid-email";
};

const localeOf = (v: FormDataEntryValue | null): Locale => (typeof v === "string" && isLocale(v) ? v : defaultLocale);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signInAction(prev: SignInState, form: FormData): Promise<SignInState> {
  const locale = localeOf(form.get("locale"));
  const intent = form.get("intent");

  if (intent === "restart") return { step: "email", email: prev.email };

  if (intent === "send" || intent === "resend") {
    const email = normalizeEmail(String(form.get("email") ?? prev.email));
    if (!EMAIL.test(email)) return { step: "email", email, status: "invalid-email" };
    let status: RequestResult;
    try {
      status = await requestLoginCode(email, locale);
    } catch (e) {
      console.error("requestLoginCode", e);
      status = "error";
    }
    return { step: status === "sent" || (status === "wait" && intent === "resend") ? "code" : "email", email, status };
  }

  // Verificar el código
  const email = prev.email;
  const token = String(form.get("code") ?? "").replace(/\D/g, "");
  if (token.length !== 6) return { step: "code", email, status: "bad-code" };
  const auth = await sessionClient();
  const { error } = await auth.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, status: "bad-code" };

  const person = await findPerson(email);
  if (person) await logAction({ id: person.id, email }, "sign_in", "people", person.id);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith(`/${locale}/`) ? next : `/${locale}/account`);
}

export async function signOutAction(form: FormData) {
  const locale = localeOf(form.get("locale"));
  const auth = await sessionClient();
  await auth.auth.signOut();
  redirect(`/${locale}/sign-in`);
}
