"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "../dictionaries";
import { signInAction, type SignInState } from "./actions";

const input = "mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 text-ink focus:border-forest-600 focus:outline-none";
const primary = "mt-4 w-full rounded-full bg-leaf-400 px-6 py-3 font-semibold text-forest-900 hover:bg-leaf-500 disabled:opacity-60";

export default function SignInForm({ locale, t, next }: { locale: Locale; t: Dictionary["signIn"]; next?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, { step: "email", email: "" });
  const message = state.status && state.status !== "sent" ? t.status[state.status] : null;

  return (
    <form action={action} className="mt-6">
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}

      {state.step === "email" ? (
        <>
          <label htmlFor="email" className="text-sm font-medium text-forest-800">{t.email}</label>
          <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state.email}
            placeholder="name@example.org" className={input} />
          <button name="intent" value="send" disabled={pending} className={primary}>{pending ? t.sending : t.send}</button>
          {message && (
            <p role="alert" className="mt-4 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">
              {message}
              {state.status === "unknown" && (
                <> <Link href={`/${locale}/membership/join`} className="font-semibold underline underline-offset-4">{t.join}</Link></>
              )}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="rounded-xl bg-mint-200/60 px-4 py-3 text-sm text-forest-900">
            {t.codeSent} <strong>{state.email}</strong>
          </p>
          <label htmlFor="code" className="mt-4 block text-sm font-medium text-forest-800">{t.code}</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7}
            required autoFocus className={`${input} text-center text-2xl tracking-[0.5em]`} />
          <button name="intent" value="verify" disabled={pending} className={primary}>{t.enter}</button>
          {message && <p role="alert" className="mt-4 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{message}</p>}
          <div className="mt-4 flex justify-between text-sm">
            <button name="intent" value="restart" formNoValidate className="text-forest-600 underline underline-offset-4">{t.otherEmail}</button>
            <button name="intent" value="resend" formNoValidate className="text-forest-600 underline underline-offset-4">{t.resend}</button>
          </div>
        </>
      )}
    </form>
  );
}
