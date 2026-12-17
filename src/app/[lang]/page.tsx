import LanguageSwitcher from "./LanguageSwitcher";
import { getDictionary } from "./dictionaries";

// Página temporal mientras se construye el sitio nuevo.
export default async function Home() {
  const dict = await getDictionary();
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 px-6 py-4 dark:border-white/10">
        <span className="font-semibold">{dict.site.name}</span>
        <LanguageSwitcher />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
        <p className="text-sm uppercase tracking-wide opacity-60">{dict.home.notice}</p>
        <h1 className="text-4xl font-semibold leading-tight">{dict.site.tagline}</h1>
        <p className="text-lg leading-relaxed opacity-80">{dict.home.body}</p>
        <p className="text-sm">
          <span className="font-semibold">{dict.home.members}</span> · {dict.home.membersSoon}
        </p>
      </main>
    </>
  );
}
