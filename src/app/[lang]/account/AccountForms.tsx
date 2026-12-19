"use client";

import { useActionState } from "react";
import { localeNames, locales } from "@/i18n/config";
import type { Person, MyMembership } from "@/lib/members/viewer";
import type { Dictionary } from "../dictionaries";
import { saveMember, savePerson, type SaveState } from "./actions";

type T = Dictionary["account"];
type Country = { code: string; name: string };

const field = "mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 focus:border-forest-600 focus:outline-none";
const label = "text-sm font-medium text-forest-800";

function Status({ state, t, pending }: { state: SaveState; t: T; pending: boolean }) {
  if (pending) return <span className="text-sm text-ink/60">{t.saving}</span>;
  if (!state.status) return null;
  const ok = state.status === "saved";
  return (
    <span role="status" key={state.at} className={`text-sm font-medium ${ok ? "text-forest-600" : "text-red-700"}`}>
      {t.result[state.status]}
    </span>
  );
}

function CountrySelect({ value, countries, t }: { value: string | null; countries: Country[]; t: T }) {
  return (
    <label className="block">
      <span className={label}>{t.country}</span>
      <select name="country" defaultValue={value ?? ""} className={field}>
        <option value="">—</option>
        {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
    </label>
  );
}

export function PersonForm({ person, countries, t }: { person: Person; countries: Country[]; t: T }) {
  const [state, action, pending] = useActionState(savePerson, {});
  return (
    <form action={action} className="rounded-2xl border border-forest-800/10 bg-white p-8">
      <p className="font-serif text-2xl text-forest-800">{t.yourDetails}</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className={label}>{t.fullName}</span>
          <input name="full_name" defaultValue={person.full_name ?? ""} maxLength={120} className={field} />
        </label>
        <label className="block">
          <span className={label}>{t.email}</span>
          <input value={person.email} readOnly className={`${field} bg-sand-100 text-ink/70`} />
          <span className="mt-1 block text-xs text-ink/60">{t.emailNote}</span>
        </label>
        <label className="block">
          <span className={label}>{t.phone}</span>
          <input name="phone" type="tel" defaultValue={person.phone ?? ""} maxLength={40} className={field} />
        </label>
        <CountrySelect value={person.country} countries={countries} t={t} />
        <label className="block">
          <span className={label}>{t.language}</span>
          <select name="language" defaultValue={person.language} className={field}>
            {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button disabled={pending} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60">{t.save}</button>
        <Status state={state} t={t} pending={pending} />
      </div>
    </form>
  );
}

export function MemberForm({ m, countries, t }: { m: MyMembership; countries: Country[]; t: T }) {
  const [state, action, pending] = useActionState(saveMember, {});
  const listed = m.kind !== "individual";
  return (
    <form action={action} className="mt-6 grid gap-5 md:grid-cols-2">
      <input type="hidden" name="member_id" value={m.id} />
      <label className="block md:col-span-2">
        <span className={label}>{t.name}</span>
        <input name="name" defaultValue={m.name} required minLength={2} maxLength={160} className={field} />
      </label>
      <CountrySelect value={m.country} countries={countries} t={t} />
      <label className="block">
        <span className={label}>{t.city}</span>
        <input name="city" defaultValue={m.city ?? ""} maxLength={120} className={field} />
      </label>
      <label className="block">
        <span className={label}>{t.website}</span>
        <input name="website" type="url" defaultValue={m.website ?? ""} placeholder="https://" maxLength={200} className={field} />
      </label>
      <label className="block">
        <span className={label}>{t.phone}</span>
        <input name="phone" type="tel" defaultValue={m.phone ?? ""} maxLength={40} className={field} />
      </label>
      <label className="block">
        <span className={label}>{t.foundingYear}</span>
        <input name="founding_year" type="number" min={1800} max={new Date().getFullYear()} defaultValue={m.founding_year ?? ""} className={field} />
      </label>
      {listed && (
        <>
          <label className="block md:col-span-2">
            <span className={label}>{t.description}</span>
            <textarea name="description" rows={4} maxLength={1200} defaultValue={m.description ?? ""} className={field} />
          </label>
          <label className="flex items-center gap-3 md:col-span-2">
            <input type="checkbox" name="in_directory" defaultChecked={m.in_directory} className="h-5 w-5 accent-forest-600" />
            <span className="text-sm text-forest-800">{t.inDirectory}</span>
          </label>
        </>
      )}
      <div className="flex items-center gap-4 md:col-span-2">
        <button disabled={pending} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60">{t.save}</button>
        <Status state={state} t={t} pending={pending} />
      </div>
    </form>
  );
}
