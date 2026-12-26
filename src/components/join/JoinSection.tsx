import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { getViewer } from "@/lib/members/viewer";
import { countryOptions } from "@/lib/countries";
import { expiryFrom } from "@/lib/members/fields";
import { JOIN_KINDS, PRICES, renewalStart, todayIso } from "@/lib/members/periods";
import { BRAND_GUIDE } from "@/content/brand";
import JoinForm, { type Renewable } from "./JoinForm";

// Arma el formulario de alta y renovación con lo que ya se sabe de quien entró (va dentro de <Suspense>).
// ?kind=camp preelige un tipo nuevo; ?renew=<id> una membresía para renovar.
export default async function JoinSection({ locale, dict, searchParams }: {
  locale: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [viewer, params] = await Promise.all([getViewer(), searchParams]);
  const one = (k: string) => { const v = params[k]; return Array.isArray(v) ? v[0] : v; };
  const today = todayIso();
  const renewables: Renewable[] = (viewer?.memberships ?? []).map((m) => {
    const nextStart = renewalStart(m.active ? m.expiry_date : null, today);
    return {
      id: m.id, kind: m.kind, name: m.name, active: Boolean(m.active), expiry: m.expiry_date,
      nextStart, nextExpiry: expiryFrom(nextStart, PRICES[m.kind].years),
      values: { name: m.name, country: m.country, city: m.city, website: m.website, founding_year: m.founding_year, phone: m.phone, in_directory: m.in_directory,
        description: m.description, segments: m.segments, interests: m.interests },
      extras: m.contacts.filter((c) => !c.is_primary).map((c) => c.email),
    };
  });
  const kind = JOIN_KINDS.find((k) => k === one("kind"));
  const asked = renewables.find((r) => r.id === one("renew"));
  // Si quien entró ya tiene una membresía de ese tipo (o solo una), lo natural es renovarla.
  const sameKind = kind ? renewables.find((r) => r.kind === kind) : renewables.length === 1 ? renewables[0] : undefined;
  const initialChoice = asked ? `renew:${asked.id}` : sameKind ? `renew:${sameKind.id}` : `new:${kind ?? "camp"}`;
  return (
    <JoinForm
      locale={locale} dict={dict} countries={countryOptions(locale)}
      signedIn={viewer?.email ?? null}
      person={viewer ? { full_name: viewer.person.full_name, phone: viewer.person.phone, country: viewer.person.country, language: viewer.person.language } : null}
      renewables={renewables} prices={PRICES} initialChoice={initialChoice} guideUrl={BRAND_GUIDE[locale]}
    />
  );
}
