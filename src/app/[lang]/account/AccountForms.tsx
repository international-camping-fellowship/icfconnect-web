"use client";

import { useFormAction } from "@/components/members/useFormAction";
import { localeNames, locales } from "@/i18n/config";
import type { Person, MyMembership } from "@/lib/members/viewer";
import { CountrySelect, MemberFields, SaveStatus, fieldClass, labelClass, type Country } from "@/components/members/MemberFields";
import type { Dictionary } from "../dictionaries";
import { saveMember, savePerson, type SaveState } from "./actions";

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

export function MemberForm({ m, countries, dict }: { m: MyMembership; countries: Country[]; dict: Dictionary }) {
  const [state, action, pending] = useFormAction(saveMember, {} as SaveState);
  return (
    <form onSubmit={action} className="mt-6 grid gap-5 md:grid-cols-2">
      <input type="hidden" name="member_id" value={m.id} />
      <MemberFields m={m} listed={m.kind !== "individual"} countries={countries} dict={dict} />
      <div className="flex items-center gap-4 md:col-span-2">
        <button disabled={pending} className={button}>{dict.account.save}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}
