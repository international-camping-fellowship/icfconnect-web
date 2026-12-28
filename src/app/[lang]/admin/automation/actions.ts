"use server";

import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/supabase/admin";
import { canEditMembers, getViewer } from "@/lib/members/viewer";
import { logAction } from "@/lib/members/login-code";
import {
  REMINDER_KINDS, dueMilestones, dueReminders, runDaily, sendMilestone, sendReminder, todayUtc, type RunSummary,
} from "@/lib/members/automation";

// Acciones de "Tareas automáticas": prender/apagar, correr ahora y mandarse una muestra de cada correo.

export type AutomationState = { status?: "saved" | "ran" | "samples" | "denied" | "error"; at?: number; summary?: RunSummary; message?: string };

async function editor() {
  const v = await getViewer();
  return canEditMembers(v) ? v : null;
}

export async function toggleAutomation(_: AutomationState, form: FormData): Promise<AutomationState> {
  const v = await editor();
  if (!v) return { status: "denied", at: Date.now() };
  const key = String(form.get("key"));
  if (key !== "automation_reminders" && key !== "automation_milestones") return { status: "error", at: Date.now() };
  const value = form.get("value") === "on" ? "on" : "off";
  const { error } = await adminDb().from("settings").upsert({ key, value });
  if (error) return { status: "error", at: Date.now(), message: error.message };
  await logAction({ id: v.person.id, email: v.email }, "automation_toggle", "settings", undefined, { key, value });
  revalidatePath("/[lang]/admin/automation", "page");
  return { status: "saved", at: Date.now() };
}

export async function runNow(): Promise<AutomationState> {
  const v = await editor();
  if (!v) return { status: "denied", at: Date.now() };
  try {
    const summary = await runDaily("manual", v.email);
    revalidatePath("/[lang]/admin/automation", "page");
    return { status: "ran", at: Date.now(), summary };
  } catch (e) {
    return { status: "error", at: Date.now(), message: e instanceof Error ? e.message : String(e) };
  }
}

/** Una muestra de cada recordatorio y del aniversario, a quien la pide (no queda como enviado). */
export async function sendSamples(): Promise<AutomationState> {
  const v = await editor();
  if (!v) return { status: "denied", at: Date.now() };
  try {
    const today = todayUtc();
    const sample = (await dueReminders(today))[0];
    const base = sample ?? {
      kind: "reminder_30" as const, memberId: "00000000-0000-0000-0000-000000000000", memberName: "Sample Camp",
      memberKind: "camp", country: "MX", expiry: today, contact: {
        id: v.person.id, email: v.email, full_name: v.person.full_name ?? "Sample Contact", language: "en", do_not_email: false,
      },
    };
    for (const kind of REMINDER_KINDS) await sendReminder({ ...base, kind }, { to: v.email, log: false });
    // Aniversario: el primero de este año o, si no hay, del siguiente.
    let year = Number(today.slice(0, 4));
    let m = (await dueMilestones(year)).due[0];
    if (!m) m = (await dueMilestones(++year)).due[0];
    if (m) await sendMilestone(m, year, { to: v.email, log: false });
    return { status: "samples", at: Date.now() };
  } catch (e) {
    return { status: "error", at: Date.now(), message: e instanceof Error ? e.message : String(e) };
  }
}
