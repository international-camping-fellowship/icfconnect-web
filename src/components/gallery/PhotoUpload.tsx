import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import AccessNotice from "@/components/AccessNotice";
import { countryOptions } from "@/lib/countries";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { uploadsEnabled } from "@/lib/gallery-upload";
import PhotoUploadForm from "./PhotoUploadForm";

// "Sube tus fotos": solo para miembros (docs/arquitectura.md, "Galería de la comunidad").
export default async function PhotoUpload({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  await connection();
  const viewer = await getViewer();
  if (!viewer || !(viewer.groups.member || isStaff(viewer))) return <AccessNotice access="members" locale={locale} dict={dict} next={`/${locale}/news/share-photos`} />;
  if (!uploadsEnabled()) return <p className="rounded-2xl bg-sun-300/40 p-6 text-forest-900">{dict.share.errors.disabled}</p>;
  const own = viewer.memberships.find((m) => m.active) ?? viewer.memberships[0];
  const orgs = viewer.memberships.filter((m) => m.kind !== "individual").map((m) => ({ id: m.id, name: m.name, country: m.country ?? "" }));
  return (
    <PhotoUploadForm dict={dict} locale={locale} countries={countryOptions(locale)} orgs={orgs}
      defaultCountry={own?.country ?? viewer.person.country ?? ""} defaultOrg={own?.name ?? ""} />
  );
}
