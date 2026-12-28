import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { adminDb } from "@/lib/supabase/admin";
import { sessionClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

// Quién está viendo la página y a qué grupos pertenece (ver docs/arquitectura.md, "Acceso a zonas privadas").
// Todas las páginas privadas pasan por aquí: es el único lugar que decide el acceso.

export type MemberKind = "camp" | "association" | "business" | "individual";
export type Role = "admin" | "membership" | "treasurer" | "communications" | "icdc";

export type Person = {
  id: string;
  email: string;
  full_name: string | null;
  country: string | null;
  phone: string | null;
  language: "en" | "es" | "ru" | "zh";
  affiliate_since: string | null;
  do_not_email: boolean;
};

export type MyMembership = {
  id: string;
  kind: MemberKind;
  name: string;
  country: string | null;
  city: string | null;
  website: string | null;
  founding_year: number | null;
  phone: string | null;
  description: string | null;
  in_directory: boolean;
  segments: string[];
  interests: string[];
  start_date: string | null;
  expiry_date: string | null;
  active: boolean | null;
  is_primary: boolean;
  /** Logo o foto de su ficha pública (bucket público "logos"). */
  logo_path: string | null;
  contacts: { id: string; full_name: string | null; email: string; is_primary: boolean }[];
};

export type Viewer = {
  email: string;
  person: Person;
  /** Membresías donde es el contacto principal (titular): solo el titular entra a la zona de miembros. */
  memberships: MyMembership[];
  /** Membresías donde es contacto extra: recibe noticias de la ICF, sin acceso ni edición. */
  contactOf: { id: string; name: string; active: boolean | null }[];
  roles: Role[];
  groups: {
    /** Miembro vigente: affiliate o contacto principal (titular) de una membresía vigente. */
    member: boolean;
    memberKinds: (MemberKind | "affiliate")[];
    icdcAlumni: boolean;
    associationRep: boolean;
  };
  /** Talleres ICDC que organiza (organizador regional): los gestiona en el panel del ICDC. */
  icdcEvents: string[];
};

/** Roles que entran al panel de membresías. El ICDC tiene su propio panel y su propia persona a cargo (icdc@). */
export const ADMIN_ROLES: Role[] = ["admin", "membership", "treasurer", "communications"];

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Persona registrada con ese correo, o null. Sirve para decidir si se le manda un código. */
export async function findPerson(email: string): Promise<Person | null> {
  const { data, error } = await adminDb()
    .from("people")
    .select("id,email,full_name,country,phone,language,affiliate_since,do_not_email,auth_user_id")
    .eq("email", normalizeEmail(email))
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Person | null;
}

/** La persona con sesión, o null si no ha entrado (o si su correo ya no está en la base). */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!supabaseConfigured()) return null;
  await io(); // depende de cada visita (sesión y hora): nunca se prepara de antemano
  const auth = await sessionClient();
  const { data } = await auth.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? normalizeEmail(data.claims.email) : null;
  if (!email) return null;

  const person = await findPerson(email);
  if (!person) return null;
  const db = adminDb();
  const [contacts, roles, reps, alumni, managed] = await Promise.all([
    db.from("member_contacts")
      .select("is_primary, member_status(id,kind,name,country,city,website,founding_year,phone,description,in_directory,segments,interests,start_date,expiry_date,active, member_contacts(is_primary, people(id,full_name,email)))")
      .eq("person_id", person.id),
    db.from("roles").select("role").eq("person_id", person.id),
    db.from("association_reps").select("member_id").eq("person_id", person.id),
    db.from("icdc_registrations").select("event_id").eq("person_id", person.id).eq("status", "completed").limit(1),
    db.from("icdc_event_managers").select("event_id").eq("person_id", person.id),
  ]);
  for (const r of [contacts, roles, reps, alumni, managed]) if (r.error) throw new Error(r.error.message);

  type Row = { is_primary: boolean; member_status: Omit<MyMembership, "is_primary" | "contacts" | "logo_path"> & {
    member_contacts: { is_primary: boolean; people: { id: string; full_name: string | null; email: string } }[];
  } };
  const rows = ((contacts.data ?? []) as unknown as Row[]).filter((r) => r.member_status);
  const contactOf = rows.filter((r) => !r.is_primary)
    .map(({ member_status: m }) => ({ id: m.id, name: m.name, active: m.active }));
  const own = rows.filter((r) => r.is_primary);
  const logos = new Map<string, string | null>();
  if (own.length) {
    const { data, error } = await db.from("members").select("id, logo_path").in("id", own.map((r) => r.member_status.id));
    if (error) throw new Error(error.message);
    for (const l of data ?? []) logos.set(l.id, l.logo_path);
  }
  const memberships: MyMembership[] = own
    .map(({ is_primary, member_status: { member_contacts, ...m } }) => ({
      ...m,
      is_primary,
      logo_path: logos.get(m.id) ?? null,
      contacts: member_contacts
        .map((c) => ({ ...c.people, is_primary: c.is_primary }))
        .sort((a, b) => Number(b.is_primary) - Number(a.is_primary)),
    }))
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));

  const activeKinds = [...new Set(memberships.filter((m) => m.active).map((m) => m.kind))];
  const memberKinds: Viewer["groups"]["memberKinds"] = person.affiliate_since ? [...activeKinds, "affiliate"] : activeKinds;
  return {
    email,
    person,
    memberships,
    contactOf,
    roles: (roles.data ?? []).map((r) => r.role as Role),
    groups: {
      member: memberKinds.length > 0,
      memberKinds,
      icdcAlumni: (alumni.data ?? []).length > 0,
      associationRep: (reps.data ?? []).length > 0,
    },
    icdcEvents: (managed.data ?? []).map((r) => r.event_id),
  };
});

export const isStaff = (v: Viewer | null) => Boolean(v?.roles.some((r) => ADMIN_ROLES.includes(r)));

/** Quién puede dar de alta y editar membresías en el panel (los demás roles solo consultan). */
export const EDIT_ROLES: Role[] = ["admin", "membership"];
export const canEditMembers = (v: Viewer | null) => Boolean(v?.roles.some((r) => EDIT_ROLES.includes(r)));

/** Quien administra todo el ICDC (icdc@ o admin): crea talleres, niveles y textos. */
export const isIcdcStaff = (v: Viewer | null) => Boolean(v?.roles.some((r) => r === "admin" || r === "icdc"));
/** Entra al panel del ICDC: administración o un organizador regional (solo sus talleres). */
export const canOpenIcdcPanel = (v: Viewer | null) => isIcdcStaff(v) || Boolean(v?.icdcEvents.length);
export const canManageIcdcEvent = (v: Viewer | null, eventId: string) => isIcdcStaff(v) || Boolean(v?.icdcEvents.includes(eventId));
