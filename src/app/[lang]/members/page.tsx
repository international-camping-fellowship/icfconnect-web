import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary, getLocale } from "../dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).members.title };
}

// Diseño del acceso de miembros. Todavía no funciona: se conectará a Supabase en la etapa 5.
export default async function MembersPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const m = dict.members;
  return (
    <section className="flex flex-1 items-center bg-gradient-to-br from-forest-800 to-forest-950 py-20">
      <div className="mx-auto w-full max-w-md px-6">
        <div className="rounded-3xl bg-white p-8 shadow-2xl">
          <span className="inline-block rounded-full bg-sun-300 px-3 py-1 text-xs font-semibold text-forest-900">{dict.home.comingSoon}</span>
          <h1 className="mt-4 font-serif text-3xl text-forest-800">{m.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">{m.lead}</p>
          <form className="mt-6">
            <label htmlFor="email" className="text-sm font-medium text-forest-800">{m.email}</label>
            <input id="email" type="email" disabled placeholder="name@example.org" className="mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 text-ink disabled:cursor-not-allowed" />
            <button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-full bg-leaf-400/60 px-6 py-3 font-semibold text-forest-900">
              {m.send}
            </button>
          </form>
          <p className="mt-6 border-t border-forest-800/10 pt-4 text-sm text-ink/70">
            {m.notMember}{" "}
            <Link href={`/${locale}/membership/join`} className="font-semibold text-forest-600 underline underline-offset-4">{m.join}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
