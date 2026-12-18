import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { navSections, siteMap } from "@/content/site-map";

export default function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const legal = siteMap.filter((s) => !s.inNav);
  return (
    <footer className="mt-auto bg-forest-900 text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <p className="font-serif text-2xl text-white">ICF</p>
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
              {section.children.map((page) => (
                <li key={page.slug}>
                  <Link href={`/${locale}/${section.slug}/${page.slug}`} className="hover:text-white">
                    {page.title[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-white/60">
          <p>© 1987–2026 {dict.footer.rights}</p>
          <ul className="flex gap-5">
            <li><Link href={`/${locale}/contact`} className="hover:text-white">{siteMap.find((s) => s.slug === "contact")!.title[locale]}</Link></li>
            {legal.map((s) => (
              <li key={s.slug}><Link href={`/${locale}/${s.slug}`} className="hover:text-white">{s.title[locale]}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
