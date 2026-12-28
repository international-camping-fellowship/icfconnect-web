import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/mail";
import { countryName } from "@/lib/countries";
import { siteUrl } from "@/lib/icdc/data";
import { milestones } from "./admin-queries";
import { milestonePdf } from "./documents";
import { FILES, saveDocument, storageFile, type Attachment } from "./kit";
import { emails, fill, settings, signatureHtml, templates, toHtml, type TemplateKey } from "./mail-texts";
import { TYPE_LABEL, ddmmyyyy } from "./welcome";

// Tareas automáticas (fase 4): lo que hacían Recordatorios.gs y Aniversarios.gs.
// - Recordatorios: 30 y 15 días antes de vencer, y hasta 3 avisos después de vencer (uno al mes).
// - Aniversarios: del 25 al 31 de enero, certificado y correo a cada membresía vigente que cumple 5, 10, 15, 20, 25,
//   30 años de fundada (y luego cada 10), y un reporte a la Secretaría (ajuste notify_milestones).
// Cada correo queda en email_log con el vencimiento (o el año) en `ref`, así nunca se manda dos veces.
// Se prenden y apagan en el panel (ajustes automation_reminders y automation_milestones). Fuera de producción,
// sendMail desvía todo a la dirección de prueba.

export const REMINDER_KINDS = ["reminder_30", "reminder_15", "expiry_day", "expired_1", "expired_2", "expired_3"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];
/** Máximo de correos por corrida (lo que no alcanza sale al día siguiente). */
export const MAX_PER_RUN = 40;
/** El primer aviso de vencida solo sale si venció hace menos de esto (no despierta membresías viejas). */
const FIRST_EXPIRED_WINDOW = 31;
const DAY = 86_400_000;

export const todayUtc = () => new Date().toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

type Contact = { id: string; email: string; full_name: string | null; language: string; do_not_email: boolean };
export type DueReminder = {
  kind: ReminderKind; memberId: string; memberName: string; memberKind: string; country: string | null; expiry: string;
  contact: Contact;
};

async function primaryContacts(memberIds: string[]) {
  const map = new Map<string, Contact>();
  for (let i = 0; i < memberIds.length; i += 200) {
    const { data, error } = await adminDb().from("member_contacts")
      .select("member_id, people(id, email, full_name, language, do_not_email)")
      .eq("is_primary", true).in("member_id", memberIds.slice(i, i + 200));
    if (error) throw new Error(error.message);
    for (const r of data ?? []) {
      const p = r.people as unknown as Contact | null;
      if (p) map.set(r.member_id, p);
    }
  }
  return map;
}

/** Qué recordatorio le toca hoy a cada membresía (sin mandar nada). */
export async function dueReminders(today = todayUtc()): Promise<DueReminder[]> {
  const db = adminDb();
  const from = new Date(Date.parse(today) - 100 * DAY).toISOString().slice(0, 10);
  const to = new Date(Date.parse(today) + 30 * DAY).toISOString().slice(0, 10);
  const { data: rows, error } = await db.from("member_status")
    .select("id, kind, name, country, expiry_date, do_not_email, prospect")
    .gte("expiry_date", from).lte("expiry_date", to).eq("do_not_email", false).eq("prospect", false).limit(5000);
  if (error) throw new Error(error.message);
  const members = (rows ?? []) as { id: string; kind: string; name: string; country: string | null; expiry_date: string }[];
  if (!members.length) return [];

  const ids = members.map((m) => m.id);
  const sent = new Map<string, { kind: string; at: string }[]>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error: e } = await db.from("email_log").select("member_id, kind, ref, sent_at")
      .in("member_id", ids.slice(i, i + 200)).in("kind", [...REMINDER_KINDS]);
    if (e) throw new Error(e.message);
    for (const l of data ?? []) {
      const key = `${l.member_id}|${l.ref}`;
      sent.set(key, [...(sent.get(key) ?? []), { kind: l.kind, at: l.sent_at }]);
    }
  }
  const contacts = await primaryContacts(ids);

  const due: DueReminder[] = [];
  for (const m of members) {
    const contact = contacts.get(m.id);
    if (!contact || contact.do_not_email) continue;
    const log = sent.get(`${m.id}|${m.expiry_date}`) ?? [];
    const has = (k: string) => log.some((l) => l.kind === k);
    const left = daysBetween(today, m.expiry_date); // días que faltan; negativo = ya venció
    let kind: ReminderKind | null = null;
    if (left > 15 && left <= 30) {
      if (!has("reminder_30") && !has("reminder_15")) kind = "reminder_30";
    } else if (left > 0 && left <= 15) {
      if (!has("reminder_15")) kind = "reminder_15";
    } else if (left === 0) {
      // El mero día del vencimiento (Pablo, 28/12/2026)
      if (!has("expiry_day")) kind = "expiry_day";
    } else if (left < 0) {
      const expired = log.filter((l) => l.kind.startsWith("expired_")).sort((a, b) => b.at.localeCompare(a.at));
      const n = expired.length;
      const lastAgo = n ? daysBetween(expired[0].at.slice(0, 10), today) : Infinity;
      if (n === 0 && -left <= FIRST_EXPIRED_WINDOW) kind = "expired_1";
      else if (n === 1 && lastAgo >= 30) kind = "expired_2";
      else if (n === 2 && lastAgo >= 30) kind = "expired_3";
    }
    if (kind) {
      due.push({ kind, memberId: m.id, memberName: m.name, memberKind: m.kind, country: m.country, expiry: m.expiry_date, contact });
    }
  }
  const order = Object.fromEntries(REMINDER_KINDS.map((k, i) => [k, i]));
  return due.sort((a, b) => order[a.kind] - order[b.kind] || a.expiry.localeCompare(b.expiry));
}

