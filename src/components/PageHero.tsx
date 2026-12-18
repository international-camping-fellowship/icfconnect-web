import Link from "next/link";

export default function PageHero({
  crumbs, title, summary, badges,
}: { crumbs: { href: string; label: string }[]; title: string; summary: string; badges?: React.ReactNode }) {
  return (
    <section className="bg-forest-800">
      <div className="mx-auto max-w-7xl px-6 py-14 md:py-20">
        <nav aria-label="breadcrumb" className="text-sm text-white/60">
          {crumbs.map((c, i) => (
            <span key={c.href}>
              {i > 0 && <span className="mx-2">/</span>}
              <Link href={c.href} className="hover:text-white">{c.label}</Link>
            </span>
          ))}
        </nav>
        <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-tight text-white md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white/80">{summary}</p>
        {badges && <div className="mt-6">{badges}</div>}
      </div>
    </section>
  );
}
