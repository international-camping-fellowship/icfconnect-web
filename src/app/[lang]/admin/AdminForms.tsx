"use client";

import Link from "next/link";
import { useFormAction } from "@/components/members/useFormAction";
import { localeNames, locales, type Locale } from "@/i18n/config";
import { CountrySelect, MemberFields, SaveStatus, fieldClass, labelClass, type Country, type MemberValues } from "@/components/members/MemberFields";
import type { Dictionary } from "../dictionaries";
import { InfoTip } from "@/components/members/InfoTip";
import { adminAddContact, adminAddPeriod, adminCancelApplication, adminConfirmApplication, adminContactOp, adminCreateMember, adminDeleteMember, adminResendPackage, adminSaveContact, adminSaveMember, type AdminState } from "./actions";

const KINDS = ["camp", "association", "business", "individual"] as const;
const METHODS = ["bank_transfer", "collector", "cash", "stripe", "paypal", "other", "none"] as const;
const button = "rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60";
const small = "rounded-full border border-forest-800/20 px-3 py-1 text-xs font-semibold text-forest-800 hover:bg-sand-50";

function KindSelect({ value, dict }: { value?: string; dict: Dictionary }) {
  return (
    <label className="block">
      <span className={labelClass}>{dict.admin.kind}</span>
      <select name="kind" defaultValue={value ?? "camp"} className={fieldClass}>
        {KINDS.map((k) => <option key={k} value={k}>{dict.account.kinds[k]}</option>)}
      </select>
    </label>
  );
}

