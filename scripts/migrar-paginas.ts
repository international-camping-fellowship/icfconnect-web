// Migra las páginas del WordPress actual (icfconnect.net) a las páginas del sitio nuevo, en el panel de Sanity.
//
// Uso (ver docs/migracion.md):
//   node scripts/migrar-paginas.ts --preparar DIR   Lee WordPress y deja en DIR/paginas un JSON por página nueva (en inglés)
//                                                    y los textos a traducir en DIR/textos. No escribe nada en Sanity.
//   node scripts/migrar-paginas.ts --subir DIR      Igual que en las noticias: agrega DIR/traducciones, sube imágenes y
//                                                    crea o reemplaza las páginas en Sanity (necesita la llave de escritura).
//
// Cada página nueva junta las páginas viejas que el mapa del sitio le asigna (`oldUrls` en src/content/site-map.ts),
// en ese orden; desde la segunda, cada una empieza con su título como subtítulo. Reglas:
//  - Solo se usan páginas marcadas "migrar" en docs/inventario/contenido.csv, y cada una una sola vez (la primera vez que aparece).
//  - Los formularios viejos se quitan: el sitio nuevo tendrá los suyos (etapa 5 del plan).
//  - Los álbumes de fotos (/icf-media/...) no se pasan: la Galería del panel los reemplaza.
//  - Las páginas viejas que ya estaban traducidas (Tours de estudio en es/ru/zh) se usan como esa traducción.
//  - Título y resumen salen del mapa del sitio (ya en los 4 idiomas).
// Los _id son fijos (page-<sección>-<página>), así que se puede correr varias veces sin duplicar.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { siteMap, type SitePage } from "../src/content/site-map.ts";
import { buildPlan } from "../src/sanity/translate/segments.ts";
import { WP, getJson, decode, htmlToBlocks, subir, report, type Block } from "./migrar-noticias.ts";

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

type WpPage = { id: number; link: string; status: string; title: { rendered: string }; content: { rendered: string } };

// Páginas viejas que son traducciones de otra: su contenido se usa como ese idioma.
const TRANSLATED: Record<string, { of: string; lang: "es" | "ru" | "zh" }> = {
  "/icf-programs/icf-camp-tours/spanish/": { of: "/icf-programs/icf-camp-tours/", lang: "es" },
  "/icf-programs/icf-camp-tours/russian/": { of: "/icf-programs/icf-camp-tours/", lang: "ru" },
  "/icf-programs/icf-camp-tours/chinese/": { of: "/icf-programs/icf-camp-tours/", lang: "zh" },
};
const SKIP_PREFIX = ["/icf-media/"];
// La portada de noticias vieja solo listaba noticias: la reemplaza "Últimas noticias".
const SKIP = new Set(["/news/"]);

/** Quita los "shortcodes" del editor viejo (WPBakery) y los formularios; los botones quedan como enlaces. */
function clean(html: string): string {
  const attr = (s: string, name: string) => s.match(new RegExp(`${name}=["“”″\u2033\u201d]+([^"“”″\u2033\u201d]*)`))?.[1];
  let out = html
    .replace(/&#8221;|&#8243;|&#8220;/g, '"')
    .replace(/<div class="wpcf7[\s\S]*?<\/form>\s*<\/div>/g, "")
    .replace(/<form[\s\S]*?<\/form>/g, "")
    .replace(/\[vc_raw_html[^\]]*\][\s\S]*?\[\/vc_raw_html\]/g, "")
    .replace(/\[(formidable|jsoncontentimporter|rev_slider_vc)[^\]]*\]/g, "");
  out = out.replace(/\[vc_btn([^\]]*)\]/g, (_m, a: string) => {
    const title = attr(a, "title") ?? "";
    const url = decodeURIComponent(attr(a, "link")?.match(/url:([^|]*)/)?.[1] ?? "");
    return url && title ? `<p><a href="${url}">${title}</a></p>` : "";
  });
  out = out.replace(/\[vc_tta_section([^\]]*)\]/g, (_m, a: string) => `<h3>${attr(a, "title") ?? ""}</h3>`);
  out = out.replace(/\[\/?vc_[a-z_]+[^\]]*\]/g, "");
  return out;
}

const heading = (text: string): Block => ({
  _type: "block", _key: `h${Math.random().toString(36).slice(2, 8)}`, style: "h2", markDefs: [],
  children: [{ _type: "span", _key: `s${Math.random().toString(36).slice(2, 8)}`, text, marks: [] }],
});

