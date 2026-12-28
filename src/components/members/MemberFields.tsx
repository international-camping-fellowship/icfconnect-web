import type { Dictionary } from "@/app/[lang]/dictionaries";
import { INTERESTS, SEGMENTS } from "@/lib/members/tags";

// Campos de una membresía (nombre, país, sitio, "Somos", "Intereses"…). Los usan "Mi información" y el panel.

export type Country = { code: string; name: string };
export type MemberValues = {
  name?: string; country?: string | null; city?: string | null; website?: string | null; phone?: string | null;
  founding_year?: number | null; description?: string | null; in_directory?: boolean;
  segments?: string[]; interests?: string[];
};

export const fieldClass = "mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 focus:border-forest-600 focus:outline-none";
export const labelClass = "text-sm font-medium text-forest-800";

export function CountrySelect({ value, countries, label, name = "country" }: { value?: string | null; countries: Country[]; label: string; name?: string }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <select name={name} defaultValue={value ?? ""} className={fieldClass}>
        <option value="">—</option>
        {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
    </label>
  );
}

export function TagPicker({ name, title, options, labels, selected }: {
  name: string; title: string; options: readonly string[]; labels: Record<string, string>; selected: string[];
}) {
  return (
    <fieldset className="md:col-span-2">
      <legend className={labelClass}>{title}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="cursor-pointer">
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="peer sr-only" />
            <span className="inline-block rounded-full border border-forest-800/20 bg-white px-3 py-1.5 text-sm text-forest-800 peer-checked:border-forest-600 peer-checked:bg-leaf-200 peer-focus-visible:ring-2 peer-focus-visible:ring-forest-600">
              {labels[o]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function MemberFields({ m, listed, countries, dict }: { m: MemberValues; listed: boolean; countries: Country[]; dict: Dictionary }) {
  const t = dict.account;
  return (
    <>
      <label className="block md:col-span-2">
        <span className={labelClass}>{t.name}</span>
        <input name="name" defaultValue={m.name ?? ""} required minLength={2} maxLength={160} className={fieldClass} />
      </label>
      <CountrySelect value={m.country} countries={countries} label={t.country} />
      <label className="block">
        <span className={labelClass}>{t.city}</span>
        <input name="city" defaultValue={m.city ?? ""} maxLength={120} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t.website}</span>
        <input name="website" inputMode="url" defaultValue={m.website ?? ""} placeholder="www.example.org" maxLength={200} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t.phone}</span>
        <input name="phone" type="tel" defaultValue={m.phone ?? ""} maxLength={40} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t.foundingYear}</span>
        <input name="founding_year" type="number" min={1800} max={new Date().getFullYear()} defaultValue={m.founding_year ?? ""} className={fieldClass} />
      </label>
      {listed && (
        <>
          <label className="block md:col-span-2">
            <span className={labelClass}>{t.description}</span>
            <textarea name="description" rows={4} maxLength={1200} defaultValue={m.description ?? ""} className={fieldClass} />
          </label>
          <TagPicker name="segments" title={dict.tags.segmentsTitle} options={SEGMENTS} labels={dict.tags.segments} selected={m.segments ?? []} />
          <TagPicker name="interests" title={dict.tags.interestsTitle} options={INTERESTS} labels={dict.tags.interests} selected={m.interests ?? []} />
        </>
      )}
      {/* Todas las membresías pueden salir en la Lista de miembros; las organizaciones vigentes, además, con su ficha pública */}
      <label className="flex items-center gap-3 md:col-span-2">
        <input type="checkbox" name="in_directory" defaultChecked={m.in_directory ?? true} className="h-5 w-5 accent-forest-600" />
        <span className="text-sm text-forest-800">{t.inDirectory}</span>
      </label>
    </>
  );
}

export function SaveStatus({ status, at, pending, dict }: { status?: string; at?: number; pending: boolean; dict: Dictionary }) {
  const t = dict.account;
  if (pending) return <span className="text-sm text-ink/60">{t.saving}</span>;
  if (!status) return null;
  const label = (t.result as Record<string, string>)[status] ?? (dict.admin.result as Record<string, string>)[status] ?? status;
  return (
    <span role="status" key={at} className={`text-sm font-medium ${status === "saved" || status === "created" ? "text-forest-600" : "text-red-700"}`}>
      {label}
    </span>
  );
}
