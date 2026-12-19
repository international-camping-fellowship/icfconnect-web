// Sube a la Galería del panel (Sanity) las fotos elegidas en el repositorio privado de fotos.
//
// Uso:  node scripts/subir-galeria.ts DIR      (DIR = carpeta "galeria" del repositorio privado icf-fotos)
// Lee DIR/seleccion.json y DIR/fotos/<archivo>. Crea un documento galleryPhoto por foto, ya aprobado,
// con etiquetas, país, campamento o evento y si rota en el sitio ("featured").
// Los _id son fijos (gallery-icf-<archivo>), así que se puede correr varias veces sin duplicar.
// Necesita la llave de escritura de Sanity (SANITY_WRITE_TOKEN; ver docs/migracion.md).
// En la sesión de Claude, Node necesita NODE_USE_ENV_PROXY=1 para salir a internet.
// Las fotos NUNCA van a este repositorio (es público): solo este script.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const API = "https://8z5zhs0u.api.sanity.io/v2026-12-01";
const DATASET = "production";

type Foto = { file: string; country: string | null; organization: string | null; tags: string[]; featured: boolean };

async function sanity(path: string, init: RequestInit = {}) {
  const token = process.env.SANITY_WRITE_TOKEN;
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(`Sanity ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const dir = process.argv[2];
if (!dir) {
  console.log("Uso: node scripts/subir-galeria.ts DIR");
  process.exit(1);
}
const fotos: Foto[] = JSON.parse(readFileSync(join(dir, "seleccion.json"), "utf8"));
const cacheFile = join(dir, ".subidas.json"); // archivo → id del asset en Sanity (no se sube a git)
const cache: Record<string, string> = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, "utf8")) : {};

let done = 0;
for (const f of fotos) {
  if (!cache[f.file]) {
    const out = (await sanity(`/assets/images/${DATASET}?filename=icf-${f.file}`, {
      method: "POST",
      headers: { "Content-Type": "image/jpeg" },
      body: readFileSync(join(dir, "fotos", f.file)),
    })) as { document: { _id: string } };
    cache[f.file] = out.document._id;
    writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
  }
  const doc = {
    _id: `gallery-icf-${f.file.replace(/\.\w+$/, "")}`,
    _type: "galleryPhoto",
    status: "approved",
    image: { _type: "image", asset: { _type: "reference", _ref: cache[f.file] } },
    tags: f.tags,
    ...(f.country ? { country: f.country } : {}),
    ...(f.organization ? { organization: f.organization } : {}),
    consent: true,
    featured: f.featured,
  };
  await sanity(`/data/mutate/${DATASET}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: [{ createOrReplace: doc }] }),
  });
  done++;
  console.log(`✓ ${done}/${fotos.length} ${f.file} ${f.organization ?? f.country ?? ""}${f.featured ? " (rota)" : ""}`);
}
