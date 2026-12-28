"use server";

import { adminDb } from "@/lib/supabase/admin";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, uploadPhoto, uploadsEnabled } from "@/lib/gallery-upload";
import { galleryTags } from "@/sanity/schemaTypes/options";

// "Sube tus fotos": una foto por llamada (el navegador ya la achicó). Solo miembros; máximo 30 fotos al día por persona.
export type PhotoResult = { ok: true } | { ok: false; error: "denied" | "disabled" | "invalid" | "consent" | "limit" | "error" };

const TAGS = new Set(galleryTags.map((t) => t.value));
const DAILY_LIMIT = 30;
const text = (v: FormDataEntryValue | null, max: number) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s || null;
};

export async function uploadPhotoAction(form: FormData): Promise<PhotoResult> {
  const viewer = await getViewer();
  if (!viewer || !(viewer.groups.member || isStaff(viewer))) return { ok: false, error: "denied" };
  if (!uploadsEnabled()) return { ok: false, error: "disabled" };
  if (form.get("consent") !== "on") return { ok: false, error: "consent" };
  const file = form.get("photo");
  if (!file || typeof file === "string" || file.size === 0 || file.size > MAX_PHOTO_BYTES || !PHOTO_TYPES[file.type]) {
    return { ok: false, error: "invalid" };
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!PHOTO_TYPES[file.type](bytes)) return { ok: false, error: "invalid" };

  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await adminDb().from("audit_log").select("id", { count: "exact", head: true })
    .eq("actor_id", viewer.person.id).eq("action", "photo_upload").gte("at", since);
  if ((count ?? 0) >= DAILY_LIMIT) return { ok: false, error: "limit" };

  // Solo una membresía de la propia persona (campamento, asociación o empresa) puede quedar ligada a la foto.
  const wanted = text(form.get("memberId"), 40);
  const memberId = viewer.memberships.find((m) => m.id === wanted && m.kind !== "individual")?.id ?? null;
  const country = text(form.get("country"), 2);
  const language = text(form.get("language"), 2) ?? "en";
  try {
    const id = await uploadPhoto({
      bytes, type: file.type, filename: file.name || "photo.jpg",
      tags: form.getAll("tags").map(String).filter((t) => TAGS.has(t)).slice(0, 9),
      caption: text(form.get("caption"), 200), language: ["en", "es", "ru", "zh"].includes(language) ? language : "en",
      country: country && /^[A-Z]{2}$/.test(country) ? country : null,
      organization: text(form.get("organization"), 120), credit: text(form.get("credit"), 120), uploadedBy: viewer.email, memberId,
    });
    await logAction({ id: viewer.person.id, email: viewer.email }, "photo_upload", "galleryPhoto", undefined, { sanity_id: id });
    return { ok: true };
  } catch (e) {
    console.error("uploadPhotoAction", e);
    return { ok: false, error: "error" };
  }
}
