import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { getViewer } from "@/lib/members/viewer";
import { countryOptions } from "@/lib/countries";
import { adminDb } from "@/lib/supabase/admin";
import { isLocale } from "@/i18n/config";
import { dateRange, languageLabel, openEvents, placeOf } from "@/lib/icdc/data";
import IcdcForm, { type OpenEvent } from "./IcdcForm";

// Talleres abiertos y formulario de inscripción (va dentro de <Suspense>). ?event=<id> preelige uno.
export default async function IcdcSection({ locale, dict, searchParams }: {
  locale: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection(); // en vivo: talleres abiertos y sesión de cada visita
  const [viewer, params, events] = await Promise.all([getViewer(), searchParams, openEvents()]);
  const ids = events.map((e) => e.id);
  const { data: taken } = ids.length
    ? await adminDb().from("icdc_registrations").select("event_id").in("event_id", ids).in("status", ["confirmed", "completed"])
    : { data: [] };
  const fmt = (d: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const list: OpenEvent[] = events.map((e) => ({
    id: e.id, kind: e.kind, title: e.title, dates: dateRange(e.start_date, e.end_date, locale), place: placeOf(e, locale),
    deadline: e.registration_deadline ? fmt(e.registration_deadline) : null,
    languages: e.languages.map((l) => ({ code: l, label: languageLabel(l, locale), official: isLocale(l) })),
    description: e.description, price: e.price_text, organizer: e.organizer_name,
    full: e.capacity != null && (taken ?? []).filter((r) => r.event_id === e.id).length >= e.capacity,
  }));
  const asked = typeof params.event === "string" ? params.event : "";
  return (
    <IcdcForm locale={locale} dict={dict} countries={countryOptions(locale)} events={list}
      signedIn={viewer?.email ?? null}
      person={viewer ? { full_name: viewer.person.full_name, phone: viewer.person.phone, country: viewer.person.country } : null}
      initialEvent={list.some((e) => e.id === asked) ? asked : ""} />
  );
}
