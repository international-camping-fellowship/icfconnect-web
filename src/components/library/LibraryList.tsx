import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { getLibrary } from "@/sanity/library";
import { canSee } from "@/lib/library/access";
import { getViewer } from "@/lib/members/viewer";
import LibraryBrowser, { type BrowserItem } from "./LibraryBrowser";

// Lista de la Biblioteca según quién la ve. Lo que no puede ver sale con candado y SIN archivo ni enlace
// (eso nunca llega a su navegador): solo título, descripción y temas, para invitarle a entrar o unirse.
//  - all: todo (portada de la Biblioteca); public: solo lo abierto; restricted: solo lo de Affiliates y miembros.
export default async function LibraryList({ locale, dict, show = "all" }: { locale: Locale; dict: Dictionary; show?: "all" | "public" | "restricted" }) {
  await connection();
  const [items, viewer] = await Promise.all([getLibrary(locale), getViewer()]);
  const list: BrowserItem[] = items
    .filter((i) => show === "all" || (show === "public" ? i.access === "public" : i.access !== "public"))
    .map((i) => {
      const locked = !canSee(i, viewer);
      return {
        id: i.id, title: i.title, description: i.description, access: i.access, topics: i.topics, language: i.language,
        author: i.author, date: i.date, kind: i.kind, locked,
        embed: locked ? null : i.embed, url: locked ? null : i.url, hasFile: locked ? false : i.hasFile,
      };
    });
  return <LibraryBrowser items={list} t={dict.library} locale={locale} signedIn={Boolean(viewer)} showWho={show !== "public"} />;
}
