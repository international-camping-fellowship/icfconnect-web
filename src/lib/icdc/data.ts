import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { isProduction } from "@/lib/mail";

// ICDC: talleres, inscripciones, alumni y niveles de Train the Trainers. Ver docs/miembros.md, "ICDC".

export type IcdcKind = "icdc" | "ttt";
export type EventStatus = "draft" | "open" | "closed" | "completed" | "cancelled";
export const EVENT_STATUSES: EventStatus[] = ["draft", "open", "closed", "completed", "cancelled"];
export type RegStatus = "pending" | "confirmed" | "waitlist" | "declined" | "cancelled" | "completed" | "not_completed";
export const REG_STATUSES: RegStatus[] = ["pending", "confirmed", "waitlist", "declined", "cancelled", "completed", "not_completed"];

export type IcdcEvent = {
  id: string; kind: IcdcKind; title: string; status: EventStatus;
  city: string | null; country: string | null; venue: string | null;
  start_date: string | null; end_date: string | null; registration_deadline: string | null;
  languages: string[]; description: string | null; price_text: string | null;
  organizer_name: string | null; organizer_payment_info: string | null; capacity: number | null;
  lead_trainer_name: string | null; lead_trainer_signature_path: string | null;
  created_at: string;
};

export type Reference = { name: string; email: string; phone: string; relationship: string };

export type Registration = {
  id: string; event_id: string; person_id: string; status: RegStatus; language: Locale;
  organization: string | null; position: string | null; experience_years: number | null;
  references_list: Reference[]; created_at: string; decided_at: string | null; decided_by: string | null;
  certificate_no: string | null; certified_at: string | null; completed_at: string | null; level_id: string | null;
  source: string; note: string | null;
  people: { id: string; full_name: string | null; email: string; country: string | null; phone: string | null; language: string; icdc_public: boolean };
};

export type Level = { id: string; name: string; rank: number; active: boolean };

const EVENT_COLS = "id, kind, title, status, city, country, venue, start_date, end_date, registration_deadline, languages, description, price_text, organizer_name, organizer_payment_info, capacity, lead_trainer_name, lead_trainer_signature_path, created_at";
const REG_COLS = "id, event_id, person_id, status, language, organization, position, experience_years, references_list, created_at, decided_at, decided_by, certificate_no, certified_at, completed_at, level_id, source, note, people(id, full_name, email, country, phone, language, icdc_public)";

/** Idiomas oficiales en que salen los correos y certificados de un taller: los del curso, o inglés si es otro idioma. */
export function commLanguages(langs: string[]): Locale[] {
  const official = langs.filter(isLocale);
  return official.length ? [...new Set(official)] : ["en"];
}

/** Nombre del idioma para mostrar: los oficiales con su nombre, los demás tal cual ("Portuguese"). */
export function languageLabel(code: string, locale: Locale) {
  if (!isLocale(code)) return code;
  return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
}

export const COURSE_NAME: Record<IcdcKind, Record<Locale, string>> = {
  icdc: { en: "International Camp Director Course", es: "Curso Internacional de Directores de Campamento", ru: "Международный курс директоров лагерей", zh: "国际营地主任课程" },
  ttt: { en: "ICDC Train the Trainers", es: "ICDC Train the Trainers", ru: "ICDC Train the Trainers", zh: "ICDC Train the Trainers" },
};

export function dateRange(start: string | null, end: string | null, locale: Locale) {
  if (!start) return "";
  const f = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const a = new Date(`${start}T00:00:00Z`);
  return end && end !== start ? f.formatRange(a, new Date(`${end}T00:00:00Z`)) : f.format(a);
}

export const placeOf = (e: Pick<IcdcEvent, "city" | "country" | "venue">, locale: Locale) =>
  [e.venue, e.city, e.country ? countryName(e.country, locale) : null].filter(Boolean).join(", ");

/** Dirección del sitio para los enlaces de correos y certificados. */
export const siteUrl = () => process.env.SITE_URL ?? (isProduction ? "https://icfconnect.net" : "https://icfconnect-web.vercel.app");
export const verifyUrl = (no: string, locale: Locale = "en") => `${siteUrl()}/${locale}/programs/icdc-alumni-search?q=${encodeURIComponent(no)}`;

export async function listEvents(onlyIds?: string[]): Promise<(IcdcEvent & { counts: Partial<Record<RegStatus, number>> })[]> {
  const db = adminDb();
  let q = db.from("icdc_events").select(`${EVENT_COLS}, icdc_registrations(status)`).order("start_date", { ascending: false, nullsFirst: true });
  if (onlyIds) q = q.in("id", onlyIds.length ? onlyIds : ["00000000-0000-0000-0000-000000000000"]);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map(({ icdc_registrations, ...e }) => {
    const counts: Partial<Record<RegStatus, number>> = {};
    for (const r of icdc_registrations as { status: RegStatus }[]) counts[r.status] = (counts[r.status] ?? 0) + 1;
    return { ...(e as IcdcEvent), counts };
  });
}

export async function getEvent(id: string): Promise<IcdcEvent | null> {
  const { data } = await adminDb().from("icdc_events").select(EVENT_COLS).eq("id", id).maybeSingle();
  return data as IcdcEvent | null;
}