function LanguageSelect({ value, dict, name = "language" }: { value?: string; dict: Dictionary; name?: string }) {
  return (
    <label className="block">
      <span className={labelClass}>{dict.account.language}</span>
      <select name={name} defaultValue={value ?? "en"} className={fieldClass}>
        {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
      </select>
    </label>
  );
}

/** Aviso bajo el correo: con ese correo se entra al sitio, así que debe poder recibir mensajes. */
export function EmailHint({ dict }: { dict: Dictionary }) {
  return <span className="mt-1 block text-xs text-ink/60">{dict.account.emailLoginHint}</span>;
}

/** Qué pasó con el correo del paquete de bienvenida o renovación. */
export function MailResult({ mail, dict }: { mail?: AdminState["mail"]; dict: Dictionary }) {
  if (!mail) return null;
  const t = dict.admin.package;
  const ok = mail.status === "sent";
  return (
    <p role="status" className={`rounded-xl px-4 py-3 text-sm ${ok ? "bg-mint-200 text-forest-900" : "bg-sun-300/40 text-forest-900"}`}>
      {mail.status === "sent" && t.sent.replace("{to}", mail.deliveredTo)}
      {mail.status === "skipped" && t[mail.reason === "no-contact" ? "noContact" : "doNotEmail"]}
      {mail.status === "failed" && `${t.failed} (${mail.message})`}
    </p>
  );
}

// ---------- Datos de la membresía ----------
export function AdminMemberForm({ id, m, kind, doNotEmail, countries, dict }: {
  id: string; m: MemberValues; kind: string; doNotEmail: boolean; countries: Country[]; dict: Dictionary;
}) {
  const [state, action, pending] = useFormAction<AdminState>(adminSaveMember, {});
  return (
    <form onSubmit={action} className="grid gap-5 md:grid-cols-2">
      <input type="hidden" name="member_id" value={id} />
      <KindSelect value={kind} dict={dict} />
      <label className="flex items-center gap-3 self-end pb-3">
        <input type="checkbox" name="do_not_email" defaultChecked={doNotEmail} className="h-5 w-5 accent-forest-600" />
        <span className="text-sm text-forest-800">{dict.admin.doNotEmail}</span>
      </label>
      <MemberFields m={m} listed countries={countries} dict={dict} />
      <div className="flex items-center gap-4 md:col-span-2">
        <button disabled={pending} className={button}>{dict.account.save}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}

// ---------- Contactos ----------
export type Contact = {
  id: string; email: string; full_name: string | null; phone: string | null; country: string | null; language: string;
  do_not_email: boolean; is_primary: boolean;
};

export function ContactEditor({ memberId, c, canRemove, countries, dict }: {
  memberId: string; c: Contact; canRemove: boolean; countries: Country[]; dict: Dictionary;
}) {
  const t = dict.admin;
  const [state, action, pending] = useFormAction<AdminState>(adminSaveContact, {});
  return (
    <div className="rounded-xl bg-sand-50 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium text-forest-800">{c.full_name ?? c.email}</p>
        {c.is_primary ? (
          <span className="rounded-full bg-mint-200 px-2 py-0.5 text-xs">{dict.account.primary}</span>
        ) : (
          <form action={adminContactOp}>
            <input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="person_id" value={c.id} />
            <button name="op" value="primary" className={small}>{t.makePrimary}</button>
          </form>
        )}
        {canRemove && (
          <form action={adminContactOp} onSubmit={(e) => { if (!confirm(t.removeConfirm)) e.preventDefault(); }}>
            <input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="person_id" value={c.id} />
            <button name="op" value="remove" className={`${small} text-red-700`}>{t.removeContact}</button>
          </form>
        )}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm text-forest-600 underline underline-offset-2">{t.editContact}</summary>
        <form onSubmit={action} className="mt-3 grid gap-3 md:grid-cols-2">
          <input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="person_id" value={c.id} />
          <label className="block"><span className={labelClass}>{dict.account.fullName}</span>
            <input name="full_name" defaultValue={c.full_name ?? ""} maxLength={120} className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{dict.account.email}</span>
            <input name="email" type="email" required defaultValue={c.email} className={fieldClass} /><EmailHint dict={dict} /></label>
          <label className="block"><span className={labelClass}>{dict.account.phone}</span>
            <input name="phone" defaultValue={c.phone ?? ""} maxLength={40} className={fieldClass} /></label>
          <CountrySelect value={c.country} countries={countries} label={dict.account.country} />
          <LanguageSelect value={c.language} dict={dict} />
          <label className="flex items-center gap-3 self-end pb-3">
            <input type="checkbox" name="do_not_email" defaultChecked={c.do_not_email} className="h-5 w-5 accent-forest-600" />
            <span className="text-sm text-forest-800">{t.doNotEmail}</span>
          </label>
          <div className="flex items-center gap-4 md:col-span-2">
            <button disabled={pending} className={button}>{dict.account.save}</button>
            <SaveStatus {...state} pending={pending} dict={dict} />
          </div>
        </form>
      </details>
    </div>
  );
}

export function AddContactForm({ memberId, full, dict }: { memberId: string; full: boolean; dict: Dictionary }) {
  const t = dict.admin;
  const [state, action, pending] = useFormAction<AdminState>(adminAddContact, {});
  if (full || state.status === "too-many") return <p className="mt-4 text-sm text-ink/60">{t.contactsFull}</p>;
  return (
    <details className="mt-4">
      <summary className="cursor-pointer text-sm font-semibold text-forest-600 underline underline-offset-2">{t.addContact}</summary>
      <form onSubmit={action} className="mt-3 grid gap-3 md:grid-cols-2">
        <input type="hidden" name="member_id" value={memberId} />
        <label className="block"><span className={labelClass}>{dict.account.email}</span>
          <input name="email" type="email" required className={fieldClass} /><EmailHint dict={dict} /></label>
        <label className="block"><span className={labelClass}>{dict.account.fullName}</span>
          <input name="full_name" maxLength={120} className={fieldClass} /></label>
        <LanguageSelect dict={dict} />
        <label className="flex items-center gap-3 self-end pb-3">
          <input type="checkbox" name="is_primary" className="h-5 w-5 accent-forest-600" />
          <span className="text-sm text-forest-800">{t.asPrimary}</span>
        </label>
        <div className="flex items-center gap-4 md:col-span-2">
          <button disabled={pending} className={button}>{t.addContact}</button>
          <SaveStatus {...state} pending={pending} dict={dict} />
        </div>
      </form>
    </details>
  );
}

// ---------- Periodo y pago ----------
function PeriodFields({ dict, keep, defaultStart }: { dict: Dictionary; keep?: Record<string, string>; defaultStart: string }) {
  const t = dict.admin;
  return (
    <>
      <label className="block"><span className={labelClass}>{t.start}</span>
        <input name="start_date" type="date" required defaultValue={keep?.start_date || defaultStart} className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.duration}</span>
        <select name="duration_years" defaultValue={keep?.duration_years || "1"} className={fieldClass}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{t.years.replace("{n}", String(n))}</option>)}
        </select></label>
      <label className="block"><span className={labelClass}>{t.paymentMethod}</span>
        <select name="method" defaultValue={keep?.method || "bank_transfer"} className={fieldClass}>
          {METHODS.map((m) => <option key={m} value={m}>{t.methods[m]}</option>)}
        </select></label>
      <label className="block"><span className={labelClass}>{t.collectedBy}</span>
        <input name="collected_by" defaultValue={keep?.collected_by ?? ""} maxLength={120} placeholder={t.collectedByHint} className={fieldClass} /></label>
      <div className="grid grid-cols-[1fr_100px] gap-3">
        <label className="block"><span className={labelClass}>{t.amount}</span>
          <input name="amount" inputMode="decimal" className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t.currency}</span>
          <input name="currency" defaultValue={keep?.currency || "USD"} maxLength={3} className={`${fieldClass} uppercase`} /></label>
      </div>
      <label className="block"><span className={labelClass}>{t.donation}<InfoTip text={dict.funds.butterfly} /></span>
        <input name="donation_amount" inputMode="decimal" className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.donationBowker}<InfoTip text={dict.funds.bowker} /></span>
        <input name="bowker_amount" inputMode="decimal" className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.paidAt}</span>
        <input name="paid_at" type="date" defaultValue={keep?.paid_at ?? ""} className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.paymentNote}</span>
        <input name="note" defaultValue={keep?.note ?? ""} maxLength={300} className={fieldClass} /></label>
      <label className="flex items-start gap-3 md:col-span-2">
        <input type="checkbox" name="send_package" defaultChecked className="mt-0.5 h-5 w-5 accent-forest-600" />
        <span className="text-sm text-forest-800">{t.sendPackage}<span className="block text-xs text-ink/60">{t.sendPackageHint}</span></span>
      </label>
    </>
  );
}

