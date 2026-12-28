import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";

// Franja para comparar las propuestas de diseño con la portada actual.
export default function PreviewSwitch({ locale, dict, current }: { locale: Locale; dict: Dictionary; current: "a" | "b" }) {
  const d = dict.design;
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} aria-current={on ? "page" : undefined}
      className={`rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-forest-800 text-white" : "bg-white/70 text-forest-800 hover:bg-white"}`}>
      {label}
    </Link>
  );
  return (
    <div className="border-b border-forest-800/10 bg-mint-200">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-3 text-sm text-forest-900 md:flex-row md:items-center md:gap-6">
        <p className="min-w-0 md:flex-1">
          <strong>{d.label} {current === "a" ? d.nameA : d.nameB}.</strong> {current === "a" ? d.descA : d.descB}{" "}
          <span className="text-forest-900/70">{d.note}</span>
        </p>
        <nav className="flex flex-wrap gap-2" aria-label={d.label}>
          {tab(`/${locale}`, d.current, false)}
          {tab(`/${locale}/preview/a`, d.nameA, current === "a")}
          {tab(`/${locale}/preview/b`, d.nameB, current === "b")}
        </nav>
      </div>
    </div>
  );
}
