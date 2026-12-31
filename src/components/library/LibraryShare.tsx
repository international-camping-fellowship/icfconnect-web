import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import AccessNotice from "@/components/AccessNotice";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { libraryUploadsEnabled } from "@/lib/library/upload";
import LibraryShareForm from "./LibraryShareForm";

// "Comparte tu conocimiento": miembros y Affiliates vigentes, y el personal de la ICF.
export default async function LibraryShare({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const viewer = await getViewer();
  if (!viewer || !(viewer.groups.member || isStaff(viewer))) return <AccessNotice access="members" locale={locale} dict={dict} />;
  if (!libraryUploadsEnabled()) return <p className="rounded-2xl bg-sun-300/40 p-6 text-forest-900">{dict.library.errors.disabled}</p>;
  const orgs = viewer.memberships.filter((m) => m.kind !== "individual").map((m) => ({ id: m.id, name: m.name }));
  const own = viewer.memberships.find((m) => m.active && m.kind !== "individual");
  return <LibraryShareForm dict={dict} locale={locale} orgs={orgs} defaultAuthor={own?.name ?? viewer.person.full_name ?? ""} />;
}
