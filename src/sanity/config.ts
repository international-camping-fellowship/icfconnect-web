"use client";

// Configuración del panel editorial (Sanity Studio), que vive en /studio.
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { internationalizedArray } from "sanity-plugin-internationalized-array";
import { apiVersion, dataset, projectId } from "./env";
import { schemaTypes } from "./schemaTypes";
import { TranslateAction } from "./translate/TranslateAction";

export default defineConfig({
  name: "icf",
  title: "ICF – International Camping Fellowship",
  basePath: "/studio",
  projectId: projectId || "missing",
  dataset,
  apiVersion,
  schema: { types: schemaTypes },
  // Sesión guardada en el navegador (no en cookies de sanity.io), para que el botón "Traducir"
  // pueda demostrarle al servidor del sitio que quien lo pulsa es editor del panel.
  auth: { loginMethod: "token" },
  document: {
    actions: (prev) => [...prev, TranslateAction],
  },
  plugins: [
    structureTool(),
    internationalizedArray({
      languages: [
        { id: "en", title: "English" },
        { id: "es", title: "Español" },
        { id: "ru", title: "Русский" },
        { id: "zh", title: "中文" },
      ],
      defaultLanguages: ["en"],
      fieldTypes: ["string", "text", "blockContent"],
    }),
  ],
});
