"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { isCountryCode } from "@/lib/countries";
import { locales } from "@/i18n/config";

// Cada persona edita SOLO sus propios datos y los de las membresías donde es contacto (se publica al instante).
// Cada cambio queda en la bitácora con el antes y el después.

export type SaveState = { status?: "saved" | "invalid" | "denied" | "error"; at?: number };

const text = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v));
const country = z.string().trim().transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isCountryCode(v));

const personSchema = z.object({
  full_name: text(120),
  country,
  phone: text(40),
  language: z.enum(locales),
});

const memberSchema = z.object({
  name: z.string().trim().min(2).max(160),
  country,
  city: text(120),
  website: text(200).refine((v) => v === null || /^https?:\/\/\S+\.\S+$/i.test(v)),
  founding_year: z.string().trim().transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1800 && v <= new Date().getFullYear())),
  phone: text(40),
  description: text(1200),
  in_directory: z.string().optional().transform((v) => v === "on"),
});

function changes<T extends Record<string, unknown>>(before: Record<string, unknown>, after: T) {
  const diff: Record<string, { from: unknown; to: unknown }> = {};
  for (const [k, v] of Object.entries(after)) if (before[k] !== v) diff[k] = { from: before[k], to: v };
  return diff;
}

export async function savePerson(_: SaveState, form: FormData): Promise<SaveState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "denied" };
  const parsed = personSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "invalid", at: Date.now() };
  const diff = changes(viewer.person, parsed.data);
  if (Object.keys(diff).length) {
    const { error } = await adminDb().from("people").update(parsed.data).eq("id", viewer.person.id);
    if (error) return { status: "error", at: Date.now() };
    await logAction({ id: viewer.person.id, email: viewer.email }, "update_self", "people", viewer.person.id, diff);
    revalidatePath("/[lang]/account", "page");
  }
  return { status: "saved", at: Date.now() };
}

export async function saveMember(_: SaveState, form: FormData): Promise<SaveState> {
  const viewer = await getViewer();
  const id = String(form.get("member_id") ?? "");
  const membership = viewer?.memberships.find((m) => m.id === id);
  if (!viewer || !membership) return { status: "denied" };
  const raw = Object.fromEntries(form);
  // Las membresías individuales no salen en el directorio: no tienen descripción ni casilla del directorio.
  if (membership.kind === "individual") raw.description = membership.description ?? "";
  const parsed = memberSchema.safeParse(raw);
  if (!parsed.success) return { status: "invalid", at: Date.now() };
  const data = membership.kind === "individual" ? { ...parsed.data, in_directory: membership.in_directory } : parsed.data;
  const diff = changes(membership, data);
  if (Object.keys(diff).length) {
    const { error } = await adminDb().from("members").update(data).eq("id", id);
    if (error) return { status: "error", at: Date.now() };
    await logAction({ id: viewer.person.id, email: viewer.email }, "update_member", "members", id, diff);
    revalidatePath("/[lang]/account", "page");
  }
  return { status: "saved", at: Date.now() };
}