async function preparar(dir: string) {
  mkdirSync(join(dir, "paginas"), { recursive: true });
  mkdirSync(join(dir, "textos"), { recursive: true });

  const csv = readFileSync("docs/inventario/contenido.csv", "utf8").split("\n").slice(1);
  const migrar = new Set(csv.filter((l) => l.startsWith("página,") && l.trim().endsWith(",migrar")).map((l) => l.split(",")[1]));

  const pages: WpPage[] = [];
  for (let n = 1; ; n++) {
    const batch = (await getJson(`${WP}/pages?per_page=100&page=${n}&_fields=id,link,status,title,content`).catch(() => [])) as WpPage[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    pages.push(...batch);
    if (batch.length < 100) break;
  }
  const byPath = new Map(pages.filter((p) => p.status === "publish").map((p) => [new URL(p.link).pathname, p]));

  // Qué página nueva recibe cada página vieja (la primera que la lista).
  const targets: { path: string; page: SitePage }[] = [];
  for (const s of siteMap) {
    if (s.children.length === 0) targets.push({ path: s.slug, page: s });
    for (const p of s.children) targets.push({ path: `${s.slug}/${p.slug}`, page: p });
  }
  const used = new Set<string>();
  const unused = new Set([...migrar].filter((u) => !TRANSLATED[u]));
  let chars = 0, made = 0;

  for (const { path, page } of targets) {
    const sources = page.oldUrls.filter((u) => migrar.has(u) && !used.has(u) && !TRANSLATED[u] && !SKIP.has(u) && !SKIP_PREFIX.some((p) => u.startsWith(p)) && byPath.has(u));
    if (sources.length === 0) continue;
    const body: Block[] = [];
    sources.forEach((u, i) => {
      used.add(u); unused.delete(u);
      const wp = byPath.get(u)!;
      const blocks = htmlToBlocks(clean(wp.content.rendered));
      if (blocks.length === 0) return;
      if (i > 0) body.push(heading(decode(wp.title.rendered)));
      body.push(...blocks);
    });
    if (body.length === 0) continue;

    const i18n = <T,>(type: string, values: Partial<Record<string, T>>) =>
      Object.entries(values).filter(([, v]) => v).map(([language, value]) => ({ _key: language, _type: `internationalizedArray${type}Value`, language, value }));
    const bodies: Record<string, Block[]> = { en: body };
    for (const [u, t] of Object.entries(TRANSLATED)) {
      if (sources.includes(t.of) && byPath.has(u)) { bodies[t.lang] = htmlToBlocks(clean(byPath.get(u)!.content.rendered)); unused.delete(u); }
    }
    const doc = {
      _id: `page-${path.replace("/", "-")}`,
      _type: "page",
      path,
      title: i18n("String", page.title),
      summary: i18n("Text", page.summary),
      body: i18n("BlockContent", bodies),
      oldUrls: sources,
    };
    writeFileSync(join(dir, "paginas", `${doc._id}.json`), JSON.stringify(doc, null, 1));
    // Solo hace falta traducir el contenido (título y resumen ya vienen en los 4 idiomas).
    const plan = buildPlan({ ...doc, title: [doc.title[0]], summary: [] } as unknown as Record<string, unknown>);
    if (plan) {
      const segments = plan.segments.filter((s) => s.id.startsWith("body|"));
      writeFileSync(join(dir, "textos", `${doc._id}.json`), JSON.stringify(segments, null, 1));
      chars += segments.reduce((n, s) => n + s.text.length, 0);
    }
    made++;
    console.log(`${doc._id}: ${sources.length} página(s) vieja(s), ${body.length} bloques${Object.keys(bodies).length > 1 ? ` · ya traducida: ${Object.keys(bodies).slice(1).join(", ")}` : ""}`);
  }
  console.log(`\nPáginas nuevas preparadas: ${made} · caracteres a traducir (por idioma): ${chars}`);
  console.log(`Imágenes: ${report.images} · videos: ${report.iframes} · párrafos con shortcodes sin convertir: ${report.shortcodes}`);
  const skipped = [...unused].filter((u) => SKIP.has(u) || SKIP_PREFIX.some((p) => u.startsWith(p)));
  if (skipped.length) console.log(`\nNo se pasan (álbumes de fotos y lista de noticias: los reemplazan la Galería y Últimas noticias): ${skipped.join(" ")}`);
  const left = [...unused].filter((u) => !skipped.includes(u));
  if (left.length) console.log(`\n"Migrar" sin lugar en el mapa del sitio (decidir dónde van): ${left.join(" ")}`);
}

const prep = opt("--preparar");
const up = opt("--subir");
if (prep) await preparar(prep);
else if (up) await subir(up, "paginas");
else console.log("Uso: node scripts/migrar-paginas.ts --preparar DIR | --subir DIR  (ver docs/migracion.md)");
