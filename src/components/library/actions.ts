"use server";

import { adminDb } from "@/lib/supabase/admin";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { sendMail } from "@/lib/mail";
import { emails, settings } from "@/lib/members/mail-texts";
import { embedUrl } from "@/sanity/library";
import { libraryTopics } from "@/sanity/schemaTypes/options";
import type { LibraryAccess } from "@/lib/library/access";
import {
  LIBRARY_TYPES, MAX_LIBRARY_BYTES, createLibraryItem, createUploadTarget, libraryUploadsEnabled, removeUpload,
  uploadFolder, uploadedFile,
} from "@/lib/library/upload";
import { siteUrl } from "@/lib/icdc/data";

// "Comparte tu conocimiento": ver lib/library/upload.ts. Miembros (y Affiliates) y personal de la ICF.
// Máximo 10 envíos al día por persona.

export type LibraryError = "denied" | "disabled" | "invalid" | "type" | "size" | "url" | "consent" | "limit" | "error";
type Result<T> = ({ ok: true } & T) | { ok: false; error: LibraryError };

const DAILY_LIMIT = 10;
const TOPICS = new Set(libraryTopics.map((t) => t.value));
const ACCESS: LibraryAccess[] = ["public", "affiliates", "members"];

async function allowedViewer() {
  const viewer = await getViewer();
  if (!viewer || !(viewer.groups.member || isStaff(viewer))) return null;
  return viewer;
}

async function overLimit(personId: string) {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await adminDb().from("audit_log").select("id", { count: "exact", head: true })
    .eq("actor_id", personId).eq("action", "library_upload").gte("at", since);
  return (count ?? 0) >= DAILY_LIMIT;
}

/** Paso 1: dirección firmada para subir el archivo directo a Supabase. */
export async function startLibraryUpload(file: { name: string; size: number; type: string }): Promise<Result<{ path: string; signedUrl: string }>> {
  const viewer = await allowedViewer();
  if (!viewer) return { ok: false, error: "denied" };
  if (!libraryUploadsEnabled()) return { ok: false, error: "disabled" };
  if (!LIBRARY_TYPES[file.type]) return { ok: false, error: "type" };
  if (!(file.size > 0 && file.size <= MAX_LIBRARY_BYTES)) return { ok: false, error: "size" };
  if (await overLimit(viewer.person.id)) return { ok: false, error: "limit" };
  try {
    return { ok: true, ...(await createUploadTarget(viewer.person.id, String(file.name).slice(0, 200), file.type)) };
  } catch (e) {
    console.error("startLibraryUpload", e);
    return { ok: false, error: "error" };
  }
}

export type LibrarySubmission = {
  title: string; description: string; language: string; topics: string[]; access: string; author: string;
  memberId: string; path: string | null; url: string | null; consent: boolean; locale: string;
};

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Paso 2: con el archivo arriba (o con el enlace), crea el material "Por revisar" y avisa a quien revisa. */
export async function submitLibraryItem(s: LibrarySubmission): Promise<Result<object>> {
  const viewer = await allowedViewer();
  if (!viewer) return { ok: false, error: "denied" };
  if (!libraryUploadsEnabled()) return { ok: false, error: "disabled" };
  if (!s.consent) return { ok: false, error: "consent" };
  const title = clean(s.title, 160);
  if (!title) return { ok: false, error: "invalid" };

  // Archivo: tiene que estar en la carpeta de esta persona y ser de un tipo y tamaño permitidos.
  let storagePath: string | null = null;
  let fileKind: string | null = null;
  let url: string | null = null;
  if (s.path) {
    const path = String(s.path);
    if (!path.startsWith(`${uploadFolder(viewer.person.id)}/`) || path.includes("..")) return { ok: false, error: "invalid" };
    const info = await uploadedFile(path);
    if (!info) return { ok: false, error: "invalid" };
    if (!LIBRARY_TYPES[info.type] || info.size > MAX_LIBRARY_BYTES) {
      await removeUpload(path);
      return { ok: false, error: "type" };
    }
    storagePath = path;
    fileKind = info.type;
  } else {
    const link = clean(s.url, 500);
    try {
      const u = new URL(link);
      if (u.protocol !== "https:") throw new Error("not https");
    } catch {
      return { ok: false, error: "url" };
    }
    // Por ahora solo videos de YouTube o Vimeo (los documentos se suben como archivo).
    if (!embedUrl(link)) return { ok: false, error: "url" };
    url = link;
  }
  if (await overLimit(viewer.person.id)) return { ok: false, error: "limit" };

  const memberId = viewer.memberships.find((m) => m.id === s.memberId)?.id ?? null;
  const language = ["en", "es", "ru", "zh", "other"].includes(s.language) ? s.language : "en";
  const access = ACCESS.includes(s.access as LibraryAccess) ? (s.access as LibraryAccess) : "members";
  try {
    const id = await createLibraryItem({
      title, description: clean(s.description, 1500) || null, language,
      topics: (Array.isArray(s.topics) ? s.topics : []).map(String).filter((t) => TOPICS.has(t)).slice(0, 6),
      suggestedAccess: access, author: clean(s.author, 120) || null, sentBy: viewer.person.full_name ?? null, memberId,
      storagePath, fileKind, url,
    });
    await logAction({ id: viewer.person.id, email: viewer.email }, "library_upload", "libraryResource", undefined, { sanity_id: id, storagePath, url });

    // Aviso a quien revisa la Biblioteca (en el sitio de prueba llega a la dirección de prueba).
    const to = emails((await settings()).notify_library).join(", ");
    if (to) {
      const studio = `${siteUrl()}/studio/structure/libraryResource;${id}`;
      const rows = [
        ["Title", title], ["Sent by", `${viewer.person.full_name ?? ""} <${viewer.email}>`],
        ["Membership", viewer.memberships.find((m) => m.id === memberId)?.name ?? "—"],
        ["Suggested audience", access], ["Language", language],
        ["File or link", storagePath ? `${siteUrl()}/api/library/${id}` : url ?? ""],
      ];
      await sendMail({
        to,
        subject: `New Library material to review: ${title}`,
        replyTo: viewer.email,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#222">
<p>Someone sent material for the ICF Library. Please review it, agree with the author who can see it, add topics and click <b>Approve &amp; publish</b>:</p>
<table cellpadding="4">${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join("")}</table>
<p><a href="${studio}" style="color:#00483A;font-weight:bold">Open it in the editors’ panel</a> (list “Library to review”).</p>
<p style="color:#666">You can reply to this email to write to the author.</p></div>`,
      }).catch((e) => console.error("library notice", e));
    }
    return { ok: true };
  } catch (e) {
    console.error("submitLibraryItem", e);
    return { ok: false, error: "error" };
  }
}
