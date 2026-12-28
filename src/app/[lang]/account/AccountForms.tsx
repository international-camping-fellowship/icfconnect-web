"use client";

import { useFormAction } from "@/components/members/useFormAction";
import { localeNames, locales } from "@/i18n/config";
import type { Person, MyMembership } from "@/lib/members/viewer";
import { CountrySelect, MemberFields, SaveStatus, fieldClass, labelClass, type Country } from "@/components/members/MemberFields";
import type { Dictionary } from "../dictionaries";
import { addExtraContact, removeExtraContact, saveMember, savePerson, type SaveState } from "./actions";

const button = "rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60";

export function PersonForm({ person, countries, dict }: { person: Person; countries: Country[]; dict: Dictionary }) {
  const t = dict.account;
  const [state, action, pending] = useFormAction(savePerson, {} as SaveState);
  return (
    <form onSubmit={action} className="rounded-2xl border border-forest-800/10 bg-white p-8">
      <p className="font-serif text-2xl text-forest-800">{t.yourDetails}</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className={labelClass}>{t.fullName}</span>
          <input name="full_name" defaultValue={person.full_name ?? ""} maxLength={120} className={fieldClass} />
        </label>
        <label className="block">
          <span className={labelClass}>{t.email}</span>
          <input value={person.email} readOnly className={`${fieldClass} bg-sand-100 text-ink/70`} />
          <span className="mt-1 block text-xs text-ink/60">{t.emailNote}</span>
        </label>
        <label className="block">
          <span className={labelClass}>{t.phone}</span>
          <input name="phone" type="tel" defaultValue={person.phone ?? ""} maxLength={40} className={fieldClass} />
        </label>
        <CountrySelect value={person.country} countries={countries} label={t.country} />
        <label className="block">
          <span className={labelClass}>{t.language}</span>
          <select name="language" defaultValue={person.language} className={fieldClass}>
            {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button disabled={pending} className={button}>{t.save}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}

export function MemberForm({ m, countries, dict, logoSrc }: { m: MyMembership; countries: Country[]; dict: Dictionary; logoSrc: string | null }) {
  const [state, action, pending] = useFormAction(saveMember, {} as SaveState);
  return (
    <form onSubmit={action} className="mt-6 grid gap-5 md:grid-cols-2">
      <input type="hidden" name="member_id" value={m.id} />
      <MemberFields m={m} listed={m.kind !== "individual"} countries={countries} dict={dict} />
      {m.kind !== "individual" && (
        <div className="flex items-center gap-5 md:col-span-2">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoSrc} alt="" className="h-20 w-20 shrink-0 rounded-xl border border-forest-800/10 bg-white object-contain p-1" />
          ) : (
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-forest-800/25 text-xs text-ink/50">{dict.account.noLogo}</span>
          )}
          <label className="block flex-1"><span className="text-sm font-medium text-forest-800">{m.kind === "business" ? dict.join.logo : dict.account.logoOrPhoto}</span>
            <input name="logo" type="file" accept="image/png,image/jpeg,image/webp"
              className="mt-1 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-leaf-200 file:px-4 file:py-2 file:font-semibold file:text-forest-900" />
            <span className="mt-1 block text-xs text-ink/60">{m.kind === "business" ? dict.join.logoRenewHint : dict.account.logoOrPhotoHint}</span></label>
        </div>
      )}
      <div className="flex items-center gap-4 md:col-span-2">
        <button disabled={pending} className={button}>{dict.account.save}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}

/** Contactos extra de una membresía: el titular agrega hasta 3; reciben noticias de la ICF, sin acceso a la zona de miembros. */
export function ExtraContacts({ m, max, dict }: { m: MyMembership; max: number; dict: Dictionary }) {
  const t = dict.account;
  const [state, action, pending] = useFormAction(addExtraContact, {} as SaveState);
  const extras = m.contacts.filter((c) => !c.is_primary);
  return (
    <div className="mt-8 border-t border-forest-800/10 pt-6">
      <p className="text-sm font-semibold text-forest-800">{t.extraContacts}</p>
      <p className="mt-1 text-xs text-ink/60">{t.extraContactsLead.replace("{max}", String(max))}</p>
      <ul className="mt-3 space-y-2 text-sm text-ink/80">
        {extras.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3">
            <span>{c.full_name ?? "—"} · {c.email}</span>
            <form action={removeExtraContact} onSubmit={(e) => { if (!confirm(t.removeExtraConfirm)) e.preventDefault(); }}>
              <input type="hidden" name="member_id" value={m.id} /><input type="hidden" name="person_id" value={c.id} />
              <button className="text-xs text-red-800 underline underline-offset-2">{t.removeExtra}</button>
            </form>
          </li>
        ))}
      </ul>
      {extras.length < max && (
        <form onSubmit={action} className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <input type="hidden" name="member_id" value={m.id} />
          <label className="block"><span className={labelClass}>{t.email}</span>
            <input name="email" type="email" required className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{t.fullName}</span>
            <input name="full_name" maxLength={120} className={fieldClass} /></label>
          <label className="block"><span className={labelClass}>{t.language}</span>
            <select name="language" defaultValue="en" className={fieldClass}>
              {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
            </select></label>
          <div className="flex items-center gap-4 md:col-span-3">
            <button disabled={pending} className={button}>{t.addExtra}</button>
            <SaveStatus {...state} pending={pending} dict={dict} />
          </div>
        </form>
      )}
    </div>
  );
}
