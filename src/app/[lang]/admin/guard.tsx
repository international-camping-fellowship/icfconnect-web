import AccessNotice from "@/components/AccessNotice";
import type { Locale } from "@/i18n/config";
import { getViewer, isStaff, type Viewer } from "@/lib/members/viewer";
import type { Dictionary } from "../dictionaries";

// Solo quien tiene un rol (tabla roles) entra al panel. Devuelve la persona, o lo que hay que mostrar en su lugar.
export async function staffOnly(locale: Locale, dict: Dictionary): Promise<{ viewer: Viewer } | { blocked: React.ReactNode }> {
  const viewer = await getViewer();
  if (isStaff(viewer)) return { viewer: viewer! };
  return {
    blocked: (
      <div className="mx-auto w-full max-w-3xl px-6 py-14">
        {viewer ? (
          <p className="rounded-2xl border border-forest-800/15 bg-white p-8 text-center text-forest-800">{dict.admin.noPermission}</p>
        ) : (
          <AccessNotice access="members" locale={locale} dict={dict} />
        )}
      </div>
    ),
  };
}