export function AddPeriodForm({ memberId, kind, defaultStart, dict }: { memberId: string; kind: string; defaultStart: string; dict: Dictionary }) {
  const [state, action, pending] = useFormAction<AdminState>(adminAddPeriod, {});
  return (
    <form onSubmit={action} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="member_id" value={memberId} />
      <KindSelect value={kind} dict={dict} />
      <PeriodFields dict={dict} defaultStart={defaultStart} />
      <div className="flex items-center gap-4 md:col-span-2">
        <button disabled={pending} className={button}>{dict.admin.addPeriod}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
      <div className="md:col-span-2"><MailResult mail={state.mail} dict={dict} /></div>
    </form>
  );
}

// ---------- Alta nueva ----------
export function NewMemberForm({ countries, dict, locale, today }: { countries: Country[]; dict: Dictionary; locale: Locale; today: string }) {
  const t = dict.admin;
  const [state, action, pending] = useFormAction<AdminState>(adminCreateMember, {});
  const keep = state.keep;
  return (
    <form onSubmit={action} key={state.status === "created" ? state.at : "form"} className="space-y-8">
      {state.status === "created" && (
        <p role="status" className="rounded-xl bg-leaf-200 px-4 py-3 text-sm text-forest-900">
          {t.result.created}: <Link href={`/${locale}/admin/member?id=${state.createdId}`} className="font-semibold underline">{state.createdName}</Link>. {t.addAnother}
        </p>
      )}
      {state.status === "created" && <MailResult mail={state.mail} dict={dict} />}
      <section className="rounded-2xl border border-forest-800/10 bg-white p-6">
        <h2 className="font-serif text-xl text-forest-800">{t.membership}</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <KindSelect value={keep?.kind} dict={dict} />
          <div />
          <MemberFields m={{ in_directory: true }} listed countries={countries} dict={dict} />
        </div>
      </section>
      <section className="rounded-2xl border border-forest-800/10 bg-white p-6">
        <h2 className="font-serif text-xl text-forest-800">{dict.account.primary}</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <label className="block"><span className={labelClass}>{dict.account.email}</span>
            <input name="contact_email" type="email" required className={fieldClass} /><EmailHint dict={dict} /></label>
          <label className="block"><span className={labelClass}>{dict.account.fullName}</span>
            <input name="contact_name" maxLength={120} className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{dict.account.phone}</span>
            <input name="contact_phone" maxLength={40} className={fieldClass} /></label>
          <LanguageSelect value={keep?.language} dict={dict} />
        </div>
      </section>
      <section className="rounded-2xl border border-forest-800/10 bg-white p-6">
        <h2 className="font-serif text-xl text-forest-800">{t.periodAndPayment}</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <PeriodFields dict={dict} keep={keep} defaultStart={today} />
        </div>
      </section>

      {state.status === "duplicates" && (
        <div role="alert" className="rounded-2xl border border-sun-300 bg-sun-300/30 p-6 text-sm text-forest-900">
          <p className="font-semibold">{t.result.duplicates}</p>
          <ul className="mt-3 space-y-1">
            {state.matches?.map((m) => (
              <li key={m.id}>
                <Link href={`/${locale}/admin/member?id=${m.id}`} target="_blank" className="font-medium underline">{m.name}</Link>
                {" "}· {dict.account.kinds[m.kind as keyof Dictionary["account"]["kinds"]]} · {m.country ?? "—"} · {t.expiry} {m.expiry_date ?? "—"} · <em>{t.matchWhy[m.why as keyof Dictionary["admin"]["matchWhy"]]}</em>
              </li>
            ))}
          </ul>
          <p className="mt-3">{t.duplicatesHelp}</p>
          <label className="mt-3 flex items-center gap-3">
            <input type="checkbox" name="confirm" className="h-5 w-5 accent-forest-600" />
            <span>{t.createAnyway}</span>
          </label>
        </div>
      )}

      <div className="flex items-center gap-4">
        <button disabled={pending} className={button}>{t.create}</button>
        {state.status !== "created" && state.status !== "duplicates" && <SaveStatus {...state} pending={pending} dict={dict} />}
      </div>
    </form>
  );
}

