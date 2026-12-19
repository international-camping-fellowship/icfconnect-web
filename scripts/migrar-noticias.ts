// Migra las noticias del WordPress actual (icfconnect.net) al panel de Sanity.
//
// Uso (ver docs/migracion.md):
//   node scripts/migrar-noticias.ts --preparar DIR      Lee WordPress y deja en DIR un JSON por noticia (en inglés)
//                                                        y los textos a traducir (DIR/textos/<id>.json). No escribe nada.
//   node scripts/migrar-noticias.ts --subir DIR         Agrega las traducciones de DIR/traducciones/<id>.<idioma>.json,
//                                                        sube las imágenes y crea o reemplaza las noticias en Sanity.
//                                                        Necesita permiso de escritura (llave de Sanity; ver docs/migracion.md).
// Opciones: --solo ID[,ID]  (solo esas noticias de WordPress) · --limite N
//
// Los _id son fijos (post-wp-<id de WordPress>), así que se puede correr varias veces sin duplicar.
// En la sesión de Claude, Node necesita NODE_USE_ENV_PROXY=1 para salir a internet.

import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { buildPlan, applyTranslations, LANGUAGES, type Lang } from "../src/sanity/translate/segments.ts";

export const WP = "https://www.icfconnect.net/wp-json/wp/v2";
const PROJECT = "8z5zhs0u";
const DATASET = "production";
const API = `https://${PROJECT}.api.sanity.io/v2026-12-01`;

// Categorías de WordPress → categorías del panel (src/sanity/schemaTypes/options.ts)
const CATEGORIES: Record<string, string> = {
  "association-news": "association-news",
  events: "events",
  icdc: "icdc",
  "icf-academy": "academy",
  "icf-camp-tours": "study-tours",
  "icf-news": "icf-news",
  "icf-presidents-remarks": "president",
  "international-camping-congress-icc": "icc",
  "meet-our-members": "members",
  "news-briefs": "news-briefs",
  "newsletter-article": "newsletter",
  "nominations-elections": "elections",
  partnerships: "partnerships",
  podcasts: "podcasts",
  research: "research",
};

type Span = { _type: "span"; _key: string; text: string; marks: string[] };
export type Block =
  | { _type: "block"; _key: string; style: string; markDefs: { _key: string; _type: "link"; href: string }[]; children: Span[]; listItem?: string; level?: number }
  | { _type: "image"; _key: string; alt?: string; _wpSrc?: string; asset?: { _type: "reference"; _ref: string } };

// ---------- utilidades ----------
const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
let keyCounter = 0;
const key = () => (keyCounter++).toString(36).padStart(6, "k");
export const decode = (html: string) => new JSDOM(`<p>${html}</p>`).window.document.body.textContent?.trim() ?? "";

export async function getJson(url: string, tries = 4): Promise<unknown> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "icfconnect-migration" } });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.json();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

// ---------- HTML de WordPress → Portable Text ----------
const BLOCK_TAGS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "UL", "OL", "FIGURE", "DIV", "SECTION", "ARTICLE", "TABLE", "PRE", "HR", "IFRAME", "IMG", "FIGCAPTION", "CENTER", "HEADER", "FOOTER", "ASIDE", "TBODY", "THEAD", "TR", "DL", "DT", "DD", "VIDEO"]);
export const report = { unknownTags: new Map<string, number>(), shortcodes: 0, iframes: 0, images: 0 };

