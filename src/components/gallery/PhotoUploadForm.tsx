"use client";

import { useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { galleryTags } from "@/sanity/schemaTypes/options";
import { fieldClass, labelClass } from "@/components/members/MemberFields";
import { uploadPhotoAction, type PhotoResult } from "./actions";

const MAX_FILES = 10;
const MAX_SIDE = 2400;

/** Achica la foto en el navegador (lado mayor de 2400 px, JPEG): así sube rápido aunque venga de un celular. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

type Item = { file: File; url: string; state: "ready" | "sending" | "done" | "error"; error?: string };

export default function PhotoUploadForm({ dict, locale, countries, defaultCountry, defaultOrg, orgs }: {
  dict: Dictionary; locale: string; countries: { code: string; name: string }[]; defaultCountry: string; defaultOrg: string;
  /** Campamentos, asociaciones o empresas de la persona: la foto puede salir también en su ficha. */
  orgs: { id: string; name: string; country: string }[];
}) {
  const t = dict.share;
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const pick = (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/")).slice(0, MAX_FILES);
    items.forEach((i) => URL.revokeObjectURL(i.url));
    setItems(files.map((file) => ({ file, url: URL.createObjectURL(file), state: "ready" })));
    setMessage(files.length < (list?.length ?? 0) ? t.tooMany.replace("{n}", String(MAX_FILES)) : null);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!items.length) return setMessage(t.choose);
    const shared = new FormData(e.currentTarget);
    shared.delete("files");
    setBusy(true);
    setMessage(null);
    let ok = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].state === "done") { ok++; continue; }
      setItems((all) => all.map((it, j) => (j === i ? { ...it, state: "sending" } : it)));
      let result: PhotoResult;
      try {
        const fd = new FormData();
        for (const [k, v] of shared.entries()) fd.append(k, v);
        fd.append("photo", await shrink(items[i].file));
        result = await uploadPhotoAction(fd);
      } catch {
        result = { ok: false, error: "error" };
      }
      if (result.ok) ok++;
      setItems((all) => all.map((it, j) => (j === i ? { ...it, state: result.ok ? "done" : "error", error: result.ok ? undefined : t.errors[result.error] } : it)));
      if (!result.ok && ["denied", "disabled", "consent", "limit"].includes(result.error)) {
        setMessage(t.errors[result.error]);
        break;
      }
    }
    setBusy(false);
    if (ok === items.length) setMessage(t.done.replace("{n}", String(ok)));
  };

  const allDone = items.length > 0 && items.every((i) => i.state === "done");
  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-forest-800/10 bg-white p-6 md:p-8">
      <div className="rounded-xl bg-mint-200/60 p-5 text-sm text-forest-900">
        <p className="font-semibold">{t.howTitle}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>{t.how1}</li>
          <li>{t.how2}</li>
          <li>{t.how3}</li>
        </ol>
      </div>
      <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-forest-800/25 bg-sand-50 p-8 text-center hover:border-forest-600">
        <span className="font-serif text-xl text-forest-800">{t.pick}</span>
        <span className="mt-1 block text-sm text-ink/60">{t.pickHint.replace("{n}", String(MAX_FILES))}</span>
        <input name="files" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="sr-only"
          onChange={(e) => pick(e.target.files)} disabled={busy} />
      </label>

      {items.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {items.map((it, i) => (
            <li key={i} className="relative overflow-hidden rounded-xl bg-sand-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.url} alt="" className={`aspect-square w-full object-cover ${it.state === "sending" ? "opacity-50" : ""}`} />
              {it.state !== "ready" && (
                <span className={`absolute inset-x-0 bottom-0 px-2 py-1 text-center text-xs font-semibold ${
                  it.state === "done" ? "bg-leaf-400 text-forest-900" : it.state === "error" ? "bg-red-700 text-white" : "bg-forest-800/80 text-white"}`}
                  title={it.error}>
                  {it.state === "done" ? t.sent : it.state === "error" ? t.failed : t.sending}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <fieldset>
        <legend className={labelClass}>{t.tags}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {galleryTags.map((tag) => (
            <label key={tag.value} className="cursor-pointer">
              <input type="checkbox" name="tags" value={tag.value} className="peer sr-only" />
              <span className="inline-block rounded-full border border-forest-800/20 px-3 py-1.5 text-sm text-forest-800 peer-checked:border-forest-800 peer-checked:bg-forest-800 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-leaf-400">
                {dict.gallery.tags[tag.value as keyof typeof dict.gallery.tags]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        {orgs.length > 0 && (
          <label className="block md:col-span-2"><span className={labelClass}>{t.profile}</span>
            <select name="memberId" defaultValue={orgs[0].id} className={fieldClass}>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              <option value="">{t.noProfile}</option>
            </select>
            <span className="mt-1 block text-xs text-ink/60">{t.profileHint}</span>
          </label>
        )}
        <label className="block"><span className={labelClass}>{t.organization}</span>
          <input name="organization" defaultValue={defaultOrg} maxLength={120} className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t.country}</span>
          <select name="country" defaultValue={defaultCountry} className={fieldClass}>
            <option value="">—</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select></label>
        <label className="block md:col-span-2"><span className={labelClass}>{t.caption}</span>
          <input name="caption" maxLength={200} placeholder={t.captionHint} className={fieldClass} /></label>
        <label className="block"><span className={labelClass}>{t.credit}</span>
          <input name="credit" maxLength={120} className={fieldClass} /></label>
      </div>
      <input type="hidden" name="language" value={locale} />

      <label className="flex items-start gap-3 rounded-xl bg-sun-300/30 p-4 text-sm text-forest-900">
        <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-forest-600" />
        <span>{t.consent}</span>
      </label>
      <p className="text-xs text-ink/60">{t.rules}</p>

      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy || allDone} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700 disabled:opacity-60">
          {busy ? t.sending : t.submit}
        </button>
        {message && <p role="status" className="text-sm font-medium text-forest-800">{message}</p>}
      </div>
    </form>
  );
}
