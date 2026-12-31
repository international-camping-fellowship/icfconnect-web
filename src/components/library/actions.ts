"use server";

import { adminDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/members/viewer";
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
import { createHash } from "node:crypto";
import { headers } from "next/headers";

// "Comparte tu conocimiento": ver lib/library/upload.ts. Lo puede mandar CUALQUIER persona (decidido por Pablo el
// 31/12/2026: p. ej. alguien de su equipo que no es miembro); todo pasa por la revisión de la ICF antes de publicarse.
// Quien entró queda identificado; quien no, da su nombre y correo. Límites contra abusos (cuentan en audit_log):
// con sesión, 10 envíos al día; sin sesión, 3 al día por correo y por conexión, y 30 al día entre todas las visitas.

export type LibraryError = "denied" | "disabled" | "invalid" | "type" | "size" | "url" | "consent" | "limit" | "guest" | "error";
type Result<T> = ({ ok: true } & T) | { ok: false; error: LibraryError };
export type GuestInfo = { name: string; email: string; website: string };

const DAILY_LIMIT = 10;
const GUEST_LIMIT = 3;
const GUESTS_PER_DAY = 30;
const TOPICS = new Set(libraryTopics.map((t) => t.value));
const ACCESS: LibraryAccess[] = ["public", "affiliates", "members"];

type Sender = {
  personId: string | null; email: string; name: string | null; folder: string; ip: string;
  memberships: { id: string; name: string }[];
};

/** Conexión de quien manda, cifrada (solo para contar envíos; no se guarda la dirección real). */
async function ipHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`icf-library:${ip}`).digest("hex").slice(0, 32);
}

async function sender(guest?: GuestInfo): Promise<Sender | null> {
  const ip = await ipHash();
  const viewer = await getViewer();
  if (viewer) {
    return {
      personId: viewer.person.id, email: viewer.email, name: viewer.person.full_name ?? null, ip,
      folder: uploadFolder(viewer.person.id), memberships: viewer.memberships.map((m) => ({ id: m.id, name: m.name })),
    };
  }
  if (!guest || guest.website) return null; // "website" es una trampa para robots: las personas no la ven
  const name = clean(guest.name, 120);
  const email = clean(guest.email, 200).toLowerCase();
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { personId: null, email, name, ip, folder: "uploads/guest", memberships: [] };
}

async function count(action: string, filter: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await filter(adminDb().from("audit_log").select("id", { count: "exact", head: true })
    .eq("action", action).gte("at", since));
  return count ?? 0;
}

/** ¿Ya llegó al límite del día? Cuenta tanto los envíos como los archivos empezados (para que no llenen el espacio). */
async function overLimit(s: Sender, action: "library_upload" | "library_upload_start") {
  const extra = action === "library_upload_start" ? 2 : 1; // se vale reintentar alguna subida
  if (s.personId) return (await count(action, (q) => q.eq("actor_id", s.personId))) >= DAILY_LIMIT * extra;
  const [byEmail, byIp, all] = await Promise.all([
    count(action, (q) => q.is("actor_id", null).eq("actor_label", s.email)),
    count(action, (q) => q.is("actor_id", null).eq("details->>ip", s.ip)),
    count(action, (q) => q.is("actor_id", null)),
  ]);
  return byEmail >= GUEST_LIMIT * extra || byIp >= GUEST_LIMIT * extra || all >= GUESTS_PER_DAY * extra;
}

const log = (s: Sender, action: string, details: Record<string, unknown>) =>
  logAction({ id: s.personId, email: s.email }, action, "libraryResource", undefined, { ...details, ip: s.ip, guest: !s.personId });