/** Botón para volver a mandar el paquete de un periodo (mismo certificado y misma factura). */
export function ResendPackage({ memberId, periodId, dict }: { memberId: string; periodId: string; dict: Dictionary }) {
  const [state, action, pending] = useFormAction<AdminState>(adminResendPackage, {});
  return (
    <form onSubmit={(e) => { if (!confirm(dict.admin.package.resendConfirm)) { e.preventDefault(); return; } action(e); }} className="mt-2 space-y-2">
      <input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="period_id" value={periodId} />
      <button disabled={pending} className={small}>{pending ? dict.account.saving : dict.admin.package.resend}</button>
      <MailResult mail={state.mail} dict={dict} />
    </form>
  );
}

/** Borrar la membresía: hay que escribir su nombre para confirmar. */
export function DeleteMember({ memberId, name, locale, dict }: { memberId: string; name: string; locale: Locale; dict: Dictionary }) {
  const t = dict.admin.remove;
  const [state, action, pending] = useFormAction<AdminState>(adminDeleteMember, {});
  return (
    <details className="rounded-2xl border border-red-700/30 bg-white p-6">
      <summary className="cursor-pointer font-semibold text-red-800">{t.title}</summary>
      <form onSubmit={action} className="mt-4 space-y-3 text-sm">
        <input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="locale" value={locale} />
        <p className="text-ink/80">{t.explain}</p>
        <label className="block">
          <span className={labelClass}>{t.typeName.replace("{name}", name)}</span>
          <input name="confirm_name" required autoComplete="off" className={fieldClass} />
        </label>
        <div className="flex items-center gap-4">
          <button disabled={pending} className="rounded-full bg-red-800 px-6 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            {pending ? dict.account.saving : t.button}
          </button>
          {state.status === "invalid" && <span role="status" className="text-red-800">{t.wrongName}</span>}
          {state.status === "error" && <span role="status" className="text-red-800">{t.error}</span>}
        </div>
      </form>
    </details>
  );
}

