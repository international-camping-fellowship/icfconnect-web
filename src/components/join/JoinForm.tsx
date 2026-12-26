"use client";

import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { useFormAction } from "@/components/members/useFormAction";
import { CountrySelect, TagPicker, fieldClass, labelClass, type Country } from "@/components/members/MemberFields";
import { INTERESTS, SEGMENTS } from "@/lib/members/tags";
import { InfoTip } from "@/components/members/InfoTip";
import { locales, localeNames } from "@/i18n/config";
import { joinAction, type JoinState } from "./actions";

// Formulario único de alta y renovación. Un solo camino: elegir, poner el correo (o ya haber entrado) y enviar.

export type Renewable = {
  id: string; kind: "camp" | "association" | "business" | "individual"; name: string; active: boolean;
  expiry: string | null; nextStart: string; nextExpiry: string;
  values: { name: string; country: string | null; city: string | null; website: string | null; founding_year: number | null; phone: string | null; in_directory: boolean;
    description: string | null; segments: string[]; interests: string[] };
  extras: string[];
};
type Kind = "affiliate" | "individual" | "camp" | "association" | "business";
const KINDS: Kind[] = ["affiliate", "individual", "camp", "association", "business"];

const card = "rounded-2xl border border-forest-800/10 bg-white p-6";
const primary = "rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60";

