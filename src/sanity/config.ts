"use client";

// Configuración del panel editorial (Sanity Studio), que vive en /studio.
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { internationalizedArray } from "sanity-plugin-internationalized-array";
import { apiVersion, dataset, projectId } from "./env";
import { schemaTypes } from "./schemaTypes";
import { TranslateAction } from "./translate/TranslateAction";
import { ApproveAction } from "./library/ApproveAction";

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
    // Material de miembros (Biblioteca y fotos): el primer botón es "Aprobar y publicar".
    actions: (prev, ctx) =>
      ["libraryResource", "galleryPhoto"].includes(ctx.schemaType) ? [ApproveAction, ...prev, TranslateAction] : [...prev, TranslateAction],
  },
  plugins: [
    structureTool({
      // Arriba de todo, lo que mandaron los miembros y espera revisión (Biblioteca y "Sube tus fotos").
      structure: (S) =>
        S.list().title("Content / Contenido").items([
          S.listItem().title("Library to review / Biblioteca por revisar").child(
            S.documentList().title("Library to review / Biblioteca por revisar").schemaType("libraryResource")
              .filter('_type == "libraryResource" && status == "pending"').defaultOrdering([{ field: "_createdAt", direction: "desc" }]),
          ),
          S.listItem().title("Photos to review / Fotos por revisar").child(
            S.documentList().title("Photos to review / Fotos por revisar").schemaType("galleryPhoto")
              .filter('_type == "galleryPhoto" && status == "pending"').defaultOrdering([{ field: "_createdAt", direction: "desc" }]),
          ),
          S.divider(),
          ...S.documentTypeListItems(),
        ]),
    }),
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
