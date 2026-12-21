// Etiquetas que cada membresía elige para su ficha: "Somos" e "Intereses".
// Aquí solo van los códigos; el nombre en cada idioma está en los diccionarios (tags.segments / tags.interests).
// Para agregar una opción: súmala aquí y en los 4 diccionarios. No cambies un código ya usado (se guardan en la base).

export const SEGMENTS = [
  "summer_camp", "day_camp", "school_camp", "family_camp", "youth_org", "faith_based", "special_needs",
  "seniors", "adventure", "retreat_center", "corporate", "association", "supplier",
] as const;

export const INTERESTS = [
  "exchange", "training", "programs", "games", "marketing", "safety", "inclusion", "sustainability",
  "leadership", "management", "research", "partnerships", "study_tours",
] as const;

export type Segment = (typeof SEGMENTS)[number];
export type Interest = (typeof INTERESTS)[number];
