import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import type { MemberKind } from "./viewer";

// Directorio público "Member List": en vivo desde la base de membresías (función member_directory, migración 0006).
// Solo organizaciones que aceptan salir en el directorio; solo nombre, país, si está vigente y fecha de vencimiento.
// Incluye membresías individuales (decidido por Pablo, 22/12/2026); los Affiliates no salen.

export const DIRECTORY_KINDS = ["camp", "association", "individual", "business"] as const satisfies MemberKind[];
export type DirectoryKind = (typeof DIRECTORY_KINDS)[number];
export const DIRECTORY_PAGE = 50;

export type DirectoryRow = { id: string; kind: DirectoryKind; name: string; country: string | null; active: boolean; expiry_date: string };

export async function searchDirectory(p: { q?: string; kind?: string; country?: string; expired?: boolean; page?: number }) {
  const q = (p.q ?? "").replace(/[%_\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || null;
  const kinds = (DIRECTORY_KINDS as readonly string[]).includes(p.kind ?? "") ? [p.kind!] : [...DIRECTORY_KINDS];
  const country = /^[A-Z]{2}$/.test(p.country ?? "") ? p.country! : null;
  const page = Math.max(0, Math.min(1000, p.page ?? 0));
  const { data, error } = await adminDb().rpc("member_directory", {
    q, kinds, country_code: country, include_expired: Boolean(p.expired), page, page_size: DIRECTORY_PAGE,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as (DirectoryRow & { total: number })[];
  return { rows, total: Number(rows[0]?.total ?? 0), page };
}

export async function directoryCountries(expired: boolean): Promise<string[]> {
  const { data, error } = await adminDb().rpc("member_directory_countries", { include_expired: expired });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { country: string }[]).map((r) => r.country);
}
