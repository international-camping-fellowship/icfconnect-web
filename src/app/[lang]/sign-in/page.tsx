import Link from "next/link";
import type { Metadata } from "next";
import { siteMap } from "@/content/site-map";
import { LockIcon } from "@/components/Icons";
import { getDictionary, getLocale } from "../dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).signIn.title };
}

// Diseño del acceso con correo + código. Todavía no funciona: se conecta a Supabase en la etapa 5.
export default async function SignInPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.signIn;
  const zones = siteMap.flatMap((s) => s.children.filter((p) => p.access).map((p) => ({ section: s, page: p })));

  return (
    <section className="flex flex-1 items-center bg-gradient-to-br from-forest-800 to-forest-950 py-20">
      <div className="mx-auto grid w-full max-w-5xl gap-10 px-6 md:grid-cols-[1fr_1fr] md:items-center">
        <div className="rounded-3xl bg-white p-8 shadow-2xl">
          <span className="inline-block rounded-full bg-sun-300 px-3 py-1 text-xs font-semibold text-forest-900">{dict.home.comingSoon}</span>
          <h1 className="mt-4 font-serif text-3xl text-forest-800">{t.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">{t.lead}</p>
          <form className="mt-6">
            <label htmlFor="email" className="text-sm font-medium text-forest-800">{t.email}</label>
            <input id="email" type="email" disabled placeholder="name@example.org" className="mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 text-ink disabled:cursor-not-allowed" />
            <button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-full bg-leaf-400/60 px-6 py-3 font-semibold text-forest-900">
              {t.send}
            </button>
          </form>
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