/** Talleres con inscripciones abiertas (y fecha límite sin pasar). */
export async function openEvents(): Promise<IcdcEvent[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await adminDb().from("icdc_events").select(EVENT_COLS).eq("status", "open")
    .or(`registration_deadline.is.null,registration_deadline.gte.${today}`).order("start_date");
  if (error) throw new Error(error.message);
  return (data ?? []) as IcdcEvent[];
}

export async function managersOf(eventId: string) {
  const { data } = await adminDb().from("icdc_event_managers").select("people(id, email, full_name)").eq("event_id", eventId);
  return (data ?? []).map((r) => r.people as unknown as { id: string; email: string; full_name: string | null });
}

export async function registrationsOf(eventId: string): Promise<Registration[]> {
  const { data, error } = await adminDb().from("icdc_registrations").select(REG_COLS).eq("event_id", eventId).order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Registration[];
}

export async function getRegistration(id: string): Promise<(Registration & { icdc_events: IcdcEvent }) | null> {
  const { data } = await adminDb().from("icdc_registrations").select(`${REG_COLS}, icdc_events(${EVENT_COLS})`).eq("id", id).maybeSingle();
  return data as unknown as (Registration & { icdc_events: IcdcEvent }) | null;
}

export async function levels(all = false): Promise<Level[]> {
  let q = adminDb().from("icdc_levels").select("id, name, rank, active").order("rank");
  if (!all) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Level[];
}

/** ¿Completó un ICDC (requisito para Train the Trainers)? */
export async function isAlumnus(personId: string) {
  const { data } = await adminDb().from("icdc_registrations").select("id, icdc_events!inner(kind)")
    .eq("person_id", personId).eq("status", "completed").eq("icdc_events.kind", "icdc").limit(1);
  return (data ?? []).length > 0;
}

/** Membresías vigentes de cada persona (para ver en el panel del ICDC si es de un campamento miembro). */
export async function membershipsOf(personIds: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!personIds.length) return out;
  const { data } = await adminDb().from("member_contacts").select("person_id, member_status(name, active)").in("person_id", personIds);
  for (const r of data ?? []) {
    const m = r.member_status as unknown as { name: string; active: boolean } | null;
    if (m?.active) out.set(r.person_id, [...(out.get(r.person_id) ?? []), m.name]);
  }
  const { data: aff } = await adminDb().from("people").select("id").in("id", personIds).not("affiliate_since", "is", null);
  for (const p of aff ?? []) out.set(p.id, [...(out.get(p.id) ?? []), "Affiliate"]);
  return out;
}

/** Nivel más alto de cada persona. */
export async function topLevels(personIds: string[]): Promise<Map<string, Level>> {
  const out = new Map<string, Level>();
  if (!personIds.length) return out;
  const { data } = await adminDb().from("icdc_person_levels").select("person_id, icdc_levels(id, name, rank, active)").in("person_id", personIds);
  for (const r of data ?? []) {
    const l = r.icdc_levels as unknown as Level;
    const cur = out.get(r.person_id);
    if (!cur || l.rank > cur.rank) out.set(r.person_id, l);
  }
  return out;
}

export type AlumniRow = {
  person_id: string; name: string; country: string | null;
  courses: { kind: IcdcKind; title: string; city: string | null; country: string | null; year: string | null; certificate_no: string | null }[];
  level: string | null;
};

/** Buscador público: por número de certificado (siempre) o por nombre (solo quien aceptó aparecer). */
export async function searchAlumni(q: string): Promise<AlumniRow[]> {
  const term = q.trim();
  if (term.length < 3) return [];
  const db = adminDb();
  const byNumber = /^(ICDC|TTT)-\d{4}-\d{3,}$/i.test(term);
  let personIds: string[];
  if (byNumber) {
    const { data } = await db.from("icdc_registrations").select("person_id").eq("certificate_no", term.toUpperCase()).eq("status", "completed");
    personIds = (data ?? []).map((r) => r.person_id);
  } else {
    const like = `%${term.replace(/[%_\\,()]/g, " ")}%`;
    const { data } = await db.from("people").select("id, icdc_registrations!inner(status)").eq("icdc_public", true)
      .eq("icdc_registrations.status", "completed").ilike("full_name", like).limit(50);
    personIds = (data ?? []).map((r) => r.id);
  }
  if (!personIds.length) return [];
  const [{ data: people }, { data: regs }, lv] = await Promise.all([
    db.from("people").select("id, full_name, country").in("id", personIds),
    db.from("icdc_registrations").select(`person_id, certificate_no, icdc_events(kind, title, city, country, start_date)`)
      .in("person_id", personIds).eq("status", "completed"),
    topLevels(personIds),
  ]);
  return (people ?? []).map((p) => ({
    person_id: p.id, name: p.full_name ?? "—", country: p.country,
    courses: (regs ?? []).filter((r) => r.person_id === p.id).map((r) => {
      const e = r.icdc_events as unknown as { kind: IcdcKind; title: string; city: string | null; country: string | null; start_date: string | null };
      return { kind: e.kind, title: e.title, city: e.city, country: e.country, year: e.start_date?.slice(0, 4) ?? null,
        certificate_no: byNumber ? r.certificate_no : null };
    }).sort((a, b) => (a.year ?? "").localeCompare(b.year ?? "")),
    level: lv.get(p.id)?.name ?? null,
  })).sort((a, b) => a.name.localeCompare(b.name));
}

export const OFFICIAL_LANGS = locales;
