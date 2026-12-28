import "server-only";
import { apiVersion, dataset, projectId } from "@/sanity/env";

// Fotos que suben los miembros ("Sube tus fotos"): entran a la Galería de Sanity como "Por revisar" y el equipo editorial
// las aprueba en /studio. Necesita SANITY_WRITE_TOKEN en Vercel (token de Sanity con permiso "Editor"), que solo usa
// el servidor. Sin esa llave el formulario avisa que todavía no está disponible.

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024; // el navegador achica la foto antes de mandarla
export const PHOTO_TYPES: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
};

const token = () => process.env.SANITY_WRITE_TOKEN;
export const uploadsEnabled = () => Boolean(token());
const api = (path: string) => `https://${projectId}.api.sanity.io/v${apiVersion}${path}`;

export type PhotoInput = {
  bytes: Buffer; type: string; filename: string; tags: string[]; caption: string | null; language: string;
  country: string | null; organization: string | null; credit: string | null; uploadedBy: string; memberId: string | null;
};

export async function uploadPhoto(p: PhotoInput): Promise<string> {
  const auth = { Authorization: `Bearer ${token()}` };
  const up = await fetch(api(`/assets/images/${dataset}?filename=${encodeURIComponent(p.filename)}`), {
    method: "POST", headers: { ...auth, "Content-Type": p.type }, body: new Uint8Array(p.bytes),
  });
  if (!up.ok) throw new Error(`Sanity asset ${up.status}: ${(await up.text()).slice(0, 200)}`);
  const asset = (await up.json()) as { document: { _id: string } };
  const doc = {
    _type: "galleryPhoto",
    status: "pending",
    image: { _type: "image", asset: { _type: "reference", _ref: asset.document._id } },
    tags: p.tags,
    ...(p.caption ? { caption: [{ _key: p.language, _type: "internationalizedArrayStringValue", language: p.language, value: p.caption }] } : {}),
    ...(p.country ? { country: p.country } : {}),
    ...(p.organization ? { organization: p.organization } : {}),
    ...(p.credit ? { credit: p.credit } : {}),
    consent: true,
    featured: false,
    uploadedBy: p.uploadedBy,
    ...(p.memberId ? { memberId: p.memberId } : {}),
  };
  const res = await fetch(api(`/data/mutate/${dataset}?returnIds=true`), {
    method: "POST", headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: [{ create: doc }] }),
  });
  if (!res.ok) throw new Error(`Sanity mutate ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const out = (await res.json()) as { results: { id: string }[] };
  return out.results[0]?.id ?? "";
}
