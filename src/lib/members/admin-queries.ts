import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import type { MemberKind } from "./viewer";

// Consultas del panel de administración (solo lectura en la fase 1). Quien llama ya comprobó que la persona tiene un rol.

export const KINDS: MemberKind[] = ["camp", "association", "business", "individual"];
export const PAGE_SIZE = 50;

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

export async function summary() {
  const db = adminDb();
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const count = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const r = await q;
    if (r.error) throw new Error(r.error.message);
    return r.count ?? 0;
  };
  const head = { count: "exact" as const, head: true };
  const [byKind, total, people, affiliates, expiring] = await Promise.all([
    Promise.all(KINDS.map((k) => count(db.from("member_status").select("id", head).eq("active", true).eq("kind", k)))),
    count(db.from("members").select("id", head)),
    count(db.from("people").select("id", head)),
    count(db.from("people").select("id", head).not("affiliate_since", "is", null)),
    count(db.from("member_status").select("id", head).gte("expiry_date", today).lte("expiry_date", in30)),
  ]);
  return {
    activeByKind: Object.fromEntries(KINDS.map((k, i) => [k, byKind[i]])) as Record<MemberKind, number>,
    active: byKind.reduce((a, b) => a + b, 0),
    total, people, affiliates, expiring,
  };
}

export type SearchParams = { q?: string; kind?: string; status?: string; page?: string };

export type MemberRow = {
  id: string; kind: MemberKind; name: string; country: string | null; expiry_date: string | null; active: boolean | null;
  do_not_email: boolean;
  member_contacts: { is_primary: boolean; people: { email: string; full_name: string | null } }[];
};
export type PersonRow = {
  id: string; email: string; full_name: string | null; country: string | null; affiliate_since: string | null; do_not_email: boolean;
  member_contacts: { member_id: string; members: { name: string } }[];
};

// Caracteres que rompen los filtros de PostgREST (or=…, in.(…)) o actúan como comodines.
const clean = (q: string) => q.replace(/[,()%*\\"'.:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

export async function searchMembers(params: SearchParams) {
  const db = adminDb();
  const q = clean(params.q ?? "");
  const page = Math.max(0, Number(params.page) || 0);
  let people: PersonRow[] = [];
  let memberIds: string[] = [];
  if (q) {
    // El correo se busca sin limpiar los puntos y la arroba (sí los comodines).
    const emailQ = (params.q ?? "").replace(/[,()%*\\"']/g, "").trim().slice(0, 80);
    people = check(await db.from("people")
      .select("id,email,full_name,country,affiliate_since,do_not_email, member_contacts(member_id, members(name))")
      .or(`email.ilike.*${emailQ}*,full_name.ilike.*${q}*`)
      .order("email").limit(30)) as unknown as PersonRow[];
    memberIds = people.flatMap((p) => p.member_contacts.map((c) => c.member_id));
  }
  let query = db.from("member_status")
    .select("id,kind,name,country,expiry_date,active,do_not_email, member_contacts(is_primary, people(email,full_name))", { count: "exact" });
  if (q) query = query.or(`name.ilike.*${q}*${memberIds.length ? `,id.in.(${memberIds.slice(0, 200).join(",")})` : ""}`);
  if (params.kind && (KINDS as string[]).includes(params.kind)) query = query.eq("kind", params.kind);
  if (params.status === "active") query = query.eq("active", true);
  if (params.status === "expired") query = query.eq("active", false);
  if (params.status === "expiring") {
    // Vigentes que vencen en los próximos 30 días, la más próxima primero.
    const today = new Date().toISOString().slice(0, 10);
    const in30 = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    query = query.gte("expiry_date", today).lte("expiry_date", in30).order("expiry_date");
  }
  const r = await query.order("active", { ascending: false }).order("name").range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  const members = check(r) as unknown as MemberRow[];
  return { members, total: r.count ?? 0, page, people };
}

export async function memberDetail(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = adminDb();
  const [member, periods, emails, audit, documents] = await Promise.all([
    db.from("member_status").select("*, member_contacts(is_primary, added_at, people(id,email,full_name,phone,country,language,do_not_email))").eq("id", id).maybeSingle(),
    db.from("membership_periods").select("id,kind,start_date,expiry_date,duration_years,source, payments(provider,status,amount,donation_amount,bowker_amount,currency,note,collected_by,paid_at)").eq("member_id", id).order("expiry_date", { ascending: false }),
    db.from("email_log").select("kind,ref,to_email,delivered_to,subject,sent_at").eq("member_id", id).order("sent_at", { ascending: false }).limit(50),
    db.from("audit_log").select("at,actor_label,action,details").eq("entity_id", id).order("at", { ascending: false }).limit(50),
    db.from("documents").select("id,kind,period_id,number,year,created_at").eq("member_id", id).order("created_at", { ascending: false }),
  ]);
  const m = check(member);
  if (!m) return null;
  return {
    member: m as Omit<MemberRow, "member_contacts"> & {
      city: string | null; website: string | null; founding_year: number | null; phone: string | null; description: string | null;
      in_directory: boolean; other_icf_status: string | null; segments: string[]; interests: string[]; start_date: string | null; legacy: { rows?: string[] } | null;
      member_contacts: { is_primary: boolean; people: { id: string; email: string; full_name: string | null; phone: string | null; country: string | null; language: string; do_not_email: boolean } }[];
    },
    periods: check(periods) as unknown as {
      id: string; kind: MemberKind; start_date: string | null; expiry_date: string; duration_years: number | null; source: string;
      payments: { provider: string; status: string; amount: number | null; donation_amount: number; bowker_amount: number; currency: string; note: string | null; collected_by: string | null; paid_at: string | null } | null;
    }[],
    emails: check(emails) as { kind: string; ref: string | null; to_email: string; delivered_to: string | null; subject: string | null; sent_at: string }[],
    audit: check(audit) as { at: string; actor_label: string | null; action: string; details: unknown }[],
    documents: check(documents) as { id: string; kind: string; period_id: string | null; number: number | null; year: number | null; created_at: string }[],
  };
}