export default function JoinForm({ locale, dict, countries, signedIn, person, renewables, prices, initialChoice, guideUrl }: {
  locale: Locale; dict: Dictionary; countries: Country[];
  signedIn: string | null;
  person: { full_name: string | null; phone: string | null; country: string | null; language: string } | null;
  renewables: Renewable[];
  prices: Record<Kind, { amount: number; years: number }>;
  initialChoice: string;
  guideUrl: string;
}) {
  const t = dict.join;
  const a = dict.account;
  const [state, action, pending] = useFormAction<JoinState>(joinAction, { step: signedIn ? "form" : "email", email: signedIn ?? "" });
  const [choice, setChoice] = useState(initialChoice);
  const [donation, setDonation] = useState(0);
  const [bowker, setBowker] = useState(0);

  const renewing = renewables.find((r) => `renew:${r.id}` === choice);
  const kind: Kind = renewing?.kind ?? (choice.slice(4) as Kind);
  const price = prices[kind] ?? prices.camp;
  const isOrg = kind === "camp" || kind === "association" || kind === "business";
  const free = kind === "affiliate";
  const total = (free ? 0 : price.amount) + donation + bowker;
  const pays = total > 0; // un Affiliate solo paga si dona algo
  const extraRoom = 3 - (renewing?.extras.length ?? 0);
  const date = (d: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(d));
  const usd = (n: number) => `US$${n.toLocaleString(locale, { maximumFractionDigits: 2 })}`;
  const showForm = state.step === "form";
  const message = state.status ? t.status[state.status] : null;
  const num = (v: string) => { const n = Number(v.replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : 0; };

  if (state.step === "done") {
    return (
      <div id="apply" className="scroll-mt-24 rounded-2xl bg-leaf-200/60 p-8 text-forest-900">
        <p className="font-serif text-2xl text-forest-800">{state.result === "affiliate" ? t.doneAffiliateTitle : t.donePendingTitle}</p>
        <p className="mt-3">{state.result === "affiliate" ? t.doneAffiliate : t.donePending.replace("{total}", state.total ?? "")}</p>
        {state.result === "pending" && <p className="mt-3 text-sm">{t.donePendingNext}</p>}
        {state.result === "affiliate-pending" && <p className="mt-3 text-sm">{t.doneAffiliateDonation}</p>}
        <p className="mt-6 text-sm">
          <Link href={`/${locale}/account`} className="font-semibold underline underline-offset-4">{t.goAccount}</Link>
        </p>
      </div>
    );
  }

  return (
    <form id="apply" onSubmit={action} className="scroll-mt-24 space-y-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="choice" value={choice} />
      {/* Campo trampa para robots: las personas no lo ven */}
      <input type="text" name="company_url" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.title}</h2>
        <p className="mt-1 text-sm text-ink/70">{t.lead}</p>

        {renewables.length > 0 && (
          <fieldset className="mt-5">
            <legend className={labelClass}>{t.renewLabel}</legend>
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              {renewables.map((r) => (
                <label key={r.id} className={`cursor-pointer rounded-xl border p-4 ${choice === `renew:${r.id}` ? "border-forest-600 bg-leaf-200/40" : "border-forest-800/15"}`}>
                  <input type="radio" name="pick" checked={choice === `renew:${r.id}`} onChange={() => setChoice(`renew:${r.id}`)} className="sr-only" />
                  <span className="block font-semibold text-forest-800">{t.renew} {r.name}</span>
                  <span className="block text-xs text-ink/60">{a.kinds[r.kind]} · {r.active ? `${a.activeUntil} ${date(r.expiry!)}` : `${a.expiredOn} ${r.expiry ? date(r.expiry) : "—"}`}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="mt-5">
          <legend className={labelClass}>{renewables.length ? t.newLabelMore : t.newLabel}</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {KINDS.map((k) => (
              <label key={k} className={`cursor-pointer rounded-xl border p-4 ${choice === `new:${k}` ? "border-forest-600 bg-leaf-200/40" : "border-forest-800/15"}`}>
                <input type="radio" name="pick" checked={choice === `new:${k}`} onChange={() => setChoice(`new:${k}`)} className="sr-only" />
                <span className="block font-semibold text-forest-800">{k === "affiliate" ? t.affiliate : a.kinds[k]}</span>
                <span className="block text-sm text-ink/70">
                  {prices[k].amount === 0 ? t.free : usd(prices[k].amount)} · {t.years.replace("{n}", String(prices[k].years))}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {/* Correo: con sesión ya se sabe; si no, se pide (y si ya es de la ICF, se manda un código) */}
      <div className={card}>
        <h3 className="font-serif text-xl text-forest-800">{t.emailTitle}</h3>
        {signedIn ? (
          <p className="mt-2 text-sm text-ink/80">{t.signedInAs} <strong>{signedIn}</strong></p>
        ) : state.step === "code" ? (
          <>
            <p className="mt-2 rounded-xl bg-mint-200/60 px-4 py-3 text-sm text-forest-900">{t.codeSent} <strong>{state.email}</strong></p>
            <label className="mt-4 block"><span className={labelClass}>{dict.signIn.code}</span>
              <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus
                className={`${fieldClass} max-w-xs text-center text-2xl tracking-[0.5em]`} /></label>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button name="intent" value="verify" disabled={pending} className={primary}>{t.verify}</button>
              <button name="intent" value="restart" formNoValidate className="text-sm text-forest-600 underline underline-offset-4">{dict.signIn.otherEmail}</button>
              <button name="intent" value="resend" formNoValidate className="text-sm text-forest-600 underline underline-offset-4">{dict.signIn.resend}</button>
            </div>
          </>
        ) : showForm ? (
          <p className="mt-2 text-sm text-ink/80">
            <strong>{state.email}</strong>{" "}
            <button name="intent" value="restart" formNoValidate className="text-forest-600 underline underline-offset-4">{t.change}</button>
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink/70">{t.emailLead}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <input name="email" type="email" required autoComplete="email" defaultValue={state.email} placeholder="name@example.org" className={`${fieldClass} mt-0 max-w-md flex-1`} />
              <button name="intent" value="email" disabled={pending} className={primary}>{pending ? t.sending : t.continue}</button>
            </div>
          </>
        )}
        {message && state.status !== "duplicates" && <p role="alert" className="mt-4 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{message}</p>}
      </div>

      {showForm && (
        <>
          {isOrg && (
            <div className={card}>
              <h3 className="font-serif text-xl text-forest-800">{kind === "business" ? t.companyTitle : t.orgTitle}</h3>
              <div className="mt-4 grid gap-5 md:grid-cols-2" key={choice}>
                <label className="block md:col-span-2"><span className={labelClass}>{a.name}</span>
                  <input name="name" required minLength={2} maxLength={160} defaultValue={renewing?.values.name ?? ""} className={fieldClass} /></label>
                <CountrySelect value={renewing?.values.country ?? person?.country} countries={countries} label={a.country} />
                <label className="block"><span className={labelClass}>{a.city}</span>
                  <input name="city" maxLength={120} defaultValue={renewing?.values.city ?? ""} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{a.website}</span>
                  <input name="website" maxLength={200} defaultValue={renewing?.values.website ?? ""} placeholder="www.example.org" className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{a.foundingYear}</span>
                  <input name="founding_year" type="number" min={1800} max={new Date().getFullYear()} defaultValue={renewing?.values.founding_year ?? ""} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{a.phone}</span>
                  <input name="org_phone" maxLength={40} defaultValue={renewing?.values.phone ?? ""} className={fieldClass} /></label>
                <label className="block md:col-span-2"><span className={labelClass}>{kind === "business" ? t.businessDescription : a.description}</span>
                  <textarea name="description" rows={4} maxLength={1200} required={kind === "business"} minLength={kind === "business" ? 30 : undefined}
                    defaultValue={renewing?.values.description ?? ""} className={fieldClass} />
                  {kind === "business" && <span className="mt-1 block text-xs text-ink/60">{t.businessDescriptionHint}</span>}</label>
                {kind === "business" && (
                  <label className="block md:col-span-2"><span className={labelClass}>{t.logo}</span>
                    <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" required={!renewing}
                      className="mt-1 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-leaf-200 file:px-4 file:py-2 file:font-semibold file:text-forest-900" />
                    <span className="mt-1 block text-xs text-ink/60">{renewing ? t.logoRenewHint : t.logoHint}</span></label>
                )}
                <TagPicker name="segments" title={dict.tags.segmentsTitle} options={SEGMENTS} labels={dict.tags.segments} selected={renewing?.values.segments ?? []} />
                <TagPicker name="interests" title={dict.tags.interestsTitle} options={INTERESTS} labels={dict.tags.interests} selected={renewing?.values.interests ?? []} />
                <label className="flex items-center gap-3 md:col-span-2">
                  <input type="checkbox" name="in_directory" defaultChecked={renewing?.values.in_directory ?? true} className="h-5 w-5 accent-forest-600" />
                  <span className="text-sm text-forest-800">{a.inDirectory}</span>
                </label>
              </div>
            </div>
          )}

          <div className={card}>
            <h3 className="font-serif text-xl text-forest-800">{isOrg ? t.contactTitle : t.youTitle}</h3>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <label className="block"><span className={labelClass}>{a.fullName}</span>
                <input name="full_name" required minLength={2} maxLength={120} defaultValue={person?.full_name ?? ""} className={fieldClass} /></label>
              <label className="block"><span className={labelClass}>{a.phone}</span>
                <input name="phone" maxLength={40} defaultValue={person?.phone ?? ""} className={fieldClass} /></label>
              {!isOrg && <CountrySelect name="contact_country" value={person?.country} countries={countries} label={a.country} />}
              <label className="block"><span className={labelClass}>{a.language}</span>
                <select name="language" defaultValue={person?.language ?? locale} className={fieldClass}>
                  {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
                </select></label>
              {kind === "individual" && (
                <label className="flex items-center gap-3 md:col-span-2">
                  <input type="checkbox" name="in_directory" defaultChecked={renewing?.values.in_directory ?? true} className="h-5 w-5 accent-forest-600" />
                  <span className="text-sm text-forest-800">{a.inDirectory}</span>
                </label>
              )}
            </div>
            <p className="mt-3 text-xs text-ink/60">{a.emailLoginHint}</p>
            {kind !== "affiliate" && extraRoom > 0 && (
              <div className="mt-6">
                <p className={labelClass}>{a.extraContacts}</p>
                <p className="text-xs text-ink/60">{t.extrasLead}</p>
                {renewing && renewing.extras.length > 0 && <p className="mt-2 text-xs text-ink/70">{t.extrasNow} {renewing.extras.join(", ")}</p>}
                <div className="mt-2 grid gap-3 md:grid-cols-3">
                  {Array.from({ length: extraRoom }, (_, i) => (
                    <input key={i} name={`extra_email_${i + 1}`} type="email" placeholder="name@example.org" className={`${fieldClass} mt-0`} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {(
            <div className={card}>
              <h3 className="font-serif text-xl text-forest-800">{t.donateTitle}</h3>
              <p className="mt-1 text-sm text-ink/70">{t.donateLead}</p>
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                <label className="block"><span className={labelClass}>{t.butterfly}<InfoTip text={dict.funds.butterfly} /></span>
                  <input name="donation_amount" inputMode="decimal" placeholder="0" onChange={(e) => setDonation(num(e.target.value))} className={fieldClass} /></label>
                <label className="block"><span className={labelClass}>{t.bowker}<InfoTip text={dict.funds.bowker} /></span>
                  <input name="bowker_amount" inputMode="decimal" placeholder="0" onChange={(e) => setBowker(num(e.target.value))} className={fieldClass} /></label>
              </div>
            </div>
          )}

          <div className={card}>
            <h3 className="font-serif text-xl text-forest-800">{t.summaryTitle}</h3>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt>{kind === "affiliate" ? t.affiliate : a.kinds[kind]} · {t.years.replace("{n}", String(price.years))}</dt><dd>{free ? t.free : usd(price.amount)}</dd></div>
              {donation > 0 && <div className="flex justify-between gap-4"><dt>{t.butterfly}</dt><dd>{usd(donation)}</dd></div>}
              {bowker > 0 && <div className="flex justify-between gap-4"><dt>{t.bowker}</dt><dd>{usd(bowker)}</dd></div>}
              <div className="flex justify-between gap-4 border-t border-forest-800/10 pt-2 text-base font-semibold text-forest-800"><dt>{t.total}</dt><dd>{pays ? usd(total) : t.free}</dd></div>
            </dl>
            {renewing ? (
              <p className="mt-4 rounded-xl bg-mint-200/50 px-4 py-3 text-sm text-forest-900">
                {(renewing.active ? t.renewActive : t.renewExpired)
                  .replace("{end}", renewing.expiry ? date(renewing.expiry) : "—")
                  .replace("{start}", date(renewing.nextStart)).replace("{until}", date(renewing.nextExpiry))}
              </p>
            ) : !free && <p className="mt-4 text-sm text-ink/70">{t.newStarts}</p>}

            {pays && (
              <fieldset className="mt-5">
                <legend className={labelClass}>{t.payTitle}</legend>
                <div className="mt-2 space-y-2 text-sm">
                  <label className="flex items-center gap-3 rounded-xl border border-forest-600 bg-leaf-200/30 p-3">
                    <input type="radio" name="method_pick" defaultChecked className="h-4 w-4 accent-forest-600" />
                    <span><strong>{t.payTransfer}</strong> <span className="block text-xs text-ink/60">{t.payTransferHint}</span></span>
                  </label>
                  {[t.payCard, t.payPaypal].map((label) => (
                    <label key={label} className="flex items-center gap-3 rounded-xl border border-forest-800/10 p-3 text-ink/50">
                      <input type="radio" disabled className="h-4 w-4" />
                      <span>{label} <span className="text-xs">({t.soon})</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <p className="mt-5 text-xs text-ink/60">
              {t.guideNote} <a href={guideUrl} className="underline underline-offset-2" target="_blank" rel="noopener">{t.guide}</a>
            </p>
            {state.status === "duplicates" && state.matches && (
              <fieldset role="alert" className="mt-5 rounded-xl border border-sun-300 bg-sun-300/30 p-4 text-sm text-forest-900">
                <legend className="px-1 font-semibold">{t.dupTitle}</legend>
                <p>{t.dupLead}</p>
                <div className="mt-3 space-y-2">
                  {state.matches.map((m) => (
                    <label key={m.id} className="flex items-start gap-3">
                      <input type="radio" name="same_as" value={m.id} required className="mt-1 h-4 w-4 accent-forest-600" />
                      <span><strong>{t.dupYes.replace("{name}", m.name)}</strong>{m.country ? ` (${countries.find((c) => c.code === m.country)?.name ?? m.country})` : ""}
                        <span className="block text-xs text-ink/70">{t.dupYesHint}</span></span>
                    </label>
                  ))}
                  <label className="flex items-start gap-3">
                    <input type="radio" name="same_as" value="none" required className="mt-1 h-4 w-4 accent-forest-600" />
                    <span><strong>{t.dupNo}</strong></span>
                  </label>
                </div>
              </fieldset>
            )}
            <button name="intent" value="submit" disabled={pending} className={`${primary} mt-5 w-full sm:w-auto`}>
              {pending ? t.sending : free ? t.submitFree : renewing ? t.submitRenew : t.submit}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