const renewLink = (memberId: string, language: string) =>
  `${siteUrl()}/${["en", "es", "ru", "zh"].includes(language) ? language : "en"}/membership/join?renew=${memberId}#apply`;

async function logo(): Promise<Attachment> {
  return { filename: "icf-logo.png", content: await storageFile(FILES.logo), contentType: "image/png", cid: "icf-logo" };
}

function wrap(body: string, values: Record<string, string>, signature: string) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;">
${toHtml(body, values).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" style="color:#00483A;font-weight:bold;">$1</a>')}
${signatureHtml(signature, "icf-logo")}</div>`;
}

function reminderValues(d: DueReminder) {
  return {
    contact_name: d.contact.full_name ?? d.memberName, member_name: d.memberName,
    membership: TYPE_LABEL[d.memberKind] ?? "membership", country: countryName(d.country, "en"),
    expiry_date: ddmmyyyy(d.expiry), renew_link: renewLink(d.memberId, d.contact.language),
  };
}

export async function sendReminder(d: DueReminder, opts: { to?: string; log?: boolean } = {}) {
  const [texts, conf] = await Promise.all([templates(), settings()]);
  const t = texts[d.kind as TemplateKey];
  if (!t) throw new Error(`Falta el texto ${d.kind}`);
  const values = reminderValues(d);
  const subject = fill(t.subject ?? "ICF Membership", values);
  const { deliveredTo } = await sendMail({
    to: opts.to ?? d.contact.email, subject, html: wrap(t.body, values, conf.signature ?? ""), attachments: [await logo()],
  });
  if (opts.log !== false) {
    await adminDb().from("email_log").insert({
      kind: d.kind, ref: d.expiry, member_id: d.memberId, person_id: d.contact.id, to_email: d.contact.email,
      delivered_to: deliveredTo, subject,
    });
  }
  return deliveredTo;
}

// ---------- Aniversarios ----------
/** Del 25 al 31 de enero, como el Apps Script (si falla un día, se reintenta al siguiente). */
export const inMilestoneWindow = (today = todayUtc()) => today.slice(5, 7) === "01" && Number(today.slice(8, 10)) >= 25;

export type DueMilestone = {
  memberId: string; memberName: string; country: string | null; years: number; foundingYear: number; contact: Contact;
};

/** Membresías vigentes que cumplen aniversario este año y todavía no reciben su certificado. */
export async function dueMilestones(year: number) {
  const all = await milestones(year);
  const active = all.filter((r) => r.active);
  const { data, error } = await adminDb().from("email_log").select("member_id").eq("kind", "milestone").eq("ref", String(year));
  if (error) throw new Error(error.message);
  const done = new Set((data ?? []).map((r) => r.member_id));
  const contacts = await primaryContacts(active.map((r) => r.id));
  const due: DueMilestone[] = active.filter((r) => !done.has(r.id)).flatMap((r) => {
    const contact = contacts.get(r.id);
    return contact && !contact.do_not_email
      ? [{ memberId: r.id, memberName: r.name, country: r.country, years: r.years, foundingYear: r.founding_year, contact }]
      : [];
  });
  return { all, due, done: done.size };
}

export async function sendMilestone(d: DueMilestone, year: number, opts: { to?: string; log?: boolean } = {}) {
  const [texts, conf] = await Promise.all([templates(), settings()]);
  const t = texts.milestone;
  const country = countryName(d.country, "en");
  const pdf = await milestonePdf({ memberName: d.memberName, country, years: d.years, foundingYear: d.foundingYear, year });
  const values = {
    contact_name: d.contact.full_name ?? d.memberName, member_name: d.memberName, years: String(d.years),
    founding_year: String(d.foundingYear), country, year: String(year),
    milestones_link: `${siteUrl()}/en/membership/anniversaries`,
  };
  const subject = fill(t.subject ?? "Happy anniversary!", values);
  const { deliveredTo } = await sendMail({
    to: opts.to ?? d.contact.email, subject, html: wrap(t.body, values, conf.signature ?? ""),
    attachments: [{ filename: `ICF Anniversary ${d.memberName}.pdf`, content: Buffer.from(pdf), contentType: "application/pdf" }, await logo()],
  });
  if (opts.log !== false) {
    const path = await saveDocument(`documents/${d.memberId}/milestone-${year}.pdf`, pdf);
    const db = adminDb();
    await db.from("documents").insert({ kind: "milestone", member_id: d.memberId, year, storage_path: path });
    await db.from("email_log").insert({
      kind: "milestone", ref: String(year), member_id: d.memberId, person_id: d.contact.id, to_email: d.contact.email,
      delivered_to: deliveredTo, subject,
    });
  }
  return deliveredTo;
}

/** Reporte a la Secretaría con todos los aniversarios del año (vigentes o no), una sola vez por año. */
async function sendMilestoneReport(year: number, all: Awaited<ReturnType<typeof milestones>>, sent: number) {
  const db = adminDb();
  const { count } = await db.from("email_log").select("id", { count: "exact", head: true })
    .eq("kind", "milestone_report").eq("ref", String(year));
  if (count) return false;
  const [texts, conf] = await Promise.all([templates(), settings()]);
  const to = emails(conf.notify_milestones);
  const t = texts.notice_milestones;
  if (!t || !to.length) return false;
  const list = [...new Set(all.map((r) => r.years))].map((y) =>
    `**${y} years**\n` + all.filter((r) => r.years === y)
      .map((r) => `${r.name} (${countryName(r.country, "en")}, founded ${r.founding_year})${r.active ? "" : " – not current"}`).join("\n"),
  ).join("\n\n");
  const values = { year: String(year), count: String(all.length), sent: String(sent), list };
  const subject = fill(t.subject ?? "Membership anniversaries", values);
  const { deliveredTo } = await sendMail({
    to: to.join(", "), subject, html: wrap(t.body, values, conf.signature ?? ""), attachments: [await logo()],
    fromName: "ICF Membership System",
  });
  await db.from("email_log").insert({ kind: "milestone_report", ref: String(year), to_email: to[0], delivered_to: deliveredTo, subject });
  return true;
}

// ---------- La corrida diaria ----------
export type RunSummary = {
  reminders: "off" | { sent: Partial<Record<ReminderKind, number>>; failed: number; pending: number };
  milestones: "off" | "outside-window" | { sent: number; failed: number; pending: number; report: boolean };
  errors: string[];
};

export async function runDaily(trigger: "cron" | "manual", by: string, today = todayUtc()): Promise<RunSummary> {
  const conf = await settings() as Record<string, string>;
  const summary: RunSummary = { reminders: "off", milestones: "off", errors: [] };
  let budget = MAX_PER_RUN;

  if (conf.automation_reminders === "on") {
    const due = await dueReminders(today);
    const sent: Partial<Record<ReminderKind, number>> = {};
    let failed = 0;
    for (const d of due.slice(0, budget)) {
      try {
        await sendReminder(d);
        sent[d.kind] = (sent[d.kind] ?? 0) + 1;
      } catch (e) {
        failed++;
        summary.errors.push(`${d.kind} ${d.memberName}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    budget -= Math.min(due.length, budget);
    summary.reminders = { sent, failed, pending: Math.max(0, due.length - MAX_PER_RUN) };
  }

  if (conf.automation_milestones === "on") {
    if (!inMilestoneWindow(today)) summary.milestones = "outside-window";
    else {
      const year = Number(today.slice(0, 4));
      const { all, due, done } = await dueMilestones(year);
      let sent = 0, failed = 0;
      for (const d of due.slice(0, budget)) {
        try {
          await sendMilestone(d, year);
          sent++;
        } catch (e) {
          failed++;
          summary.errors.push(`milestone ${d.memberName}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      const pending = due.length - sent - failed;
      let report = false;
      if (pending === 0 && failed === 0) {
        try {
          report = await sendMilestoneReport(year, all, done + sent);
        } catch (e) {
          summary.errors.push(`milestone report: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      summary.milestones = { sent, failed, pending, report };
    }
  }

  await adminDb().from("automation_runs").insert({ trigger, by_label: by, summary });
  return summary;
}

export async function lastRuns(limit = 10) {
  const { data, error } = await adminDb().from("automation_runs").select("ran_at, trigger, by_label, summary")
    .order("ran_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as { ran_at: string; trigger: string; by_label: string | null; summary: RunSummary }[];
}
