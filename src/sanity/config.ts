"use client";

// Configuración del panel editorial (Sanity Studio), que vive en /studio.
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { internationalizedArray } from "sanity-plugin-internationalized-array";
import { apiVersion, dataset, projectId } from "./env";
import { schemaTypes } from "./schemaTypes";

export default defineConfig({
  name: "icf",
  title: "ICF – International Camping Fellowship",
  basePath: "/studio",
  projectId: projectId || "missing",
  dataset,
  apiVersion,
  schema: { types: schemaTypes },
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
