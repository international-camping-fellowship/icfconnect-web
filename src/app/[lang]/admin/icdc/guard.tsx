import AccessNotice from "@/components/AccessNotice";
import type { Locale } from "@/i18n/config";
import { canOpenIcdcPanel, getViewer, isIcdcStaff, type Viewer } from "@/lib/members/viewer";
import type { Dictionary } from "../../dictionaries";

// Panel del ICDC: icdc@ (rol icdc) y admin ven todo; un organizador regional, solo sus talleres.
export async function icdcOnly(locale: Locale, dict: Dictionary, opts: { staffOnly?: boolean } = {}):
  Promise<{ viewer: Viewer; staff: boolean } | { blocked: React.ReactNode }> {
  const viewer = await getViewer();
  const staff = isIcdcStaff(viewer);
  if (viewer && (staff || (!opts.staffOnly && canOpenIcdcPanel(viewer)))) return { viewer, staff };
  return {
    blocked: (
      <div className="mx-auto w-full max-w-3xl px-6 py-14">
        {viewer ? (
          <p className="rounded-2xl border border-forest-800/15 bg-white p-8 text-center text-forest-800">{dict.icdc.panel.noPermission}</p>
        ) : (
          <AccessNotice access="members" locale={locale} dict={dict} />
        )}
      </div>
    ),
  };
}

export const btn = "rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-700";
export const btnLight = "rounded-full border border-forest-800/20 px-5 py-2.5 text-sm font-semibold text-forest-800 hover:bg-sand-50";
export const field = "mt-1 w-full rounded-xl border border-forest-800/20 bg-white px-4 py-2.5";
export const label = "block text-sm font-medium text-forest-800";
