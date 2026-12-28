import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import type { Locale } from "@/i18n/config";
import { isProduction } from "@/lib/mail";
import { canEditMembers } from "@/lib/members/viewer";
import { settings } from "@/lib/members/mail-texts";
import { dueMilestones, dueReminders, inMilestoneWindow, lastRuns, MAX_PER_RUN, todayUtc } from "@/lib/members/automation";
import { getDictionary, getLocale, type Dictionary } from "../../dictionaries";
import { staffOnly } from "../guard";
import { RunButtons, Toggle } from "./AutomationForms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).admin.automation.title, robots: { index: false, follow: false } };
}

// Tareas automáticas (fase 4): recordatorios de renovación y aniversarios. Qué toca hoy, interruptores y bitácora.
export default async function AutomationPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.admin.automation;
  return (
    <>
      <PageHero
        crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin`, label: dict.admin.title }, { href: `/${locale}/admin/automation`, label: t.title }]}
        title={t.title}
        summary={t.lead}
      />
      <Suspense fallback={<div className="mx-auto w-full max-w-5xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}

const card = "rounded-2xl border border-forest-800/10 bg-white p-6";

async function Content({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const access = await staffOnly(locale, dict);
  if ("blocked" in access) return access.blocked;
  const t = dict.admin.automation;
  const today = todayUtc();
  const year = Number(today.slice(0, 4));
  const [conf, due, ms, runs] = await Promise.all([
    settings() as Promise<Record<string, string>>, dueReminders(today), dueMilestones(year), lastRuns(),
  ]);
  const canEdit = canEditMembers(access.viewer);
  const date = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { dateStyle: "medium", timeZone: "UTC" });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-6 py-12">
      <div className="rounded-2xl bg-mint-200/50 p-6 text-sm text-forest-900">
        <p className="font-semibold">{t.howTitle}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">{t.how.map((h) => <li key={h}>{h}</li>)}</ul>
        {!isProduction && <p className="mt-3 font-semibold">{t.staging}</p>}
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        {(["automation_reminders", "automation_milestones"] as const).map((key) => (
          <div key={key} className={card}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl text-forest-800">{t[key]}</h2>
                <p className="mt-1 text-sm text-ink/70">{t[`${key}_hint`]}</p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${conf[key] === "on" ? "bg-leaf-200 text-forest-900" : "bg-sand-100 text-ink/70"}`}>
                {conf[key] === "on" ? t.on : t.off}
              </span>
            </div>
            {canEdit && <Toggle k={key} on={conf[key] === "on"} dict={dict} />}
          </div>
        ))}
      </section>

      <section className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.today.replace("{date}", day(today))}</h2>
        <p className="mt-1 text-sm text-ink/70">{t.todayHint.replace("{max}", String(MAX_PER_RUN))}</p>
        {due.length === 0 ? <p className="mt-4 text-ink/60">{t.noneDue}</p> : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-forest-800"><tr><th className="py-1">{t.email}</th><th>{dict.admin.name}</th><th>{t.expires}</th><th>{t.to}</th></tr></thead>
            <tbody>
              {due.map((d) => (
                <tr key={d.memberId} className="border-t border-forest-800/10">
                  <td className="py-2">{dict.admin.texts.names[d.kind]}</td>
                  <td><Link href={`/${locale}/admin/member?id=${d.memberId}`} className="text-forest-700 underline underline-offset-2">{d.memberName}</Link></td>
                  <td>{day(d.expiry)}</td>
                  <td className="text-ink/70">{d.contact.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-6 border-t border-forest-800/10 pt-4 text-sm">
          <p className="font-semibold text-forest-800">{t.milestonesYear.replace("{year}", String(year))}</p>
          <p className="mt-1 text-ink/70">
            {t.milestonesState.replace("{all}", String(ms.all.length)).replace("{active}", String(ms.all.filter((r) => r.active).length))
              .replace("{done}", String(ms.done)).replace("{due}", String(ms.due.length))}
            {" "}{inMilestoneWindow(today) ? t.inWindow : t.outWindow}
          </p>
          <p className="mt-2"><Link href={`/${locale}/membership/anniversaries`} className="text-forest-700 underline underline-offset-2">{t.publicPage}</Link></p>
        </div>
        {canEdit && <RunButtons dict={dict} />}
      </section>

      <section className={card}>
        <h2 className="font-serif text-2xl text-forest-800">{t.runs}</h2>
        {runs.length === 0 ? <p className="mt-3 text-ink/60">{t.noRuns}</p> : (
          <ul className="mt-3 space-y-2 text-sm">
            {runs.map((r) => {
              const rem = r.summary.reminders;
              const mil = r.summary.milestones;
              return (
                <li key={r.ran_at} className="border-t border-forest-800/10 pt-2">
                  <span className="font-semibold text-forest-800">{date(r.ran_at)}</span>
                  <span className="text-ink/60"> · {t.trigger[r.trigger as "cron" | "manual"] ?? r.trigger}{r.by_label && r.trigger === "manual" ? ` (${r.by_label})` : ""}</span>
                  <div className="text-ink/80">
                    {t.automation_reminders}: {rem === "off" ? t.off : `${Object.values(rem.sent).reduce((a, b) => a + (b ?? 0), 0)} ${t.sent}${rem.failed ? ` · ${rem.failed} ${t.failed}` : ""}${rem.pending ? ` · ${rem.pending} ${t.pending}` : ""}`}
                    {" · "}
                    {t.automation_milestones}: {mil === "off" ? t.off : mil === "outside-window" ? t.outWindowShort : `${mil.sent} ${t.sent}${mil.failed ? ` · ${mil.failed} ${t.failed}` : ""}${mil.report ? ` · ${t.reportSent}` : ""}`}
                  </div>
                  {r.summary.errors.length > 0 && <p className="text-xs text-red-700">{r.summary.errors.slice(0, 3).join(" · ")}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
