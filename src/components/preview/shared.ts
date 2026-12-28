// Contenido común de la portada que usan las dos propuestas (igual que src/app/[lang]/page.tsx).
export const programCards = [
  { slug: "congress", image: "/images/congreso.webp" },
  { slug: "icdc", image: "/images/icdc.webp" },
  { slug: "academy", image: "/images/campistas.webp" },
  { slug: "study-tours", image: "/images/canoa.webp" },
] as const;

export const memberships = [
  { key: "affiliate", price: null, period: "per3" },
  { key: "individual", price: 150, period: "per3" },
  { key: "camp", price: 300, period: "per3" },
  { key: "association", price: 300, period: "per3" },
  { key: "business", price: 250, period: "per1" },
] as const;
