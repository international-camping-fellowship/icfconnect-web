import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";

export type PreviewKey = "1" | "2" | "interior" | "photos";

// Franja para comparar las propuestas de diseño con la portada actual.
export default function PreviewSwitch({ locale, dict, current }: { locale: Locale; dict: Dictionary; current: PreviewKey }) {
  const d = dict.design;
  const items: { key: PreviewKey; href: string; name: string; desc: string }[] = [
    { key: "1", href: `/${locale}/preview/1`, name: d.name1, desc: d.desc1 },
    { key: "2", href: `/${locale}/preview/2`, name: d.name2, desc: d.desc2 },
    { key: "interior", href: `/${locale}/preview/interior`, name: d.nameInterior, desc: d.descInterior },
    { key: "photos", href: `/${locale}/preview/photos`, name: d.namePhotos, desc: d.descPhotos },
  ];
  const now = items.find((i) => i.key === current)!;
  const tab = (href: string, label: string, on: boolean) => (
    <Link key={href} href={href} aria-current={on ? "page" : undefined}
      className={`rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-forest-800 text-white" : "bg-white/70 text-forest-800 hover:bg-white"}`}>
      {label}
    </Link>
  );
  return (
    <div className="border-b border-forest-800/10 bg-mint-200">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-3 text-sm text-forest-900 lg:flex-row lg:items-center lg:gap-6">
        <p className="min-w-0 lg:flex-1">
          <strong>{d.label}: {now.name}.</strong> {now.desc} <span className="text-forest-900/70">{d.note}</span>
        </p>
        <nav className="flex flex-wrap gap-2" aria-label={d.label}>
          {tab(`/${locale}`, d.current, false)}
          {items.map((i) => tab(i.href, i.name, i.key === current))}
        </nav>
      </div>
    </div>
  );
}