// ---------- Confirmar el pago de una solicitud del sitio ----------
export function ConfirmApplicationForm({ id, amount, donation, bowker, locale, dict }: {
  id: string; amount: number; donation: number; bowker: number; locale: Locale; dict: Dictionary;
}) {
  const t = dict.admin;
  const [state, action, pending] = useFormAction<AdminState>(adminConfirmApplication, {});
  if (state.status === "created") {
    return (
      <div className="space-y-2">
        <p role="status" className="rounded-xl bg-leaf-200 px-4 py-3 text-sm text-forest-900">
          {t.applications.confirmed}{" "}
          {state.createdId && <Link href={`/${locale}/admin/member?id=${state.createdId}`} className="font-semibold underline">{t.applications.open}</Link>}
        </p>
        <MailResult mail={state.mail} dict={dict} />
      </div>
    );
  }
  return (
    <form onSubmit={action} className="grid gap-4 md:grid-cols-3">
      <input type="hidden" name="application_id" value={id} />
      <label className="block"><span className={labelClass}>{t.paymentMethod}</span>
        <select name="method" defaultValue="bank_transfer" className={fieldClass}>
          {METHODS.filter((m) => m !== "none").map((m) => <option key={m} value={m}>{t.methods[m]}</option>)}
        </select></label>
      <label className="block"><span className={labelClass}>{t.paidAt}</span>
        <input name="paid_at" type="date" className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.collectedBy}</span>
        <input name="collected_by" maxLength={120} placeholder={t.collectedByHint} className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.amount}</span>
        <input name="amount" inputMode="decimal" defaultValue={amount} className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.donation}<InfoTip text={dict.funds.butterfly} /></span>
        <input name="donation_amount" inputMode="decimal" defaultValue={donation} className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.donationBowker}<InfoTip text={dict.funds.bowker} /></span>
        <input name="bowker_amount" inputMode="decimal" defaultValue={bowker} className={fieldClass} /></label>
      <input type="hidden" name="currency" value="USD" />
      <label className="block md:col-span-2"><span className={labelClass}>{t.paymentNote}</span>
        <input name="note" maxLength={300} className={fieldClass} /></label>
      <label className="flex items-start gap-3 self-end pb-3">
        <input type="checkbox" name="send_package" defaultChecked className="mt-0.5 h-5 w-5 accent-forest-600" />
        <span className="text-sm text-forest-800">{t.sendPackage}</span>
      </label>
      <div className="flex flex-wrap items-center gap-4 md:col-span-3">
        <button disabled={pending} className={button}>{pending ? t.applications.confirming : t.applications.confirm}</button>
        <button formAction={adminCancelApplication} formNoValidate onClick={(e) => { if (!confirm(t.applications.cancelConfirm)) e.preventDefault(); }}
          className="text-sm text-forest-600 underline underline-offset-4">{t.applications.cancel}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}
