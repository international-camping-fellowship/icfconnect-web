import "server-only";
import { adminDb } from "@/lib/supabase/admin";

// Posibles membresías repetidas: el panel las muestra antes de crear una nueva (alta a mano o solicitud del sitio).

const norm = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9а-яё\u4e00-\u9fff]+/g, " ").trim();
const domain = (url: string | null) => url?.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase() || null;

/** Membresías que podrían ser la misma: mismo correo de contacto, mismo sitio web o nombre parecido en el mismo país. */
export async function possibleDuplicates(name: string, country: string | null, website: string | null, email: string) {
  const db = adminDb();
  const found = new Map<string, string>();
  const { data: person } = await db.from("people").select("member_contacts(member_id)").eq("email", email).maybeSingle();
  for (const c of (person?.member_contacts ?? []) as { member_id: string }[]) found.set(c.member_id, "email");
  const dom = domain(website);
  if (dom) {
    const { data } = await db.from("members").select("id").ilike("website", `%${dom.replace(/[%_,()]/g, "")}%`).limit(10);
    for (const m of data ?? []) if (!found.has(m.id)) found.set(m.id, "website");
  }
  const words = norm(name).split(" ").filter((w) => w.length > 2 && !["camp", "campamento", "the", "club", "lager", "лагерь"].includes(w));
  if (words.length && country) {
    let q = db.from("members").select("id, name").eq("country", country);
    for (const w of words.slice(0, 3)) q = q.ilike("name", `%${w.replace(/[%_,()]/g, "")}%`);
    const { data } = await q.limit(10);
    for (const m of data ?? []) if (!found.has(m.id)) found.set(m.id, "name");
  }
  if (!found.size) return [];
  const { data } = await db.from("member_status").select("id,name,kind,country,expiry_date").in("id", [...found.keys()]);
  return (data ?? []).map((m) => ({ ...m, why: found.get(m.id)! }));
}

