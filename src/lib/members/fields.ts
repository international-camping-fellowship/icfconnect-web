import { z } from "zod";
import { locales } from "@/i18n/config";
import { isCountryCode } from "@/lib/countries";
import { INTERESTS, SEGMENTS } from "./tags";

// Reglas de los campos de personas y membresías: las mismas en "Mi información" y en el panel.

export const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v));

export const countryField = z.string().trim().transform((v) => (v === "" ? null : v.toUpperCase()))
  .refine((v) => v === null || isCountryCode(v));

/** Acepta "kincamp.com" o "www.kincamp.com": si no trae http(s)://, se agrega https://. */
export function normalizeWebsite(v: string): string | null {
  const s = v.trim();
  if (!s) return null;
  return /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, "")}`;
}
export const websiteField = z.string().max(200).transform(normalizeWebsite)
  .refine((v) => v === null || /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v));

export const yearField = z.string().trim().transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || (Number.isInteger(v) && v >= 1800 && v <= new Date().getFullYear()));

const pick = <T extends readonly string[]>(list: T) =>
  z.array(z.string()).transform((v) => [...new Set(v)].filter((x): x is T[number] => (list as readonly string[]).includes(x)));

export const personFields = z.object({
  full_name: optionalText(120),
  country: countryField,
  phone: optionalText(40),
  language: z.enum(locales),
});

export const memberFields = z.object({
  name: z.string().trim().min(2).max(160),
  country: countryField,
  city: optionalText(120),
  website: websiteField,
  founding_year: yearField,
  phone: optionalText(40),
  description: optionalText(1200),
  in_directory: z.string().optional().transform((v) => v === "on"),
  segments: pick(SEGMENTS),
  interests: pick(INTERESTS),
});

/** Convierte un formulario en objeto; las casillas múltiples (segments, interests) quedan como listas. */
export function formObject(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = Object.fromEntries(form);
  for (const k of ["segments", "interests"]) out[k] = form.getAll(k).map(String);
  return out;
}

/** Fecha de vencimiento: misma fecha del calendario N años después (como la hoja). */
export function expiryFrom(start: string, years: number): string {
  const [y, m, d] = start.split("-").map(Number);
  const date = new Date(Date.UTC(y + years, m - 1, d));
  if (date.getUTCMonth() !== m - 1) date.setUTCDate(0); // 29 de febrero → 28
  return date.toISOString().slice(0, 10);
}

/** Cambios entre el antes y el después, para la bitácora. */
export function changes(before: Record<string, unknown>, after: Record<string, unknown>) {
  const diff: Record<string, { from: unknown; to: unknown }> = {};
  for (const [k, v] of Object.entries(after)) {
    if (JSON.stringify(before[k] ?? null) !== JSON.stringify(v ?? null)) diff[k] = { from: before[k] ?? null, to: v };
  }
  return diff;
}
