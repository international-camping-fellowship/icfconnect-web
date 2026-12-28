import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { navLabel, navSections, subPages, topPages, siteMap } from "@/content/site-map";

export default function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const legal = siteMap.filter((s) => !s.inNav);
  return (
    <footer className="forest-bg-dark mt-auto bg-forest-900 text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-[1.3fr_repeat(5,1fr)]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/icf-logo-white.svg" alt="ICF – International Camping Fellowship" className="h-16 w-auto" />
          <p className="mt-1 text-sm text-leaf-400">{dict.site.tagline}</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{dict.footer.about}</p>
          <p className="mt-6 text-sm">
            {dict.footer.contact}:<br />
            <a href="mailto:membership@icfconnect.net" className="text-white underline decoration-leaf-400 underline-offset-4">
              membership@icfconnect.net
            </a>
          </p>
        </div>
        {navSections.filter((s) => s.children.length > 0).map((section) => (
          <div key={section.slug}>
            <Link href={`/${locale}/${section.slug}`} className="font-semibold text-white">
              {section.title[locale]}
            </Link>
            <ul className="mt-3 space-y-2 text-sm">
              {topPages(section).map((page) => (
                <li key={page.slug}>
                  <Link href={`/${locale}/${section.slug}/${page.slug}`} className="hover:text-white">
                    {page.title[locale]}
                  </Link>
                  {subPages(section, page.slug).length > 0 && (
                    <ul className="mt-2 space-y-1.5 border-l border-white/15 pl-3 text-[13px]">
                      {subPages(section, page.slug).map((sub) => (
                        <li key={sub.slug}><Link href={`/${locale}/${section.slug}/${sub.slug}`} className="hover:text-white">{navLabel(sub, locale)}</Link></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-white/60">
          <div className="space-y-1">
            <p>© 1987–2026 {dict.footer.rights}</p>
            <p>{dict.footer.trademark}</p>
          </div>
          <ul className="flex gap-5">
            {legal.map((s) => (
              <li key={s.slug}><Link href={`/${locale}/${s.slug}`} className="hover:text-white">{s.title[locale]}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
