"use client";

// "Material nuevo desde tu última visita" (Pablo, 31/12/2026). Se guarda SOLO en el navegador de la persona
// (localStorage): la fecha de su última visita a la Biblioteca. No hay cookies ni se manda nada al servidor.
//  - Primera visita (no hay fecha): se le muestra que hay material nuevo, para invitarla a entrar.
//  - Visitas siguientes: se cuenta lo publicado después de su última visita.
// Al entrar a la Biblioteca se guarda la fecha nueva; la anterior se conserva durante esa sesión para marcar
// con "Nuevo" lo que todavía no había visto.

const SEEN = "icf-library-seen";
const PREVIOUS = "icf-library-previous";
export const SEEN_EVENT = "icf-library-seen";
/** En la primera visita se marcan como nuevos los más recientes. */
export const FIRST_VISIT_NEW = 3;

function get(store: "local" | "session", key: string): string | null {
  try {
    return (store === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}
function set(store: "local" | "session", key: string, value: string) {
  try {
    (store === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    /* navegador sin almacenamiento: no pasa nada */
  }
}

/** Fecha de la última visita a la Biblioteca, o null si nunca ha entrado. */
export const lastSeen = () => get("local", SEEN);

/** Visita anterior a esta sesión ("first" si es la primera). */
export function previousVisit(): string {
  return get("session", PREVIOUS) ?? lastSeen() ?? "first";
}

/** La persona entró a la Biblioteca: desde ahora, lo nuevo se cuenta a partir de este momento. */
export function markSeen() {
  if (!get("session", PREVIOUS)) set("session", PREVIOUS, lastSeen() ?? "first");
  set("local", SEEN, new Date().toISOString());
  window.dispatchEvent(new Event(SEEN_EVENT));
}

export type Latest = { id: string; date: string; title: string; kind: string; access: string };
let latest: Promise<Latest[]> | null = null;
/** Lo más reciente de la Biblioteca (una sola petición por página). */
export function fetchLatest(locale: string): Promise<Latest[]> {
  latest ??= fetch(`/api/library/latest?lang=${locale}`).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  return latest;
}

/** Cuántos materiales son nuevos para esta persona ("first" = primera visita). */
export function countNew(items: Latest[], since: string | null): number | "first" {
  if (!items.length) return 0;
  if (!since || since === "first") return "first";
  return items.filter((i) => i.date > since).length;
}
