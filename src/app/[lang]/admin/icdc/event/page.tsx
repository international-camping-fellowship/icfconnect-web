import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { locales, type Locale } from "@/i18n/config";
import { countryName, countryOptions } from "@/lib/countries";
import { canManageIcdcEvent } from "@/lib/members/viewer";
import {
  commLanguages, getEvent, languageLabel, levels, managersOf, membershipsOf, registrationsOf, topLevels,
  EVENT_STATUSES, type IcdcEvent, type Registration,
} from "@/lib/icdc/data";
import { adminDb } from "@/lib/supabase/admin";
import { getDictionary, getLocale, type Dictionary } from "../../../dictionaries";
import { btn, btnLight, field, icdcOnly, label } from "../guard";
import { addParticipant, issueCertificates, resendCertificate, saveEvent, setRegistrationLevel, setRegistrationStatus } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).icdc.panel.title, robots: { index: false, follow: false } };
}

type Params = { id?: string; saved?: string; error?: string; issued?: string; skipped?: string; added?: string };

// Un taller: sus datos (icdc@ u organizador) y sus participantes (confirmar, completar, certificados).
export default async function IcdcEventPage({ searchParams }: PageProps<"/[lang]/admin/icdc/event">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.icdc.panel;
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/admin/icdc`, label: t.title }]} title={t.title} summary={t.lead} />
      <Suspense fallback={<div className="mx-auto w-full max-w-6xl px-6 py-14 text-ink/60" aria-busy="true">{dict.account.loading}</div>}>
        <Content locale={locale} dict={dict} searchParams={searchParams as Promise<Params>} />
      </Suspense>
    </>
  );
}

const fmt = (d: string, locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d));

async function Content({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Promise<Params> }) {
  const params = await searchParams;
  const id = params.id ?? "";
  const access = await icdcOnly(locale, dict, { staffOnly: !id });
  if ("blocked" in access) return access.blocked;
  const t = dict.icdc.event;
  const event = id ? await getEvent(id) : null;
  if (id && (!event || !canManageIcdcEvent(access.viewer, id))) {
    return <p className="mx-auto max-w-3xl px-6 py-14 text-center">{dict.icdc.panel.noPermission}</p>;
  }
  const managers = event ? await managersOf(event.id) : [];
  const note = (msg: string) => <p role="status" className="mb-6 rounded-xl bg-mint-200 px-4 py-3 text-sm text-forest-900">{msg}</p>;
  const warn = (msg: string) => <p role="alert" className="mb-6 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{msg}</p>;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <Link href={`/${locale}/admin/icdc`} className="text-sm text-forest-600 underline underline-offset-4">← {t.back}</Link>
      <h2 className="mt-4 font-serif text-3xl text-forest-800">{event?.title ?? t.newTitle}</h2>
      <div className="mt-6">
        {params.saved && note(t.saved)}
        {params.added && note(t.added)}
        {params.issued && note(t.issued.replace("{n}", params.issued) + (params.skipped && params.skipped !== "0" ? " " + t.skipped.replace("{n}", params.skipped) : ""))}
        {params.error === "invalid" && warn(t.invalid)}
        {params.error === "email" && warn(t.errorEmail)}
        {params.error === "duplicate" && warn(t.errorDuplicate)}
      </div>
      {event && <Participants event={event} locale={locale} dict={dict} />}
      <EventForm event={event} managers={managers.map((m) => m.email)} staff={access.staff} locale={locale} dict={dict} />
    </div>
  );
}

function EventForm({ event: e, managers, staff, locale, dict }: { event: IcdcEvent | null; managers: string[]; staff: boolean; locale: Locale; dict: Dictionary }) {
  const t = dict.icdc.event;
  const p = dict.icdc.panel;
  const other = (e?.languages ?? []).filter((l) => !(locales as readonly string[]).includes(l)).join(", ");
  const input = (name: keyof IcdcEvent, lab: string, o: { type?: string; hint?: string; span?: boolean; required?: boolean } = {}) => (
    <label className={`block ${o.span ? "md:col-span-2" : ""}`}><span className={label}>{lab}</span>
      <input name={name} type={o.type ?? "text"} required={o.required} defaultValue={(e?.[name] as string | number | null) ?? ""} className={field} />
      {o.hint && <span className="mt-1 block text-xs text-ink/60">{o.hint}</span>}</label>
  );
  const area = (name: keyof IcdcEvent, lab: string) => (
    <label className="block md:col-span-2"><span className={label}>{lab}</span>
      <textarea name={name} rows={4} defaultValue={(e?.[name] as string | null) ?? ""} className={field} /></label>
  );
  return (
    <form action={saveEvent} className="mt-12 rounded-2xl border border-forest-800/10 bg-white p-6">
      <h3 className="font-serif text-2xl text-forest-800">{t.details}</h3>
      <input type="hidden" name="id" value={e?.id ?? ""} />
      <input type="hidden" name="lang" value={locale} />
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {input("title", t.title, { hint: t.titleHint, span: true, required: true })}
        <label className="block"><span className={label}>{t.kind}</span>
          <select name="kind" defaultValue={e?.kind ?? "icdc"} className={field}>
            <option value="icdc">{p.kinds.icdc}</option><option value="ttt">{p.kinds.ttt}</option>
          </select></label>
        <label className="block"><span className={label}>{t.status}</span>
          <select name="status" defaultValue={e?.status ?? "draft"} className={field}>
            {EVENT_STATUSES.map((s) => <option key={s} value={s}>{p.status[s]}</option>)}
          </select><span className="mt-1 block text-xs text-ink/60">{t.statusHint}</span></label>
        {input("start_date", t.start, { type: "date" })}
        {input("end_date", t.end, { type: "date" })}
        {input("venue", t.venue)}
        {input("city", t.city)}
        <label className="block"><span className={label}>{t.country}</span>
          <select name="country" defaultValue={e?.country ?? ""} className={field}>
            <option value="">—</option>
            {countryOptions(locale).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select></label>
        {input("registration_deadline", t.deadline, { type: "date" })}
        <fieldset className="md:col-span-2">
          <legend className={label}>{t.languages}</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {locales.map((l) => (
              <label key={l} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="languages" value={l} defaultChecked={(e?.languages ?? ["en"]).includes(l)} className="h-4 w-4 accent-forest-600" />
                {languageLabel(l, locale)}
              </label>
            ))}
          </div>
          <label className="mt-3 block"><span className="text-xs text-ink/70">{t.otherLanguages}</span>
            <input name="other_languages" defaultValue={other} className={field} /></label>
          <span className="mt-1 block text-xs text-ink/60">{t.languagesHint}</span>
        </fieldset>
        {area("description", t.description)}
        {input("price_text", t.price)}
        {input("capacity", t.capacity, { type: "number" })}
        {input("organizer_name", t.organizer)}
        {input("lead_trainer_name", t.leadTrainer)}
        {area("organizer_payment_info", t.paymentInfo)}
        <label className="block md:col-span-2"><span className={label}>{t.leadSignature}</span>
          <input name="lead_trainer_signature" type="file" accept="image/png,image/jpeg"
            className="mt-1 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-leaf-200 file:px-4 file:py-2 file:font-semibold file:text-forest-900" />
          {e?.lead_trainer_signature_path && <span className="mt-1 block text-xs text-ink/60">{t.leadSignatureHas}</span>}</label>
        {staff && (
          <label className="block md:col-span-2"><span className={label}>{t.managers}</span>
            <input name="managers" defaultValue={managers.join(", ")} className={field} />
            <span className="mt-1 block text-xs text-ink/60">{t.managersHint}</span></label>
        )}
      </div>
      <button className={`${btn} mt-6`}>{t.save}</button>
    </form>
  );
}

async function Participants({ event: e, locale, dict }: { event: IcdcEvent; locale: Locale; dict: Dictionary }) {
  const t = dict.icdc.event;
  const regs = await registrationsOf(e.id);
  const ids = regs.map((r) => r.person_id);
  const [ms, lv, levelList, alumni] = await Promise.all([membershipsOf(ids), topLevels(ids), levels(), alumniOf(ids)]);
  const ttt = e.kind === "ttt";
  const order = ["pending", "confirmed", "waitlist", "completed", "not_completed", "declined", "cancelled"];
  regs.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.created_at.localeCompare(b.created_at));
  const pendingCerts = regs.filter((r) => r.status === "completed" && !r.certificate_no).length;

  return (
    <section id="participants" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="font-serif text-2xl text-forest-800">{t.participants} ({regs.length})</h3>
        <div className="flex flex-wrap gap-3">
          <a href={`/${locale}/admin/icdc/export?event=${e.id}`} className={btnLight}>{t.export}</a>
          <Link href={`/${locale}/programs/icdc-registration`} className={btnLight}>{t.publicPage}</Link>
        </div>
      </div>
      <p className="mt-1 text-sm text-ink/60">{t.languagesSent}: {commLanguages(e.languages).map((l) => languageLabel(l, locale)).join(", ")}</p>
      {regs.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-sand-100 p-6 text-ink/70">{t.noParticipants}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {regs.map((r) => (
            <ParticipantRow key={r.id} r={r} ttt={ttt} locale={locale} dict={dict}
              membership={ms.get(r.person_id) ?? []} level={lv.get(r.person_id)?.name ?? null} levels={levelList} alumnus={alumni.has(r.person_id)} />
          ))}
        </ul>
      )}

      {pendingCerts > 0 && (
        <form action={issueCertificates} className="mt-6 rounded-2xl bg-leaf-200/50 p-5">
          <input type="hidden" name="event" value={e.id} /><input type="hidden" name="lang" value={locale} />
          <p className="text-sm text-forest-900">{t.issueHint}</p>
          <button className={`${btn} mt-3`}>{t.issue} ({pendingCerts})</button>
        </form>
      )}

      <details className="mt-6 rounded-2xl border border-forest-800/10 bg-white p-5">
        <summary className="cursor-pointer font-semibold text-forest-800">{t.add}</summary>
        <p className="mt-2 text-sm text-ink/70">{t.addHint}</p>
        <form action={addParticipant} className="mt-4 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="event" value={e.id} /><input type="hidden" name="lang" value={locale} />
          <label className="block"><span className={label}>{dict.account.email}</span><input name="email" type="email" required className={field} /></label>
          <label className="block"><span className={label}>{dict.account.fullName}</span><input name="full_name" required className={field} /></label>
          <label className="block"><span className={label}>{t.country}</span>
            <select name="country" className={field}><option value="">—</option>
              {countryOptions(locale).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
          <label className="block"><span className={label}>{t.colOrg}</span><input name="organization" className={field} /></label>
          <label className="block"><span className={label}>{t.addAs}</span>
            <select name="status" className={field}><option value="confirmed">{t.add_confirmed}</option><option value="completed">{t.add_completed}</option></select></label>
          <div className="flex items-end"><button className={btn}>{t.addButton}</button></div>
        </form>
      </details>
    </section>
  );
}

async function alumniOf(ids: string[]) {
  if (!ids.length) return new Set<string>();
  const { data } = await adminDb().from("icdc_registrations").select("person_id, icdc_events!inner(kind)")
    .in("person_id", ids).eq("status", "completed").eq("icdc_events.kind", "icdc");
  return new Set((data ?? []).map((r) => r.person_id));
}

function ParticipantRow({ r, ttt, locale, dict, membership, level, levels: levelList, alumnus }: {
  r: Registration; ttt: boolean; locale: Locale; dict: Dictionary; membership: string[]; level: string | null;
  levels: { id: string; name: string }[]; alumnus: boolean;
}) {
  const t = dict.icdc.event;
  const s = dict.icdc.panel.reg;
  const p = r.people;
  const act = (status: string, text: string, style = btnLight) => (
    <form action={setRegistrationStatus}>
      <input type="hidden" name="reg" value={r.id} /><input type="hidden" name="status" value={status} />
      <button className={style.replace("px-5 py-2.5", "px-4 py-1.5")}>{text}</button>
    </form>
  );
  const badge = r.status === "completed" ? "bg-leaf-400 text-forest-900" : r.status === "pending" ? "bg-sun-300 text-forest-900"
    : r.status === "confirmed" ? "bg-mint-200 text-forest-900" : "bg-sand-100 text-ink/70";
  return (
    <li className="rounded-2xl border border-forest-800/10 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-forest-800">{p.full_name ?? p.email} <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${badge}`}>{s[r.status]}</span></p>
          <p className="text-sm text-ink/70">{p.email}{p.phone ? ` · ${p.phone}` : ""}{p.country ? ` · ${countryName(p.country, locale)}` : ""}</p>
          <p className="text-sm text-ink/70">{[r.organization, r.position].filter(Boolean).join(" – ")}{r.experience_years != null ? ` · ${t.experience.replace("{n}", String(r.experience_years))}` : ""}</p>
          <p className="mt-1 text-xs text-ink/60">
            {t.colMember}: {membership.length ? membership.join(", ") : "—"}
            {ttt && <> · {alumnus ? t.alumnus : <strong className="text-red-800">{t.notAlumnus}</strong>}</>}
            {level && <> · {t.currentLevel}: {level}</>}
            {" · "}{t.registered.replace("{date}", fmt(r.created_at, locale))}{r.source !== "web" ? ` (${t.manual})` : ""}
          </p>
          {r.references_list.length > 0 && (
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-forest-600">{t.references} ({r.references_list.length})</summary>
              <ul className="mt-1 space-y-1 text-ink/80">
                {r.references_list.map((ref, i) => <li key={i}>{ref.name} – {ref.relationship} · {ref.email} {ref.phone}</li>)}
              </ul>
            </details>
          )}
          {r.note && <p className="mt-1 text-xs text-ink/60">{r.note}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(r.status === "pending" || r.status === "waitlist") && act("confirmed", t.confirm, btn)}
          {r.status === "pending" && act("waitlist", t.waitlist)}
          {r.status === "confirmed" && act("completed", t.completed, btn)}
          {r.status === "confirmed" && act("not_completed", t.notCompleted)}
          {(r.status === "completed" || r.status === "not_completed") && !r.certificate_no && act("confirmed", t.backToConfirmed)}
          {(r.status === "declined" || r.status === "cancelled") && act("pending", t.reopen)}
          {(r.status === "pending" || r.status === "waitlist" || r.status === "confirmed") && (
            <details className="relative">
              <summary className="cursor-pointer list-none rounded-full border border-forest-800/20 px-4 py-1.5 text-sm text-forest-800">{t.more}</summary>
              <div className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-forest-800/15 bg-white p-4 shadow-lg">
                <form action={setRegistrationStatus} className="space-y-2">
                  <input type="hidden" name="reg" value={r.id} /><input type="hidden" name="status" value="declined" />
                  <label className="block text-xs text-ink/70">{t.reason}<textarea name="reason" rows={2} className={field} /></label>
                  <button className="rounded-full bg-red-800 px-4 py-1.5 text-sm font-semibold text-white">{t.decline}</button>
                </form>
                <form action={setRegistrationStatus} className="mt-3">
                  <input type="hidden" name="reg" value={r.id} /><input type="hidden" name="status" value="cancelled" />
                  <button className="text-sm text-forest-600 underline underline-offset-4">{t.cancel}</button>
                </form>
              </div>
            </details>
          )}
        </div>
      </div>
      {r.status === "completed" && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-forest-800/10 pt-4 text-sm">
          {ttt && !r.certificate_no && (
            <form action={setRegistrationLevel} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="reg" value={r.id} />
              <select name="level" defaultValue={r.level_id ?? ""} className="rounded-xl border border-forest-800/20 px-3 py-1.5">
                <option value="">{t.noLevel}</option>
                {levelList.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              <button className="rounded-full border border-forest-800/20 px-4 py-1.5 text-forest-800">{t.setLevel}</button>
            </form>
          )}
          {r.certificate_no ? (
            <>
              <span className="font-semibold text-forest-800">{t.certificate}: {r.certificate_no}</span>
              <a href={`/${locale}/admin/icdc/certificate?reg=${r.id}`} className="text-forest-600 underline underline-offset-4">{t.download}</a>
              <form action={resendCertificate}><input type="hidden" name="reg" value={r.id} />
                <button className="text-forest-600 underline underline-offset-4">{t.resend}</button></form>
            </>
          ) : (
            <span className="text-ink/60">{t.noCertificateYet}</span>
          )}
        </div>
      )}
    </li>
  );
}
