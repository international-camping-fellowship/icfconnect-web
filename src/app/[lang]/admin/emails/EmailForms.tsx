"use client";

import { useFormAction } from "@/components/members/useFormAction";
import { SaveStatus, fieldClass, labelClass } from "@/components/members/MemberFields";
import type { Dictionary } from "../../dictionaries";
import { adminSaveSetting, adminSaveTemplate, type AdminState } from "../actions";

const button = "rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60";

export function TemplateForm({ k, subject, body, fields, dict }: {
  k: string; subject: string | null; body: string; fields: string[]; dict: Dictionary;
}) {
  const t = dict.admin.texts;
  const [state, action, pending] = useFormAction<AdminState>(adminSaveTemplate, {});
  return (
    <form onSubmit={action} className="mt-4 space-y-4">
      <input type="hidden" name="key" value={k} />
      {subject !== null && (
        <label className="block"><span className={labelClass}>{t.subject}</span>
          <input name="subject" defaultValue={subject} maxLength={200} className={fieldClass} /></label>
      )}
      <label className="block"><span className={labelClass}>{t.body}</span>
        <textarea name="body" defaultValue={body} required rows={Math.min(22, body.split("\n").length + 3)} className={`${fieldClass} font-mono text-sm`} /></label>
      <p className="text-xs text-ink/70">
        {t.fields}{" "}
        {fields.map((f) => <code key={f} className="mr-1 rounded bg-sand-50 px-1.5 py-0.5">{`{{${f}}}`}</code>)}
      </p>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={button}>{dict.account.save}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}

export function SettingForm({ k, value, dict }: { k: string; value: string; dict: Dictionary }) {
  const t = dict.admin.texts;
  const [state, action, pending] = useFormAction<AdminState>(adminSaveSetting, {});
  const multiline = !k.startsWith("notify_");
  return (
    <form onSubmit={action} className="space-y-3">
      <input type="hidden" name="key" value={k} />
      <label className="block">
        <span className={labelClass}>{t.settings[k as keyof typeof t.settings]}</span>
        <span className="mb-2 block text-xs text-ink/60">{t.settingHints[k as keyof typeof t.settingHints]}</span>
        {multiline
          ? <textarea name="value" defaultValue={value} rows={Math.max(3, value.split("\n").length + 1)} className={fieldClass} />
          : <input name="value" defaultValue={value} className={fieldClass} />}
      </label>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={button}>{dict.account.save}</button>
        <SaveStatus {...state} pending={pending} dict={dict} />
      </div>
    </form>
  );
}
