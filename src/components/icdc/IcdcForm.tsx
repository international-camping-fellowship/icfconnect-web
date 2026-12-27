"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { useFormAction } from "@/components/members/useFormAction";
import { CountrySelect, fieldClass, labelClass, type Country } from "@/components/members/MemberFields";
import { icdcRegisterAction, type IcdcState } from "./actions";

// Inscripción a un taller ICDC: elegir el taller, correo (código si ya es de la ICF) y datos con dos referencias.

export type OpenEvent = {
  id: string; kind: "icdc" | "ttt"; title: string; dates: string; place: string; deadline: string | null;
  languages: { code: string; label: string; official: boolean }[]; description: string | null; price: string | null;
  organizer: string | null; full: boolean;
};

const card = "rounded-2xl border border-forest-800/10 bg-white p-6";
const primary = "rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60";

export default function IcdcForm({ locale, dict, countries, events, signedIn, person, initialEvent }: {
  locale: Locale; dict: Dictionary; countries: Country[]; events: OpenEvent[];
  signedIn: string | null; person: { full_name: string | null; phone: string | null; country: string | null } | null;
  initialEvent: string;
}) {
  const t = dict.icdc.reg;
  const j = dict.join;
  const a = dict.account;
  const [state, action, pending] = useFormAction<IcdcState>(icdcRegisterAction, { step: signedIn ? "form" : "email", email: signedIn ?? "" });
  const [eventId, setEventId] = useState(initialEvent || events[0]?.id || "");
  const event = events.find((e) => e.id === eventId);
  const comm = event?.languages.filter((l) => l.official) ?? [];
  const message = state.status ? t.status[state.status] : null;
  const showForm = state.step === "form";

  if (!events.length) return <p className="rounded-2xl bg-sand-100 p-8 text-ink/80">{t.none}</p>;
  if (state.step === "done") {
    return (
      <div id="register" className="scroll-mt-24 rounded-2xl bg-leaf-200/60 p-8 text-forest-900">
        <p className="font-serif text-2xl text-forest-800">{t.doneTitle}</p>
        <p className="mt-3">{t.done.replace("{course}", state.course ?? "")}</p>
        <p className="mt-6 text-sm"><Link href={`/${locale}/account`} className="font-semibold underline underline-offset-4">{j.goAccount}</Link></p>
      </div>
    );
  }

  return (
    <form id="register" onSubmit={action} className="scroll-mt-24 space-y-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="event" value={eventId} />
      <input type="text" name="company_url" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <fieldset className={card}>
        <legend className="sr-only">{t.choose}</legend>
        <h2 className="font-serif text-2xl text-forest-800">{t.choose}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {events.map((e) => (
            <label key={e.id} className={`cursor-pointer rounded-xl border p-4 ${eventId === e.id ? "border-forest-600 bg-leaf-200/40" : "border-forest-800/15"}`}>
              <input type="radio" name="pick" checked={eventId === e.id} onChange={() => setEventId(e.id)} className="sr-only" />
              {e.kind === "ttt" && <span className="mb-1 inline-block rounded-full bg-sun-300 px-2 py-0.5 text-xs font-semibold text-forest-900">{t.tttOnly}</span>}
              <span className="block font-semibold text-forest-800">{e.title}</span>
              <span className="block text-sm text-ink/70">{[e.dates, e.place].filter(Boolean).join(" · ")}</span>
              <span className="block text-xs text-ink/60">{t.languages} {e.languages.map((l) => l.label).join(", ")}</span>
              {e.deadline && <span className="block text-xs text-ink/60">{t.deadline.replace("{date}", e.deadline)}</span>}
              {e.full && <span className="block text-xs font-semibold text-forest-700">{t.full}</span>}
            </label>
          ))}
        </div>
        {event && (event.description || event.price || event.organizer) && (
          <div className="mt-5 rounded-xl bg-sand-50 p-4 text-sm text-ink/80">
            {event.description && <p className="whitespace-pre-line">{event.description}</p>}
            {event.price && <p className="mt-2"><strong>{t.price}</strong> {event.price}</p>}
            {event.organizer && <p className="mt-1"><strong>{t.organizer}</strong> {event.organizer}</p>}
            <p className="mt-2 text-xs text-ink/60">{t.paymentNote}</p>
          </div>
        )}
      </fieldset>

      <div className={card}>
        <h3 className="font-serif text-xl text-forest-800">{j.emailTitle}</h3>
        {signedIn ? (
          <p className="mt-2 text-sm text-ink/80">{j.signedInAs} <strong>{signedIn}</strong></p>
        ) : state.step === "code" ? (
          <>
            <p className="mt-2 rounded-xl bg-mint-200/60 px-4 py-3 text-sm text-forest-900">{j.codeSent} <strong>{state.email}</strong></p>
            <label className="mt-4 block"><span className={labelClass}>{dict.signIn.code}</span>
              <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus
                className={`${fieldClass} max-w-xs text-center text-2xl tracking-[0.5em]`} /></label>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button name="intent" value="verify" disabled={pending} className={primary}>{j.verify}</button>
              <button name="intent" value="restart" formNoValidate className="text-sm text-forest-600 underline underline-offset-4">{dict.signIn.otherEmail}</button>
              <button name="intent" value="resend" formNoValidate className="text-sm text-forest-600 underline underline-offset-4">{dict.signIn.resend}</button>
            </div>
          </>
        ) : showForm ? (
          <p className="mt-2 text-sm text-ink/80"><strong>{state.email}</strong>{" "}
            <button name="intent" value="restart" formNoValidate className="text-forest-600 underline underline-offset-4">{j.change}</button></p>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink/70">{t.emailLead}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <input name="email" type="email" required autoComplete="email" defaultValue={state.email} placeholder="name@example.org" className={`${fieldClass} mt-0 max-w-md flex-1`} />
              <button name="intent" value="email" disabled={pending} className={primary}>{pending ? j.sending : j.continue}</button>
            </div>
          </>
        )}
        {message && <p role="alert" className="mt-4 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{message}</p>}
      </div>

      {showForm && (
        <>
          <div className={card}>
            <h3 className="font-serif text-xl text-forest-800">{t.aboutYou}</h3>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <label className="block"><span className={labelClass}>{a.fullName}</span>
                <input name="full_name" required minLength={2} maxLength={120} defaultValue={person?.full_name ?? ""} autoComplete="name" className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{a.phone}</span>
                <input name="phone" maxLength={40} defaultValue={person?.phone ?? ""} autoComplete="tel" className={fieldClass} /></label>
              <CountrySelect value={person?.country} countries={countries} label={a.country} />
              <label className="block"><span className={labelClass}>{t.experience}</span>
                <input name="experience_years" type="number" min={0} max={80} className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{t.organization}</span>
                <input name="organization" required minLength={2} maxLength={200} className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{t.position}</span>
                <input name="position" required minLength={2} maxLength={120} className={fieldClass} /></label>
              {comm.length > 1 && (
                <label className="block"><span className={labelClass}>{t.commLanguage}</span>
                  <select name="comm_language" defaultValue={comm.find((l) => l.code === locale)?.code ?? comm[0].code} className={fieldClass}>
                    {comm.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                  </select></label>
              )}
            </div>
          </div>

          <div className={card}>
            <h3 className="font-serif text-xl text-forest-800">{t.references}</h3>
            <p className="mt-1 text-sm text-ink/70">{t.referencesHint}</p>
            {[1, 2].map((i) => (
              <fieldset key={i} className="mt-5 grid gap-4 md:grid-cols-2">
                <legend className="text-sm font-semibold text-forest-700">{t.reference} {i}</legend>
                <label className="block"><span className={labelClass}>{a.fullName}</span>
                  <input name={`ref${i}_name`} required minLength={2} maxLength={120} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{t.relationship}</span>
                  <input name={`ref${i}_relationship`} maxLength={120} placeholder={t.relationshipHint} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{a.email}</span>
                  <input name={`ref${i}_email`} type="email" required className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{a.phone}</span>
                  <input name={`ref${i}_phone`} maxLength={40} className={fieldClass} /></label>
              </fieldset>
            ))}
          </div>

          <div className={card}>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="icdc_public" defaultChecked className="mt-1 h-5 w-5 accent-forest-600" />
              <span className="text-sm text-forest-800">{t.public}</span>
            </label>
            {event?.kind === "ttt" && <p className="mt-4 rounded-xl bg-sun-300/30 px-4 py-3 text-sm text-forest-900">{t.tttNote}</p>}
            <p className="mt-4 text-sm text-ink/70">{t.reviewNote}</p>
            <button name="intent" value="submit" disabled={pending || !event} className={`${primary} mt-5`}>{pending ? j.sending : t.submit}</button>
          </div>
        </>
      )}
    </form>
  );
}
