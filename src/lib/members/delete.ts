import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { BUCKET } from "./kit";
import { logAction } from "./login-code";

// Borrar una membresía desde el panel (roles admin y membership): pensado para pruebas y duplicados.
// Antes de borrar se guarda en la bitácora una copia completa (datos, contactos, periodos, pagos), por si hay que rehacerla.
// Los números de factura que tenía no se vuelven a usar (contador por año, migración 0005).

/** Además del contacto principal (el único que entra a la zona de miembros), hasta 3 contactos extra. */
export const MAX_EXTRA_CONTACTS = 3;

export async function deleteMember(memberId: string, actor: { id: string; email: string }) {
  const db = adminDb();
  const [member, contacts, periods, documents] = await Promise.all([
    db.from("members").select("*").eq("id", memberId).single(),
    db.from("member_contacts").select("is_primary, people(id, email, full_name, affiliate_since, auth_user_id)").eq("member_id", memberId),
    db.from("membership_periods").select("*, payments(*)").eq("member_id", memberId),
    db.from("documents").select("kind, number, year, storage_path").eq("member_id", memberId),
  ]);
  if (member.error) throw new Error(member.error.message);
  const people = (contacts.data ?? []).map((c) => ({ ...(c.people as unknown as {
    id: string; email: string; full_name: string | null; affiliate_since: string | null; auth_user_id: string | null }), is_primary: c.is_primary }));
  const paymentIds = (periods.data ?? []).map((p) => p.payment_id).filter(Boolean) as string[];

  await logAction(actor, "admin_delete_member", "members", memberId, {
    member: member.data, contacts: people.map(({ email, full_name, is_primary }) => ({ email, full_name, is_primary })),
    periods: periods.data, documents: documents.data,
  });

  // Archivos (certificados y facturas) y sus registros.
  const paths = (documents.data ?? []).map((d) => d.storage_path).filter(Boolean) as string[];
  if (paths.length) await db.storage.from(BUCKET).remove(paths);
  await db.from("documents").delete().eq("member_id", memberId);
  await db.from("email_log").delete().eq("member_id", memberId);
  await db.from("membership_snapshots").delete().eq("entity_id", memberId);

  // La membresía (sus periodos y contactos se borran con ella) y después sus pagos.
  const { error } = await db.from("members").delete().eq("id", memberId);
  if (error) throw new Error(error.message);
  if (paymentIds.length) await db.from("payments").delete().in("id", paymentIds);

  // Las personas que solo eran contacto de esta membresía (sin otra membresía, rol, Affiliate ni ICDC) también se borran.
  for (const p of people) {
    if (p.affiliate_since) continue;
    const [others, roles, reps, icdc] = await Promise.all([
      db.from("member_contacts").select("member_id", { count: "exact", head: true }).eq("person_id", p.id),
      db.from("roles").select("role", { count: "exact", head: true }).eq("person_id", p.id),
      db.from("association_reps").select("member_id", { count: "exact", head: true }).eq("person_id", p.id),
      db.from("icdc_registrations").select("event_id", { count: "exact", head: true }).eq("person_id", p.id),
    ]);
    if ((others.count ?? 0) + (roles.count ?? 0) + (reps.count ?? 0) + (icdc.count ?? 0) > 0) continue;
    const { error: e } = await db.from("people").delete().eq("id", p.id);
    if (e) continue; // la persona aparece en otro registro: se queda
    if (p.auth_user_id) await db.auth.admin.deleteUser(p.auth_user_id);
  }
}
