import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import AccessNotice from "@/components/AccessNotice";
import { getDictionary, getLocale } from "../dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.title };
}

// DISEÑO: "Mi información". Tras entrar con correo + código, cada miembro edita sus datos y su ficha del directorio.
// Se conectará a la base de miembros en la etapa 5; por ahora el formulario está desactivado.
export default async function AccountPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const a = dict.account;
  const field = "mt-1 w-full rounded-xl border border-forest-800/20 bg-sand-50 px-4 py-3 disabled:cursor-not-allowed";
  return (
    <>
      <PageHero crumbs={[{ href: `/${locale}`, label: dict.nav.home }, { href: `/${locale}/account`, label: a.title }]} title={a.title} summary={a.lead} />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-14 lg:grid-cols-[1fr_360px]">
        <form className="rounded-2xl border border-forest-800/10 bg-white p-8">
          <p className="font-serif text-2xl text-forest-800">{a.listing}</p>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <label className="block md:col-span-2"><span className="text-sm font-medium text-forest-800">{a.name}</span><input disabled className={field} /></label>
            <label className="block"><span className="text-sm font-medium text-forest-800">{a.country}</span><select disabled className={field}><option>—</option></select></label>
            <label className="block"><span className="text-sm font-medium text-forest-800">{a.website}</span><input disabled className={field} placeholder="https://" /></label>
            <label className="block md:col-span-2"><span className="text-sm font-medium text-forest-800">{a.description}</span><textarea disabled rows={4} className={field} /></label>
            <label className="block"><span className="text-sm font-medium text-forest-800">{a.photo}</span><input disabled type="file" className={field} /></label>
            <label className="block"><span className="text-sm font-medium text-forest-800">{a.contact}</span><input disabled type="email" className={field} /></label>
          </div>
          <p className="mt-8 rounded-xl bg-sun-300/40 px-4 py-3 text-sm text-forest-900">{a.instant}</p>
          <p className="mt-3 text-xs leading-relaxed text-ink/60">{a.disclaimer}</p>
          <button type="button" disabled className="mt-6 cursor-not-allowed rounded-full bg-forest-800/50 px-6 py-3 font-semibold text-white">{a.save}</button>
        </form>
        <div><AccessNotice access="members" locale={locale} dict={dict} /></div>
      </div>
    </>
  );
}