/** Paso 1: dirección firmada para subir el archivo directo a Supabase. */
export async function startLibraryUpload(file: { name: string; size: number; type: string }, guest?: GuestInfo): Promise<Result<{ path: string; signedUrl: string }>> {
  const s = await sender(guest);
  if (!s) return { ok: false, error: "guest" };
  if (!libraryUploadsEnabled()) return { ok: false, error: "disabled" };
  if (!LIBRARY_TYPES[file.type]) return { ok: false, error: "type" };
  if (!(file.size > 0 && file.size <= MAX_LIBRARY_BYTES)) return { ok: false, error: "size" };
  if (await overLimit(s, "library_upload_start")) return { ok: false, error: "limit" };
  try {
    const target = await createUploadTarget(s.folder, String(file.name).slice(0, 200), file.type);
    await log(s, "library_upload_start", { path: target.path, size: file.size });
    return { ok: true, ...target };
  } catch (e) {
    console.error("startLibraryUpload", e);
    await log(s, "library_upload_failed", { step: "start", error: String(e).slice(0, 300) }).catch(() => {});
    return { ok: false, error: "error" };
  }
}

export type LibrarySubmission = {
  title: string; description: string; language: string; topics: string[]; access: string; author: string;
  memberId: string; path: string | null; url: string | null; consent: boolean; locale: string; guest?: GuestInfo;
};

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Paso 2: con el archivo arriba (o con el enlace), crea el material "Por revisar" y avisa a quien revisa. */
export async function submitLibraryItem(s: LibrarySubmission): Promise<Result<object>> {
  const who = await sender(s.guest);
  if (!who) return { ok: false, error: "guest" };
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
    if (!path.startsWith(`${who.folder}/`) || path.includes("..")) return { ok: false, error: "invalid" };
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
  if (await overLimit(who, "library_upload")) return { ok: false, error: "limit" };

  const memberId = who.memberships.find((m) => m.id === s.memberId)?.id ?? null;
  const language = ["en", "es", "ru", "zh", "other"].includes(s.language) ? s.language : "en";
  const access = ACCESS.includes(s.access as LibraryAccess) ? (s.access as LibraryAccess) : "members";
  try {
    const id = await createLibraryItem({
      title, description: clean(s.description, 1500) || null, language,
      topics: (Array.isArray(s.topics) ? s.topics : []).map(String).filter((t) => TOPICS.has(t)).slice(0, 6),
      suggestedAccess: access, author: clean(s.author, 120) || null,
      sentBy: who.name ? `${who.name}${who.personId ? "" : " (not signed in)"}` : null, memberId,
      storagePath, fileKind, url,
    });
    await log(who, "library_upload", { sanity_id: id, storagePath, url });

    // Aviso a quien revisa la Biblioteca (en el sitio de prueba llega a la dirección de prueba).
    const to = emails((await settings()).notify_library).join(", ");
    if (to) {
      const studio = `${siteUrl()}/studio/structure/libraryResource;${id}`;
      const rows = [
        ["Title", title], ["Sent by", `${who.name ?? ""} <${who.email}>${who.personId ? "" : " — not signed in: check who this is before publishing"}`],
        ["Membership", who.memberships.find((m) => m.id === memberId)?.name ?? "—"],
        ["Suggested audience", access], ["Language", language],
        ["File or link", storagePath ? `${siteUrl()}/api/library/${id}` : url ?? ""],
      ];
      await sendMail({
        to,
        subject: `New Library material to review: ${title}`,
        replyTo: who.email,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#222">
<p>Someone sent material for the ICF Library. Please review it, agree with the author who can see it, add topics and click <b>Approve &amp; publish</b>:</p>
<table cellpadding="4">${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join("")}</table>
<p><a href="${studio}" style="color:#00483A;font-weight:bold">Open it in the editors’ panel</a> (list “Library to review”).</p>
<p style="color:#666">You can reply to this email to write to the author.</p></div>`,
      }).catch((e) => console.error("library notice", e));
    }
    return { ok: true };
  } catch (e) {
    // Se guarda el motivo (p. ej. "Sanity mutate 401") para poder revisarlo; el archivo huérfano se borra.
    console.error("submitLibraryItem", e);
    await log(who, "library_upload_failed", { step: "submit", error: String(e).slice(0, 300), storagePath }).catch(() => {});
    if (storagePath) await removeUpload(storagePath).catch(() => {});
    return { ok: false, error: "error" };
  }
}
