import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";

// Invitación grande a compartir material en la Biblioteca ("¿Haces algo muy bien?"). compact: versión de una línea.
export default function ShareBanner({ locale, dict, compact = false }: { locale: Locale; dict: Dictionary; compact?: boolean }) {
  const t = dict.library;
  const href = `/${locale}/library/share`;
  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-sun-300/70 px-8 py-6">
        <p className="font-serif text-2xl text-forest-900">{t.shareBannerTitle}</p>
        <Link href={href} className="rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">{t.shareBannerButton} →</Link>
      </div>
    );
  }
  return (
    <Link href={href} className="forest-bg-dark group relative block overflow-hidden rounded-[2rem] bg-forest-800 p-8 text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl md:p-10">
      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-leaf-200">{t.shareBannerEyebrow}</p>
          <p className="mt-2 font-serif text-3xl leading-tight md:text-4xl">{t.shareBannerTitle}</p>
          <p className="mt-3 text-white/80">{t.shareBannerBody}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-leaf-400 px-7 py-4 text-lg font-semibold text-forest-900 transition group-hover:bg-leaf-200">
          {t.shareBannerButton} <span aria-hidden>→</span>
        </span>
      </div>
    </Link>
  );
}
