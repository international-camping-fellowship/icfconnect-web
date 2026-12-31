import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { navLabel, navSections, subPages, topPages } from "@/content/site-map";
import LanguageSwitcher from "./LanguageSwitcher";
import Logo from "./Logo";
import { LockIcon } from "./Icons";
import LibraryNavBadge from "./library/LibraryNavBadge";

export default function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <header className="sticky top-0 z-40 border-b border-forest-800/10 bg-white/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        {dict.nav.skip}
      </a>
      <div className="hidden border-b border-forest-800/10 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-end gap-6 px-6 py-1.5">
          <Link href={`/${locale}/contact`} className="text-sm text-forest-800 hover:underline">{dict.nav.contact}</Link>
          <LanguageSwitcher current={locale} label={dict.nav.language} />
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-3">
        <Link href={`/${locale}`} aria-label={dict.nav.home} className="shrink-0">
          <Logo className="h-12 w-auto md:h-14" />
        </Link>

        {/* Menú de escritorio */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label={dict.nav.menu}>
          {navSections.map((section) => (
            <div key={section.slug} className="group relative">
              <Link
                href={`/${locale}/${section.slug}`}
                className="block whitespace-nowrap rounded-md px-2.5 py-2 text-[15px] font-medium text-forest-800 hover:bg-forest-800/5"
              >
                {section.title[locale]}
                {section.slug === "library" && <LibraryNavBadge locale={locale} label={dict.library.new} />}
              </Link>
              {section.children.length > 0 && (
                <div className="invisible absolute left-0 top-full w-72 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="rounded-xl border border-forest-800/10 bg-white p-2 shadow-xl shadow-forest-900/10">
                    {topPages(section).map((page) => (
                      <li key={page.slug}>
                        <Link
                          href={`/${locale}/${section.slug}/${page.slug}`}
                          className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-sand-100"
                        >
                          {page.title[locale]}
                          {page.access && <LockIcon className="h-3.5 w-3.5 shrink-0 text-forest-600" />}
                        </Link>
                        {subPages(section, page.slug).length > 0 && (
                          <ul className="mb-1 ml-3 border-l border-forest-800/15 pl-2">
                            {subPages(section, page.slug).map((sub) => (
                              <li key={sub.slug}>
                                <Link href={`/${locale}/${section.slug}/${sub.slug}`}
                                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-[13px] text-ink/80 hover:bg-sand-100">
                                  {navLabel(sub, locale)}
                                  {sub.access && <LockIcon className="h-3 w-3 shrink-0 text-forest-600" />}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href={`/${locale}/sign-in`}
            className="hidden items-center gap-2 rounded-full bg-leaf-400 px-4 py-2 text-sm font-semibold text-forest-900 hover:bg-leaf-500 sm:inline-flex"
          >
            <LockIcon />
            {dict.nav.signIn}
          </Link>

          {/* Menú de celular: funciona sin JavaScript */}
          <details className="group relative lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-forest-800/20 px-4 py-2 text-sm font-medium text-forest-800 [&::-webkit-details-marker]:hidden">
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              {dict.nav.menu}
            </summary>
            <div className="fixed inset-x-0 top-[76px] max-h-[calc(100vh-76px)] overflow-y-auto border-t border-forest-800/10 bg-white px-6 pb-10 pt-4 shadow-xl">
              <div className="mb-4 md:hidden">
                <LanguageSwitcher current={locale} label={dict.nav.language} />
              </div>
              <Link href={`/${locale}/sign-in`} className="mb-4 block rounded-full bg-leaf-400 px-4 py-3 text-center font-semibold text-forest-900">
                {dict.nav.signIn}
              </Link>
              <Link href={`/${locale}/contact`} className="mb-2 block text-sm text-forest-800 underline">{dict.nav.contact}</Link>
              {navSections.map((section) => (
                <div key={section.slug} className="border-b border-forest-800/10 py-3">
                  <Link href={`/${locale}/${section.slug}`} className="block py-1 font-serif text-lg text-forest-800">
                    {section.title[locale]}
                    {section.slug === "library" && <LibraryNavBadge locale={locale} label={dict.library.new} />}
                  </Link>
                  {section.children.length > 0 && (
                    <ul className="mt-1 grid gap-1 sm:grid-cols-2">
                      {topPages(section).map((page) => (
                        <li key={page.slug}>
                          <Link href={`/${locale}/${section.slug}/${page.slug}`} className="block py-1 text-sm text-ink/80">
                            {page.title[locale]}
                          </Link>
                          {subPages(section, page.slug).map((sub) => (
                            <Link key={sub.slug} href={`/${locale}/${section.slug}/${sub.slug}`} className="block border-l border-forest-800/15 py-1 pl-3 text-sm text-ink/70">
                              {navLabel(sub, locale)}
                            </Link>
                          ))}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
