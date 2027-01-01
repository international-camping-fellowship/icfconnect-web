"use client";

import { useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { fieldClass, labelClass } from "@/components/members/MemberFields";
import Link from "next/link";
import { startLibraryUpload, submitLibraryItem, type GuestInfo, type LibraryError } from "./actions";

const ACCEPT = ".pdf,.docx,.pptx,.xlsx,.mp4,.mov,.webm,application/pdf,video/mp4,video/quicktime,video/webm";
const MAX = 50 * 1024 * 1024;
// Algunos navegadores no dan el tipo de .mov o de los archivos de Office: se deduce de la extensión.
const BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
};
const typeOf = (f: File) => BY_EXT[f.name.split(".").pop()?.toLowerCase() ?? ""] ?? f.type;

/** Sube el archivo directo a Supabase con la dirección firmada, mostrando el avance. */
function put(url: string, file: File, type: string, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(String(xhr.status))));
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(file);
  });
}

export default function LibraryShareForm({
  dict, locale, orgs, defaultAuthor, signIn,
}: { dict: Dictionary; locale: string; orgs: { id: string; name: string }[]; defaultAuthor: string; signIn?: string }) {
  // signIn: solo para quien no entró; entonces pide nombre y correo.
  const t = dict.library;
  const [mode, setMode] = useState<"file" | "link">("file");
  const [state, setState] = useState<{ step: "idle" | "uploading" | "sending" | "done"; progress?: number; error?: LibraryError }>({ step: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fail = (error: LibraryError) => setState({ step: "idle", error });
    if (form.get("consent") !== "on") return fail("consent");
    const guest: GuestInfo | undefined = signIn
      ? { name: String(form.get("guestName") ?? ""), email: String(form.get("guestEmail") ?? ""), website: String(form.get("website") ?? "") }
      : undefined;
    let path: string | null = null;
    if (mode === "file") {
      const file = form.get("file");
      if (!(file instanceof File) || file.size === 0) return fail("invalid");
      const type = typeOf(file);
      if (!BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""]) return fail("type");
      if (file.size > MAX) return fail("size");
      setState({ step: "uploading", progress: 0 });
      const start = await startLibraryUpload({ name: file.name, size: file.size, type }, guest);
      if (!start.ok) return fail(start.error);
      try {
        await put(start.signedUrl, file, type, (p) => setState({ step: "uploading", progress: p }));
      } catch {
        return fail("error");
      }
      path = start.path;
    }
    setState({ step: "sending" });
    const res = await submitLibraryItem({
      title: String(form.get("title") ?? ""), description: String(form.get("description") ?? ""),
      language: String(form.get("language") ?? locale), topics: form.getAll("topics").map(String),
      access: String(form.get("access") ?? "members"), author: String(form.get("author") ?? ""),
      memberId: String(form.get("memberId") ?? ""), path, url: mode === "link" ? String(form.get("url") ?? "") : null,
      consent: true, locale, guest,
    });
    if (!res.ok) return fail(res.error);
    setState({ step: "done" });
  }

  if (state.step === "done") {
    return (
      <div className="rounded-[2rem] bg-white/95 p-8 text-center ring-1 ring-forest-800/10">
        <p className="font-serif text-2xl text-forest-800">✓</p>
        <p className="mx-auto mt-2 max-w-lg text-ink/80">{t.done}</p>
        <button type="button" onClick={() => setState({ step: "idle" })} className="mt-6 rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">{t.another}</button>
      </div>
    );
  }

  const busy = state.step === "uploading" || state.step === "sending";
  return (
    <form onSubmit={submit} className="space-y-6 rounded-[2rem] bg-white/95 p-6 ring-1 ring-forest-800/10 md:p-8">
      <div className="rounded-xl bg-mint-200/60 p-5 text-sm text-forest-900">
        <p className="font-semibold">{t.howTitle}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>{t.how1}</li><li>{t.how2}</li><li>{t.how3}</li>
        </ol>
      </div>

      {signIn && (
        <div className="space-y-4 rounded-xl border border-forest-800/10 p-5">
          <p className="text-sm text-ink/80">
            {t.guestNote}{" "}
            <Link href={signIn} className="font-semibold text-forest-600 underline underline-offset-4">{t.guestSignIn}</Link>
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            <label className="block"><span className={labelClass}>{t.guestName}</span>
              <input name="guestName" required minLength={2} maxLength={120} autoComplete="name" className={fieldClass} /></label>
            <label className="block"><span className={labelClass}>{t.guestEmail}</span>
              <input name="guestEmail" type="email" required maxLength={200} autoComplete="email" className={fieldClass} /></label>
          </div>
          {/* Trampa para robots: las personas no ven este campo. */}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="radiogroup">
        {(["file", "link"] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${mode === m ? "bg-forest-800 text-white" : "bg-sand-100 text-forest-800 hover:bg-forest-800/10"}`}>
            {m === "file" ? t.kindFile : t.kindLink}
          </button>
        ))}
      </div>

      {mode === "file" ? (
        <label className="block"><span className={labelClass}>{t.file}</span>
          <input name="file" type="file" accept={ACCEPT} required className={`${fieldClass} file:mr-4 file:rounded-full file:border-0 file:bg-forest-800 file:px-4 file:py-2 file:text-white`} />
          <span className="mt-1 block text-xs text-ink/60">{t.fileHint}</span>
        </label>
      ) : (
        <label className="block"><span className={labelClass}>{t.url}</span>
          <input name="url" type="url" required placeholder="https://" className={fieldClass} />
          <span className="mt-1 block text-xs text-ink/60">{t.urlHint}</span>
          <span className="mt-2 block rounded-xl bg-sun-300/40 px-3 py-2 text-xs text-forest-900">{t.urlPrivacy}</span>
        </label>
      )}

      <label className="block"><span className={labelClass}>{t.title}</span>
        <input name="title" required maxLength={160} className={fieldClass} /></label>
      <label className="block"><span className={labelClass}>{t.description}</span>
        <textarea name="description" rows={4} maxLength={1500} className={fieldClass} />
        <span className="mt-1 block text-xs text-ink/60">{t.descriptionHint}</span></label>

      <fieldset>
        <legend className={labelClass}>{t.topicsLabel}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.entries(t.topics).map(([value, name]) => (
            <label key={value} className="cursor-pointer">
              <input type="checkbox" name="topics" value={value} className="peer sr-only" />
              <span className="inline-block rounded-full border border-forest-800/20 px-3 py-1.5 text-sm text-forest-800 peer-checked:border-forest-800 peer-checked:bg-forest-800 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-leaf-400">{name}</span>
            </label>
          ))}
        </div>
        <span className="mt-1 block text-xs text-ink/60">{t.topicsHint}</span>
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block"><span className={labelClass}>{t.materialLanguage}</span>
          <select name="language" defaultValue={locale} className={fieldClass}>
            {Object.entries(t.languages).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select></label>
        <label className="block"><span className={labelClass}>{t.audience}</span>
          <select name="access" defaultValue="members" className={fieldClass}>
            {(["public", "affiliates", "members"] as const).map((v) => <option key={v} value={v}>{t.access[v]}</option>)}
          </select>
          <span className="mt-1 block text-xs text-ink/60">{t.audienceHint}</span></label>
        <label className="block"><span className={labelClass}>{t.author}</span>
          <input name="author" defaultValue={defaultAuthor} maxLength={120} className={fieldClass} /></label>
        {orgs.length > 0 && (
          <label className="block"><span className={labelClass}>{t.profile}</span>
            <select name="memberId" defaultValue={orgs[0].id} className={fieldClass}>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              <option value="">{t.noProfile}</option>
            </select></label>
        )}
      </div>

      <label className="flex items-start gap-3 text-sm text-ink/80">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-forest-800" />
        <span>{t.consent}</span>
      </label>

      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{t.errors[state.error]}</p>}

      <button type="submit" disabled={busy} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60">
        {state.step === "uploading" ? t.uploading.replace("{p}", String(state.progress ?? 0)) : state.step === "sending" ? t.sending : t.send}
      </button>
      {state.step === "uploading" && (
        <div className="h-2 overflow-hidden rounded-full bg-sand-100" aria-hidden>
          <div className="h-full bg-leaf-400 transition-all" style={{ width: `${state.progress ?? 0}%` }} />
        </div>
      )}
    </form>
  );
}
