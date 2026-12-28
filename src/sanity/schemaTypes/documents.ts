import { defineField, defineType } from "sanity";
import { galleryTags, membershipTypes, newsCategories } from "./options";

// Los campos "internationalizedArray..." muestran una pestaña por idioma (en, es, ru, zh).

export const page = defineType({
  name: "page",
  title: "Pages / Páginas",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title / Título", type: "internationalizedArrayString", validation: (r) => r.required() }),
    defineField({
      name: "path",
      title: "Where it lives / Dónde va",
      description: "Address in the site map, e.g. about/history (see docs/mapa-del-sitio.md)",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({ name: "heroImage", title: "Main photo / Foto principal", type: "image", options: { hotspot: true } }),
    defineField({ name: "summary", title: "Summary / Resumen", type: "internationalizedArrayText" }),
    defineField({ name: "body", title: "Content / Contenido", type: "internationalizedArrayBlockContent" }),
    defineField({ name: "oldUrls", title: "Old addresses on icfconnect.net (for redirects)", type: "array", of: [{ type: "string" }], readOnly: true }),
  ],
  preview: { select: { title: "title.0.value", subtitle: "path", media: "heroImage" } },
});

export const post = defineType({
  name: "post",
  title: "News / Noticias",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title / Título", type: "internationalizedArrayString", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "Address / Dirección", type: "slug", options: { source: (doc) => (doc as { title?: { value?: string }[] }).title?.[0]?.value ?? "" }, validation: (r) => r.required() }),
    defineField({ name: "publishedAt", title: "Date / Fecha", type: "datetime", initialValue: () => new Date().toISOString() }),
    defineField({ name: "categories", title: "Categories / Categorías", type: "array", of: [{ type: "string" }], options: { list: newsCategories } }),
    defineField({ name: "mainImage", title: "Main photo / Foto principal", type: "image", options: { hotspot: true } }),
    defineField({ name: "excerpt", title: "Summary / Resumen", type: "internationalizedArrayText" }),
    defineField({ name: "body", title: "Content / Contenido", type: "internationalizedArrayBlockContent" }),
    defineField({ name: "oldUrl", title: "Old address on icfconnect.net (for redirects)", type: "string", readOnly: true }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: { select: { title: "title.0.value", subtitle: "publishedAt", media: "mainImage" } },
});

export const libraryResource = defineType({
  name: "libraryResource",
  title: "Library / Biblioteca",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title / Título", type: "internationalizedArrayString", validation: (r) => r.required() }),
    defineField({ name: "description", title: "Description / Descripción", type: "internationalizedArrayText" }),
    defineField({
      name: "access",
      title: "Who can see it / Quién lo puede ver",
      type: "string",
      options: { list: [{ title: "Everyone / Todo público", value: "public" }, { title: "Members only / Solo miembros", value: "members" }], layout: "radio" },
      initialValue: "public",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "membershipTypes",
      title: "Only these membership types (optional) / Solo estos tipos de membresía (opcional)",
      description: "Leave empty so all members can see it. / Déjalo vacío para que lo vean todos los miembros.",
      type: "array",
      of: [{ type: "string" }],
      options: { list: membershipTypes },
      hidden: ({ document }) => document?.access !== "members",
    }),
    defineField({ name: "file", title: "File (PDF, etc.) / Archivo", type: "file" }),
    defineField({ name: "url", title: "Or a link (video, website) / O un enlace", type: "url" }),
    defineField({ name: "topics", title: "Topics / Temas", type: "array", of: [{ type: "string" }], options: { layout: "tags" } }),
  ],
  preview: { select: { title: "title.0.value", subtitle: "access" } },
});

export const galleryPhoto = defineType({
  name: "galleryPhoto",
  title: "Gallery / Galería",
  type: "document",
  fields: [
    defineField({
      name: "status",
      title: "Status / Estado",
      description: "Only approved photos appear on the site. / Solo las fotos aprobadas aparecen en el sitio.",
      type: "string",
      options: { list: [{ title: "Pending review / Por revisar", value: "pending" }, { title: "Approved / Aprobada", value: "approved" }, { title: "Rejected / Rechazada", value: "rejected" }], layout: "radio" },
      initialValue: "pending",
      validation: (r) => r.required(),
    }),
    defineField({ name: "image", title: "Photo / Foto", type: "image", options: { hotspot: true }, validation: (r) => r.required() }),
    defineField({ name: "tags", title: "Tags / Etiquetas", type: "array", of: [{ type: "string" }], options: { list: galleryTags } }),
    defineField({ name: "caption", title: "Caption / Descripción", type: "internationalizedArrayString" }),
    defineField({ name: "country", title: "Country (ISO code, e.g. MX) / País", type: "string" }),
    defineField({ name: "organization", title: "Camp or event / Campamento o evento", type: "string" }),
    defineField({ name: "credit", title: "Photo credit / Crédito", type: "string" }),
    defineField({
      name: "consent",
      title: "Uploader confirmed they have permission to share it (including people who appear in it) / Quien la subió confirmó tener permiso",
      type: "boolean",
      validation: (r) => r.required(),
    }),
    defineField({ name: "featured", title: "Use in rotating photos across the site / Usar en las fotos que rotan en el sitio", type: "boolean", initialValue: false }),
    defineField({
      name: "memberId",
      title: "Member profile (shows the photo on that member’s page) / Ficha del miembro (la foto sale en su ficha)",
      description: "Filled in by the “Share your photos” form. Leave empty for photos not linked to a member. / Lo llena el formulario.",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "uploadedBy",
      title: "Uploaded by (member’s email) / Subida por (correo del miembro)",
      description: "Filled in by the website’s “Share your photos” form. / Lo llena el formulario “Sube tus fotos” del sitio.",
      type: "string",
      readOnly: true,
    }),
  ],
  preview: { select: { title: "organization", subtitle: "status", media: "image" } },
});
