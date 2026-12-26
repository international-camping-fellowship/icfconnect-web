import type { Locale } from "@/i18n/config";

// Guía de marca 2026 aprobada por el Board (PDF en Sanity, archivos públicos). También se enlaza en Historia y en
// "How to join" (contenido del panel). Si se sube una versión nueva, cambiar estas direcciones.
export const BRAND_GUIDE: Record<Locale, string> = {
  en: "https://cdn.sanity.io/files/8z5zhs0u/production/ec50e25f0f835b3a62c5f2773f678863e24f01ab.pdf",
  es: "https://cdn.sanity.io/files/8z5zhs0u/production/4cc61b6715772f13684077575f069eb123757afa.pdf",
  ru: "https://cdn.sanity.io/files/8z5zhs0u/production/efdea56cb8b76ae1f858ee7270a251bde5b7a9db.pdf",
  zh: "https://cdn.sanity.io/files/8z5zhs0u/production/44046bf8531c625db85ef4f7ab2bc37567cab0ad.pdf",
};