export function htmlToBlocks(html: string): Block[] {
  const doc = new JSDOM(`<body>${html}</body>`).window.document;
  const blocks: Block[] = [];

  const newText = (style: string, extra: { listItem?: string; level?: number } = {}) =>
    ({ _type: "block" as const, _key: key(), style, markDefs: [] as { _key: string; _type: "link"; href: string }[], children: [] as Span[], ...extra });

  // Recorre contenido "en línea" y lo agrega al bloque actual; imágenes y videos se vuelven bloques propios.
  function inline(node: Node, block: ReturnType<typeof newText>, marks: string[]) {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        const text = (child.textContent ?? "").replace(/\s+/g, " ");
        if (text) block.children.push({ _type: "span", _key: key(), text, marks: [...marks] });
      } else if (child.nodeType === 1) {
        const el = child as Element;
        const tag = el.tagName;
        if (tag === "BR") block.children.push({ _type: "span", _key: key(), text: "\n", marks: [...marks] });
        else if (tag === "STRONG" || tag === "B") inline(el, block, [...marks, "strong"]);
        else if (tag === "EM" || tag === "I" || tag === "CITE") inline(el, block, [...marks, "em"]);
        else if (tag === "U") inline(el, block, [...marks, "underline"]);
        else if (tag === "A") {
          const href = el.getAttribute("href");
          if (href && !href.startsWith("#")) {
            const k = key();
            block.markDefs.push({ _key: k, _type: "link", href });
            inline(el, block, [...marks, k]);
          } else inline(el, block, marks);
        } else if (tag === "IMG") pending.push(imageBlock(el));
        else if (tag === "IFRAME" || tag === "VIDEO") pending.push(videoBlock(el));
        else if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") continue;
        else if (BLOCK_TAGS.has(tag)) { flush(block); walk(el); }
        else {
          if (!["SPAN", "SMALL", "SUP", "SUB", "CODE", "MARK", "FONT", "ABBR", "TIME", "S", "DEL", "INS", "LABEL", "BIG"].includes(tag))
            report.unknownTags.set(tag, (report.unknownTags.get(tag) ?? 0) + 1);
          inline(el, block, marks);
        }
      }
    }
  }

  let pending: Block[] = [];
  function finish(block: ReturnType<typeof newText>) {
    // Limpia espacios al inicio y al final, y une trozos con el mismo formato.
    const merged: Span[] = [];
    for (const s of block.children) {
      const last = merged[merged.length - 1];
      if (last && last.marks.join() === s.marks.join()) last.text += s.text; else merged.push({ ...s });
    }
    merged.forEach((s) => { s.text = s.text.replace(/ {2,}/g, " "); });
    if (merged.length) {
      merged[0].text = merged[0].text.replace(/^[ \n]+/, "");
      merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/[ \n]+$/, "");
    }
    block.children = merged.filter((s) => s.text.length > 0);
    const used = new Set(block.children.flatMap((s) => s.marks));
    block.markDefs = block.markDefs.filter((m) => used.has(m._key));
    const text = block.children.map((s) => s.text).join("");
    if (/\[[a-z_]+[^\]]*\]/.test(text)) report.shortcodes++;
    if (text.trim()) blocks.push({ ...block, children: block.children, markDefs: block.markDefs });
  }
  // Cierra el bloque actual (guarda una copia) y lo deja vacío para seguir; luego agrega imágenes/videos pendientes.
  function flush(block: ReturnType<typeof newText>) {
    finish(block);
    block.children = []; block.markDefs = [];
    block._key = key();
    blocks.push(...pending); pending = [];
  }

  function imageBlock(el: Element): Block {
    report.images++;
    const src = el.getAttribute("data-orig-file") ?? el.getAttribute("src") ?? "";
    // WordPress agrega -300x200 al nombre de las versiones pequeñas: pedimos el original.
    const original = src.replace(/-\d+x\d+(\.[a-z]+)$/i, "$1");
    return { _type: "image", _key: key(), _wpSrc: original, alt: el.getAttribute("alt") ?? "" };
  }
  function videoBlock(el: Element): Block {
    report.iframes++;
    const src = el.getAttribute("src") ?? el.querySelector("source")?.getAttribute("src") ?? "";
    const href = src.replace("youtube.com/embed/", "youtube.com/watch?v=").replace(/\?.*feature=oembed.*/, "");
    const b = newText("normal");
    const k = key();
    b.markDefs.push({ _key: k, _type: "link", href });
    b.children.push({ _type: "span", _key: key(), text: "▶ Video", marks: [k] });
    return b;
  }

  function walk(parent: Element, listType?: string, level = 0) {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType === 3) {
        if ((child.textContent ?? "").trim()) {
          const b = newText("normal"); inline({ childNodes: [child] } as unknown as Node, b, []); flush(b);
        }
        continue;
      }
      if (child.nodeType !== 1) continue;
      const el = child as Element;
      const tag = el.tagName;
      if (tag === "P" || tag === "PRE" || tag === "FIGCAPTION" || tag === "CENTER") {
        const b = newText("normal"); inline(el, b, []); flush(b);
      } else if (/^H[1-6]$/.test(tag)) {
        const b = newText(Number(tag[1]) <= 2 ? "h2" : "h3"); inline(el, b, []); flush(b);
      } else if (tag === "BLOCKQUOTE") {
        const b = newText("blockquote"); inline(el, b, []); flush(b);
      } else if (tag === "UL" || tag === "OL") {
        walk(el, tag === "UL" ? "bullet" : "number", level + 1);
      } else if (tag === "LI") {
        const b = newText("normal", { listItem: listType ?? "bullet", level: Math.max(1, level) });
        // Las listas dentro de la lista se recorren aparte.
        const nested = Array.from(el.children).filter((c) => c.tagName === "UL" || c.tagName === "OL");
        nested.forEach((n) => n.remove());
        inline(el, b, []); flush(b);
        nested.forEach((n) => walk(n, n.tagName === "UL" ? "bullet" : "number", level + 1));
      } else if (tag === "IMG") { blocks.push(imageBlock(el)); }
      else if (tag === "IFRAME" || tag === "VIDEO") { blocks.push(videoBlock(el)); }
      else if (tag === "HR" || tag === "SCRIPT" || tag === "STYLE") continue;
      else if (tag === "TR") {
        const b = newText("normal");
        Array.from(el.children).forEach((cell, i) => {
          // Los párrafos dentro de una celda se vuelven texto en línea, para que cada fila quede en un solo renglón.
          cell.querySelectorAll("p, div, h1, h2, h3, h4, h5, h6").forEach((inner) => inner.replaceWith(...Array.from(inner.childNodes), " "));
          if (i > 0) b.children.push({ _type: "span", _key: key(), text: " · ", marks: [] });
          inline(cell, b, []);
        });
        flush(b);
      } else if (BLOCK_TAGS.has(tag)) walk(el, listType, level);
      else { const b = newText("normal"); inline({ childNodes: [el] } as unknown as Node, b, []); flush(b); }
    }
  }

  walk(doc.body);
  return blocks;
}

