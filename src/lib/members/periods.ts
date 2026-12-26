import "server-only";
import { adminDb } from "@/lib/supabase/admin";
import { expiryFrom } from "./fields";

// Periodos y pagos: lo usan el panel (altas y renovaciones a mano) y el formulario público (solicitudes).

/** Cuotas de hoy (USD) y duración de cada tipo. Affiliate: gratis, sin periodo. */
export const PRICES = {
  affiliate: { amount: 0, years: 3 },
  individual: { amount: 150, years: 3 },
  camp: { amount: 300, years: 3 },
  association: { amount: 300, years: 3 },
  business: { amount: 250, years: 1 },
} as const;
export type JoinKind = keyof typeof PRICES;
export const JOIN_KINDS = Object.keys(PRICES) as JoinKind[];

export const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Inicio de una renovación: si la membresía sigue vigente, el periodo nuevo empieza cuando vence el actual
 * (quien paga antes no pierde meses); si ya venció, empieza hoy.
 */
export function renewalStart(currentExpiry: string | null | undefined, today = todayIso()): string {
  return currentExpiry && currentExpiry > today ? currentExpiry : today;
}

export type PeriodInput = {
  start_date: string;
  duration_years: number;
  method: string; // bank_transfer, collector, cash, stripe, paypal, other, none
  amount: number | null;
  donation_amount: number;
  bowker_amount: number;
  currency: string;
  collected_by?: string | null;
  note?: string | null;
  paid_at?: string | null;
  provider_ref?: string | null;
};

/** Crea el pago (si hubo) y el periodo. Devuelve el id del periodo. */
export async function createPeriod(memberId: string, kind: string, p: PeriodInput, source: "admin" | "renewal" | "web"): Promise<string> {
  const db = adminDb();
  let paymentId: string | null = null;
  if (p.method !== "none") {
    const { data, error } = await db.from("payments").insert({
      purpose: "membership", provider: p.method, status: "paid", amount: p.amount, donation_amount: p.donation_amount,
      bowker_amount: p.bowker_amount, currency: p.currency, collected_by: p.method === "collector" ? p.collected_by ?? null : null,
      note: p.note ?? null, provider_ref: p.provider_ref ?? null, paid_at: p.paid_at ?? new Date().toISOString(),
    }).select("id").single();
    if (error) throw new Error(error.message);
    paymentId = data.id;
  }
  const { data, error } = await db.from("membership_periods").insert({
    member_id: memberId, kind, start_date: p.start_date, expiry_date: expiryFrom(p.start_date, p.duration_years),
    duration_years: p.duration_years, source, payment_id: paymentId,
  }).select("id").single();
  if (error) throw new Error(error.message);
  await db.from("members").update({ prospect: false }).eq("id", memberId).eq("prospect", true); // ya es socio
  return data.id;
}

export type ContactInput = { email: string; full_name: string | null; phone: string | null; country: string | null; language: string };

/** Busca o crea a la persona con ese correo. Si ya existe, solo llena los datos que tenga vacíos. */
export async function personFor(c: ContactInput): Promise<string> {
  const db = adminDb();
  const { data: found } = await db.from("people").select("id, full_name, phone, country").eq("email", c.email).maybeSingle();
  if (found) {
    const fill = Object.fromEntries((["full_name", "phone", "country"] as const)
      .filter((k) => !found[k] && c[k]).map((k) => [k, c[k]]));
    if (Object.keys(fill).length) await db.from("people").update(fill).eq("id", found.id);
    return found.id;
  }
  const { data, error } = await db.from("people").insert(c).select("id").single();
  if (error) throw new Error(error.message);
  return data.id;
}
