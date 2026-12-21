// Sube archivos al almacenamiento PRIVADO de Supabase (bucket "private"), que el sitio usa para el paquete de bienvenida:
// guía de marca, logos, firmas, sello, fondo del certificado y tipografías. Nada de esto va al repositorio (es público).
//
// Uso (solo Claude o una persona técnica):
//   NODE_USE_ENV_PROXY=1 node scripts/subir-archivos.ts <carpeta-local> <prefijo-en-el-bucket>
//   p. ej.  node scripts/subir-archivos.ts ~/kit/logos kit/logos
//
// Necesita SUPABASE_ACCESS_TOKEN (ver scripts/supabase-sql.ts). La llave secreta se pide a la API de administración
// en el momento y no se guarda en ningún archivo. Las rutas que espera el sitio están en src/lib/members/kit.ts.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { PROJECT_REF } from "./supabase-sql.ts";

const BUCKET = "private";
const TYPES: Record<string, string> = {
  ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
  ".ttf": "font/ttf", ".otf": "font/otf",
};

async function secretKey(): Promise<string> {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) throw new Error("Falta SUPABASE_ACCESS_TOKEN");
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/api-keys?reveal=true`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`API de administración: ${res.status}`);
  const keys = (await res.json()) as { type?: string; name?: string; api_key?: string }[];
  const key = keys.find((k) => k.type === "secret")?.api_key ?? keys.find((k) => k.name === "service_role")?.api_key;
  if (!key) throw new Error("No se encontró la llave secreta");
  return key;
}

const [dir, prefix] = process.argv.slice(2);
if (!dir || !prefix) throw new Error("Uso: node scripts/subir-archivos.ts <carpeta> <prefijo>");

const key = await secretKey();
const base = `https://${PROJECT_REF}.supabase.co/storage/v1`;
const auth = { Authorization: `Bearer ${key}`, apikey: key };

const bucket = await fetch(`${base}/bucket/${BUCKET}`, { headers: auth });
if (bucket.status === 400 || bucket.status === 404) {
  const made = await fetch(`${base}/bucket`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }),
  });
  if (!made.ok) throw new Error(`No se pudo crear el bucket: ${await made.text()}`);
  console.log(`Bucket "${BUCKET}" creado (privado)`);
}

for (const name of readdirSync(dir).sort()) {
  const file = join(dir, name);
  if (!statSync(file).isFile()) continue;
  const type = TYPES[extname(name).toLowerCase()] ?? "application/octet-stream";
  const res = await fetch(`${base}/object/${BUCKET}/${prefix}/${encodeURIComponent(name)}`, {
    method: "POST",
    headers: { ...auth, "Content-Type": type, "x-upsert": "true" },
    body: readFileSync(file),
  });
  console.log(res.ok ? "✓" : "✗", `${prefix}/${name}`, res.ok ? "" : await res.text());
}
