// Genera src/content/redirects.json: cada dirección vieja de icfconnect.net (WordPress) → su dirección nueva (sin idioma).
// El sitio (src/proxy.ts) la usa para redirigir con 301 cuando el dominio pase al sitio nuevo.
//
// Uso: node scripts/generar-redirecciones.ts     (lee Sanity sin llave; vuelve a correrlo si se migran más noticias o páginas)
//
// Orden de prioridad (gana la primera): noticias migradas (oldUrl) → páginas del panel (oldUrls) → mapa del sitio (oldUrls)
// → inventario (docs/inventario/contenido.csv): lo que no se migró va a su sección (entradas → Noticias; páginas → la
// página nueva de su carpeta padre, o la portada).
import { readFileSync, writeFileSync } from "node:fs";
import { siteMap } from "../src/content/site-map.ts";

const PROJECT = "8z5zhs0u";
const norm = (p: string) => {
  let s = decodeURIComponent(p.trim()).toLowerCase();
  if (!s.startsWith("/")) s = `/${s}`;
  if (!s.endsWith("/")) s += "/";
  return s;
};

async function sanity<T>(query: string): Promise<T> {
  const url = `https://${PROJECT}.apicdn.sanity.io/v2026-12-01/data/query/production?query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sanity ${res.status}`);
  return ((await res.json()) as { result: T }).result;
}

const map = new Map<string, string>();
const add = (old: string, to: string) => { const k = norm(old); if (k !== "/" && !map.has(k)) map.set(k, to); };

// Casos decididos a mano (no tienen página propia en el sitio nuevo).
const MANUAL: Record<string, string> = {
  "/events/": "/news", "/events/2024-2/": "/news", "/events/thankstocamp/": "/news", "/calendar-of-events/": "/news",
  "/icc2026-registration-form/": "/programs/congress",
  "/icf-membership-draft/": "/membership/join", "/test-membership/": "/membership/join",
  "/homepage/": "/",
};
for (const [old, to] of Object.entries(MANUAL)) add(old, to);

const posts = await sanity<{ oldUrl: string; slug: string }[]>(`*[_type=="post" && defined(oldUrl) && defined(slug.current)]{oldUrl,"slug":slug.current}`);
for (const p of posts) add(p.oldUrl, `/news/${p.slug}`);
const pages = await sanity<{ oldUrls: string[]; path: string }[]>(`*[_type=="page" && defined(oldUrls) && !(_id in path("drafts.**"))]{oldUrls,path}`);
for (const p of pages) for (const u of p.oldUrls) add(u, `/${p.path}`);
for (const s of siteMap) {
  for (const p of s.children) for (const u of p.oldUrls) add(u, `/${s.slug}/${p.slug}`);
  for (const u of s.oldUrls ?? []) add(u, `/${s.slug}`);
}

// Inventario: lo que quedó sin destino.
const rows = readFileSync("docs/inventario/contenido.csv", "utf8").trim().split("\n").slice(1)
  .map((l) => l.match(/("([^"]|"")*"|[^,]*)/g)!.filter((_, i) => i % 2 === 0));
const parentTarget = (path: string): string => {
  const parts = norm(path).split("/").filter(Boolean);
  for (let n = parts.length - 1; n > 0; n--) {
    const t = map.get(`/${parts.slice(0, n).join("/")}/`);
    if (t) return t;
  }
  return "/";
};
let fallback = 0;
for (const [tipo, url] of rows) {
  if (!url || map.has(norm(url))) continue;
  add(url, tipo === "entrada" ? "/news" : parentTarget(url));
  fallback++;
}

const out = Object.fromEntries([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("src/content/redirects.json", `${JSON.stringify(out, null, 1)}\n`);
console.log(`noticias ${posts.length}, páginas del panel ${pages.length}, total ${map.size} direcciones (${fallback} a su sección)`);
