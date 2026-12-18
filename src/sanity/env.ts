// Datos públicos del proyecto de Sanity de la ICF (no son secretos: aparecen en el navegador de cualquier visitante).
// Se pueden cambiar con las variables NEXT_PUBLIC_SANITY_PROJECT_ID y NEXT_PUBLIC_SANITY_DATASET. Ver docs/cms.md.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "8z5zhs0u";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";
export const apiVersion = "2026-12-01";
export const sanityConfigured = projectId.length > 0;
