import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { getLibrary } from "@/sanity/library";
import { canSee } from "@/lib/library/access";
import { getViewer, isStaff } from "@/lib/members/viewer";
import LibraryBrowser, { type BrowserItem } from "./LibraryBrowser";

// Lista de la Biblioteca según quién la ve. Lo que no puede ver sale con candado y SIN archivo ni enlace
// (eso nunca llega a su navegador): solo título, descripción y temas, para invitarle a entrar o unirse.
export default async function LibraryList({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const [items, viewer] = await Promise.all([getLibrary(locale), getViewer()]);
  const list: BrowserItem[] = items.map((i) => {
    const locked = !canSee(i, viewer);
    const yt = !locked && i.embed?.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/)?.[1];
    return {
      id: i.id, title: i.title, description: i.description, access: i.access, topics: i.topics, language: i.language,
      author: i.author, date: i.date, kind: i.kind, locked,
      embed: locked ? null : i.embed, url: locked ? null : i.url, hasFile: locked ? false : i.hasFile,
      thumb: yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null,
    };
  });
  return (
    <LibraryBrowser items={list} t={dict.library} locale={locale} signedIn={Boolean(viewer)}
      staff={Boolean(viewer && isStaff(viewer))} />
  );
}