// ---------- WordPress ----------
type WpPost = {
  id: number; date_gmt: string; slug: string; link: string; status: string;
  title: { rendered: string }; excerpt: { rendered: string }; content: { rendered: string };
  categories: number[]; featured_media: number;
};

async function fetchPosts(): Promise<WpPost[]> {
  const fields = "id,date_gmt,slug,link,status,title,excerpt,content,categories,featured_media";
  const all: WpPost[] = [];
  for (let page = 1; ; page++) {
    const batch = (await getJson(`${WP}/posts?per_page=50&page=${page}&_fields=${fields}`).catch(() => [])) as WpPost[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 50) break;
  }
  return all;
}

// ---------- preparar ----------
async function preparar(dir: string) {
  mkdirSync(join(dir, "noticias"), { recursive: true });
  mkdirSync(join(dir, "textos"), { recursive: true });

  // Solo las que el inventario propone migrar.
  const csv = readFileSync("docs/inventario/contenido.csv", "utf8").split("\n").slice(1);
  const migrar = new Set(csv.filter((l) => l.startsWith("entrada,") && l.trim().endsWith(",migrar")).map((l) => l.split(",")[1]));

  const cats = (await getJson(`${WP}/categories?per_page=100&_fields=id,slug`)) as { id: number; slug: string }[];
  const catSlug = new Map(cats.map((c) => [c.id, c.slug]));

  let posts = (await fetchPosts()).filter((p) => p.status === "publish" && migrar.has(new URL(p.link).pathname));
  const solo = opt("--solo")?.split(",").map(Number);
  if (solo) posts = posts.filter((p) => solo.includes(p.id));
  const limite = Number(opt("--limite") ?? 0);
  if (limite) posts = posts.slice(0, limite);

  // Fotos principales
  const mediaIds = [...new Set(posts.map((p) => p.featured_media).filter(Boolean))];
  const mediaUrl = new Map<number, string>();
  for (let i = 0; i < mediaIds.length; i += 50) {
    const media = (await getJson(`${WP}/media?per_page=50&include=${mediaIds.slice(i, i + 50).join(",")}&_fields=id,source_url`).catch(() => [])) as { id: number; source_url: string }[];
    media.forEach((m) => mediaUrl.set(m.id, m.source_url));
  }

  let chars = 0;
  for (const p of posts) {
    const en = <T,>(type: string, value: T) => [{ _key: "en", _type: `internationalizedArray${type}Value`, language: "en", value }];
    const excerpt = decode(p.excerpt.rendered).replace(/\s*(\[…\]|…|\.\.\.)$/, "…");
    const doc = {
      _id: `post-wp-${p.id}`,
      _type: "post",
      title: en("String", decode(p.title.rendered)),
      slug: { _type: "slug", current: p.slug },
      publishedAt: `${p.date_gmt}Z`,
      categories: [...new Set(p.categories.map((c) => CATEGORIES[catSlug.get(c) ?? ""]).filter(Boolean))],
      ...(mediaUrl.get(p.featured_media) ? { mainImage: { _type: "image", _wpSrc: mediaUrl.get(p.featured_media) } } : {}),
      ...(excerpt ? { excerpt: en("Text", excerpt) } : {}),
      body: en("BlockContent", htmlToBlocks(p.content.rendered)),
      oldUrl: new URL(p.link).pathname,
    };
    writeFileSync(join(dir, "noticias", `${doc._id}.json`), JSON.stringify(doc, null, 1));
    const plan = buildPlan(doc as unknown as Record<string, unknown>);
    if (plan) {
      writeFileSync(join(dir, "textos", `${doc._id}.json`), JSON.stringify(plan.segments, null, 1));
      chars += plan.segments.reduce((n, s) => n + s.text.length, 0);
    }
  }
  console.log(`Noticias preparadas: ${posts.length} (de ${migrar.size} marcadas "migrar" en el inventario)`);
  console.log(`Caracteres a traducir (por idioma): ${chars}`);
  console.log(`Imágenes en el texto: ${report.images} · videos: ${report.iframes} · párrafos con shortcodes sin convertir: ${report.shortcodes}`);
  if (report.unknownTags.size) console.log("Etiquetas HTML no reconocidas:", Object.fromEntries(report.unknownTags));
}

