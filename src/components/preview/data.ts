import "server-only";
import { directoryCountries, searchDirectory } from "@/lib/members/directory";
import { countryName } from "@/lib/countries";

// Cifras en vivo para las propuestas de diseño: miembros vigentes de la Lista de miembros y sus países.
export async function liveStats(locale: string) {
  const [codes, dir] = await Promise.all([
    directoryCountries(false).catch(() => [] as string[]),
    searchDirectory({}).catch(() => ({ total: 0 })),
  ]);
  const countries = codes.map((c) => countryName(c, locale)).sort((a, b) => a.localeCompare(b, locale));
  return { years: new Date().getFullYear() - 1987, countries, members: dir.total };
}
