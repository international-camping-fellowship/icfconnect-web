import Link from "next/link";
import type { Metadata } from "next";
import { siteMap } from "@/content/site-map";
import { LockIcon } from "@/components/Icons";
import { Suspense } from "react";
import { getViewer } from "@/lib/members/viewer";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "../dictionaries";
import SignInForm from "./SignInForm";
import { signOutAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).signIn.title };
}

// Acceso con correo + código (ver docs/arquitectura.md, "Acceso a zonas privadas").
export default async function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.signIn;
  const zones = siteMap.flatMap((s) => s.children.filter((p) => p.access).map((p) => ({ section: s, page: p })));

  return (
    <section className="flex flex-1 items-center bg-gradient-to-br from-forest-800 to-forest-950 py-20">
      <div className="mx-auto grid w-full max-w-5xl gap-10 px-6 md:grid-cols-[1fr_1fr] md:items-center">
        <div className="rounded-3xl bg-white p-8 shadow-2xl">
          <h1 className="font-serif text-3xl text-forest-800">{t.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">{t.lead}</p>
          <Suspense fallback={<div className="mt-6 h-36" aria-busy="true" />}>
            <SignedInOrForm locale={locale} dict={dict} searchParams={searchParams} />
          </Suspense>
          <p className="mt-6 border-t border-forest-800/10 pt-4 text-sm text-ink/70">
            {t.notMember}{" "}
            <Link href={`/${locale}/membership/join`} className="font-semibold text-forest-600 underline underline-offset-4">{t.join}</Link>
          </p>
        </div>
        <div className="text-white">
          <p className="font-serif text-2xl">{t.unlocks}</p>
          <ul className="mt-6 space-y-4">
            <li>
              <Link href={`/${locale}/account`} className="group flex gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 hover:bg-white/10">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-400 text-forest-900"><LockIcon /></span>
                <span>
                  <span className="block font-semibold group-hover:underline">{dict.account.title}</span>
                  <span className="mt-0.5 block text-sm text-white/70">{dict.account.zone}</span>
                </span>
              </Link>
            </li>
            {zones.map(({ section, page }) => (
              <li key={page.slug}>
                <Link href={`/${locale}/${section.slug}/${page.slug}`} className="group flex gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 hover:bg-white/10">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun-300 text-forest-900"><LockIcon /></span>
                  <span>
                    <span className="block font-semibold group-hover:underline">{page.title[locale]}</span>
                    <span className="mt-0.5 block text-sm text-white/70">{dict.access[page.access!]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// Si ya entró, en vez del formulario se muestra con qué correo y los botones para seguir o salir.
// `?next=/es/...`: al entrar vuelve a la página donde estaba (p. ej. la Biblioteca), no a "Mi información".
async function SignedInOrForm({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: PageProps<"/[lang]/sign-in">["searchParams"] }) {
  const [viewer, params] = await Promise.all([getViewer(), searchParams]);
  const t = dict.signIn;
  const raw = typeof params.next === "string" ? params.next : "";
  const next = raw.startsWith(`/${locale}/`) && !raw.startsWith("//") ? raw : undefined;
  if (!viewer) return <SignInForm locale={locale} t={t} next={next} />;
  return (
    <div className="mt-6 rounded-xl bg-mint-200/60 p-4 text-sm text-forest-900">
      <p>{t.signedInAs} <strong>{viewer.email}</strong></p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Link href={next ?? `/${locale}/account`} className="rounded-full bg-forest-800 px-5 py-2 font-semibold text-white hover:bg-forest-700">{next ? t.continue : dict.account.title}</Link>
        <form action={signOutAction}>
          <input type="hidden" name="locale" value={locale} />
          <button className="text-forest-600 underline underline-offset-4">{t.signOut}</button>
        </form>
      </div>
    </div>
  );
}
