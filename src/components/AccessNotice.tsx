import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { Access } from "@/content/site-map";
import { LockIcon } from "./Icons";

// Lo que ve alguien que todavía no ha entrado a una zona privada.
/** `next`: página a la que vuelve después de entrar. */
export default function AccessNotice({ access, locale, dict, next }: { access: Access; locale: Locale; dict: Dictionary; next?: string }) {
  return (
    <aside className="rounded-2xl border border-forest-800/15 bg-white p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sun-300/60 text-forest-800">
        <LockIcon className="h-5 w-5" />
      </span>
      <p className="mt-4 font-serif text-2xl text-forest-800">{dict.access.lockedTitle}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink/70">{dict.access[access]}. {dict.access.lockedBody}</p>
      <Link href={`/${locale}/sign-in${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="mt-6 inline-block rounded-full bg-forest-800 px-6 py-3 font-semibold text-white hover:bg-forest-700">
        {dict.access.signIn}
      </Link>
    </aside>
  );
}
