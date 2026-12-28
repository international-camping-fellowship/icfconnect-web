import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { adminDb } from "@/lib/supabase/admin";
import { directoryCountries, searchDirectory } from "@/lib/members/directory";
import { countryName } from "@/lib/countries";

// Cifras en vivo para la portada (se recalculan cada hora).
//  - world: países de toda la red de la ICF (miembros vigentes y pasados, Affiliates y contactos; función
//    network_countries, migración 0012): la franja "Campamentos en todo el mundo".
//  - memberCountries y members: solo miembros vigentes de la Lista de miembros.
export async function liveStats(locale: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("home-stats");
  const [world, codes, dir] = await Promise.all([
    adminDb().rpc("network_countries").then(({ data }) => ((data ?? []) as { country: string }[]).map((r) => r.country), () => [] as string[]),
    directoryCountries(false).catch(() => [] as string[]),
    searchDirectory({}).catch(() => ({ total: 0 })),
  ]);
  const names = (list: string[]) => list.map((c) => countryName(c, locale)).sort((a, b) => a.localeCompare(b, locale));
  return { years: new Date().getFullYear() - 1987, world: names(world), memberCountries: codes.length, members: dir.total };
}
