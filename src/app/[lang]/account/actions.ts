"use server";

import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import { changes, formObject, memberFields, personFields } from "@/lib/members/fields";

// Cada persona edita SOLO sus propios datos y los de las membresías donde es contacto (se publica al instante).
// Cada cambio queda en la bitácora con el antes y el después.

export type SaveState = { status?: "saved" | "invalid" | "denied" | "error"; at?: number };

export async function savePerson(_: SaveState, form: FormData): Promise<SaveState> {
  const viewer = await getViewer();
  if (!viewer) return { status: "denied" };
  const parsed = personFields.safeParse(Object.fromEntries(form));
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
  const raw = formObject(form);
  const parsed = memberFields.safeParse(raw);
  if (!parsed.success) return { status: "invalid", at: Date.now() };
  // Las membresías individuales no salen en el directorio: no tienen descripción, etiquetas ni casilla del directorio.
  const data = membership.kind === "individual"
    ? { ...parsed.data, description: membership.description, in_directory: membership.in_directory,
        segments: membership.segments, interests: membership.interests }
    : parsed.data;
  const diff = changes(membership, data);
  if (Object.keys(diff).length) {
    const { error } = await adminDb().from("members").update(data).eq("id", id);
    if (error) return { status: "error", at: Date.now() };
    await logAction({ id: viewer.person.id, email: viewer.email }, "update_member", "members", id, diff);
    revalidatePath("/[lang]/account", "page");
  }
  return { status: "saved", at: Date.now() };
}
