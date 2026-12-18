// Datos públicos del proyecto de Sanity (no son secretos). Se configuran en Vercel:
// NEXT_PUBLIC_SANITY_PROJECT_ID y NEXT_PUBLIC_SANITY_DATASET. Ver docs/cms.md.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";
export const apiVersion = "2026-12-01";
export const sanityConfigured = projectId.length > 0;