// ---------- subir ----------
async function sanity(path: string, init: RequestInit = {}) {
  // La llave llega de una de dos formas: variable SANITY_WRITE_TOKEN, o como "network secret" del entorno
  // de Claude (el proxy la agrega solo a las llamadas a la API de Sanity; aquí no se ve).
  const token = process.env.SANITY_WRITE_TOKEN;
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(`Sanity ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

export async function subir(dir: string, folder = "noticias") {
  const cachePath = join(dir, "imagenes-subidas.json");
  const uploaded: Record<string, string> = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};

  async function asset(src: string): Promise<string | null> {
    if (uploaded[src]) return uploaded[src];
    const res = await fetch(src, { headers: { "User-Agent": "icfconnect-migration" } });
    if (!res.ok) { console.warn(`  ⚠ imagen no disponible: ${src}`); return null; }
    const name = decodeURIComponent(new URL(src).pathname.split("/").pop() ?? "imagen");
    let out: { document: { _id: string } };
    try {
      out = (await sanity(`/assets/images/${DATASET}?filename=${encodeURIComponent(name)}`, {
        method: "POST",
        headers: { "Content-Type": res.headers.get("content-type") ?? "application/octet-stream" },
        body: Buffer.from(await res.arrayBuffer()),
      })) as { document: { _id: string } };
    } catch (e) {
      // Algunas imágenes viejas de WordPress están dañadas o en un formato que Sanity no acepta: se omiten.
      if (String(e).includes("Sanity 422")) { console.warn(`  ⚠ imagen no válida, se omite: ${src}`); return null; }
      throw e;
    }
    uploaded[src] = out.document._id;
    writeFileSync(cachePath, JSON.stringify(uploaded, null, 1));
    return uploaded[src];
  }

  const solo = opt("--solo")?.split(",").flatMap((s) => [s, `post-wp-${s}`]);
  const files = readdirSync(join(dir, folder)).filter((f) => !solo || solo.includes(f.replace(".json", "")));
  let done = 0;
  for (const file of files) {
    const doc = JSON.parse(readFileSync(join(dir, folder, file), "utf8"));

    // Traducciones
    const plan = buildPlan(doc);
    if (plan) {
      const translations: Partial<Record<Lang, Record<string, string>>> = {};
      for (const lang of LANGUAGES) {
        const f = join(dir, "traducciones", `${doc._id}.${lang}.json`);
        if (existsSync(f)) translations[lang] = JSON.parse(readFileSync(f, "utf8"));
      }
      Object.assign(doc, applyTranslations(doc, plan, translations));
    }

    // Imágenes (la misma imagen se usa en todos los idiomas)
    if (doc.mainImage?._wpSrc) {
      const id = await asset(doc.mainImage._wpSrc);
      doc.mainImage = id ? { _type: "image", asset: { _type: "reference", _ref: id } } : undefined;
    }
    const assetFor = new Map<string, string | null>();
    for (const item of doc.body ?? []) {
      for (const b of item.value as Block[]) {
        if (b._type === "image" && b._wpSrc) {
          if (!assetFor.has(b._wpSrc)) assetFor.set(b._wpSrc, await asset(b._wpSrc));
          const id = assetFor.get(b._wpSrc);
          delete b._wpSrc;
          if (id) b.asset = { _type: "reference", _ref: id };
        }
      }
      item.value = (item.value as Block[]).filter((b) => b._type !== "image" || b.asset);
    }
    if (!doc.mainImage) delete doc.mainImage;

    await sanity(`/data/mutate/${DATASET}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mutations: [{ createOrReplace: doc }] }),
    });
    done++;
    console.log(`✓ ${done}/${files.length} ${doc.slug?.current ?? doc.path} (${doc.title.map((t: { language: string }) => t.language).join(", ")})`);
  }
}

// Solo corre si se llama directamente (scripts/migrar-paginas.ts reutiliza estas funciones).
if (process.argv[1]?.endsWith("migrar-noticias.ts")) {
  const prep = opt("--preparar");
  const up = opt("--subir");
  if (prep) await preparar(prep);
  else if (up) await subir(up);
  else console.log("Uso: node scripts/migrar-noticias.ts --preparar DIR | --subir DIR  (ver docs/migracion.md)");
}
