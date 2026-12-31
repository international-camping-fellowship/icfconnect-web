import type { Viewer } from "@/lib/members/viewer";
import { isStaff } from "@/lib/members/viewer";

// Quién puede ver cada material de la Biblioteca (docs/arquitectura.md, "Biblioteca").
//  - public: cualquiera.
//  - affiliates: cualquier persona registrada en la ICF con algo vigente (Affiliate o miembro).
//  - members: miembros con membresía pagada vigente (no basta ser Affiliate); opcionalmente solo ciertos tipos.
// El personal de la ICF (roles del panel) ve todo.
export type LibraryAccess = "public" | "affiliates" | "members";

export function canSee(item: { access: LibraryAccess; membershipTypes?: string[] | null }, viewer: Viewer | null): boolean {
  if (item.access === "public") return true;
  if (!viewer) return false;
  if (isStaff(viewer)) return true;
  const kinds = viewer.groups.memberKinds;
  if (item.access === "affiliates") return kinds.length > 0;
  const paid = kinds.filter((k) => k !== "affiliate");
  if (!paid.length) return false;
  const only = item.membershipTypes?.filter((t) => t !== "affiliate" && t !== "premium") ?? [];
  return only.length === 0 || paid.some((k) => only.includes(k));
}
