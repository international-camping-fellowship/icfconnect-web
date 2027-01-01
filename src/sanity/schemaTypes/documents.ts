import { defineField, defineType } from "sanity";
import { galleryTags, libraryAccess, libraryTopics, membershipTypes, newsCategories } from "./options";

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
    defineField({
      name: "status",
      title: "Status / Estado",
      description: "Material sent by members arrives as “Pending review”. Use “Approve & publish” to show it on the website. / Lo que mandan los miembros llega “Por revisar”; usa “Aprobar y publicar” para que aparezca en el sitio.",
      type: "string",
      options: { list: [
        { title: "Pending review / Por revisar", value: "pending" },
        { title: "Approved / Aprobado", value: "approved" },
        { title: "Rejected / Rechazado", value: "rejected" },
      ], layout: "radio" },
      initialValue: "approved",
      validation: (r) => r.required(),
    }),
    defineField({ name: "title", title: "Title / Título", type: "internationalizedArrayString", validation: (r) => r.required() }),
    defineField({ name: "description", title: "Description / Descripción", type: "internationalizedArrayText" }),
    defineField({
      name: "access",
      title: "Who can see it / Quién lo puede ver",
      description: "Agree on it with the author. Those who cannot see it only see the title, with a lock. / Defínelo con el autor; quien no lo puede ver solo ve el título con un candado.",
      type: "string",
      options: { list: libraryAccess, layout: "radio" },
      initialValue: "public",
      validation: (r) => r.required(),
    }),
    defineField({ name: "suggestedAccess", title: "Audience the author suggested / Público que sugirió el autor", type: "string", options: { list: libraryAccess }, readOnly: true, hidden: ({ document }) => !document?.suggestedAccess }),
    defineField({
      name: "membershipTypes",
      title: "Only these membership types (optional) / Solo estos tipos de membresía (opcional)",
      description: "Leave empty so all members can see it. / Déjalo vacío para que lo vean todos los miembros.",
      type: "array",
      of: [{ type: "string" }],
      options: { list: membershipTypes },
      hidden: ({ document }) => document?.access !== "members",
    }),
    defineField({ name: "topics", title: "Topics / Temas", type: "array", of: [{ type: "string" }], options: { list: libraryTopics } }),
    defineField({
      name: "language", title: "Language of the material / Idioma del material", type: "string",
      options: { list: [{ title: "English", value: "en" }, { title: "Español", value: "es" }, { title: "Русский", value: "ru" }, { title: "中文", value: "zh" }, { title: "Other / Otro", value: "other" }] },
    }),
    defineField({ name: "author", title: "Author or camp / Autor o campamento", type: "string" }),
    defineField({ name: "file", title: "File (PDF, etc.) / Archivo", description: "Files uploaded here have a public address: for members-only material, members upload through the website. / Los archivos que se suben aquí tienen dirección pública; el material solo para miembros se sube desde el sitio.", type: "file" }),
    defineField({
      name: "url", title: "Or a link (YouTube, Vimeo, website) / O un enlace", type: "url",
      description: "⚠ For Affiliates/members material prefer an uploaded file: a YouTube or Vimeo video can be watched and shared outside the Library. If it must be on YouTube, set it to “Unlisted”. / Para material exclusivo mejor un archivo subido: un video de YouTube o Vimeo se puede ver y compartir fuera de la Biblioteca. Si va en YouTube, que sea “No listado”.",
      validation: (rule) => rule.custom((url, ctx) => {
        const access = (ctx.document as { access?: string } | undefined)?.access;
        return url && access && access !== "public"
          ? { message: "Exclusive material with a YouTube/Vimeo link: anyone with the link can watch it. / Material exclusivo con enlace: quien tenga el enlace lo puede ver.", level: "warning" }
          : true;
      }),
    }),
    defineField({ name: "storagePath", title: "File sent from the website / Archivo enviado desde el sitio", type: "string", readOnly: true, hidden: ({ document }) => !document?.storagePath }),
    defineField({ name: "fileKind", title: "File type / Tipo de archivo", type: "string", readOnly: true, hidden: ({ document }) => !document?.fileKind }),
    defineField({ name: "reviewLink", title: "Open the file to review it / Abrir el archivo para revisarlo", type: "url", readOnly: true, hidden: ({ document }) => !document?.reviewLink }),
    defineField({ name: "publishedAt", title: "Published on / Publicado el", description: "Set by “Approve & publish”. Newer material is announced to visitors. / Lo pone “Aprobar y publicar”; lo más nuevo se anuncia a los visitantes.", type: "datetime" }),
    defineField({
      name: "sentBy", title: "Sent by / Enviado por",
      description: "Name only: the sender’s email arrives by email to whoever reviews the Library (it is not stored here because this content is public). / Solo el nombre; el correo llega por correo a quien revisa la Biblioteca.",
      type: "string", readOnly: true, hidden: ({ document }) => !document?.sentBy,
    }),
    defineField({ name: "memberId", title: "Member profile (website) / Ficha del miembro (sitio)", type: "string", readOnly: true, hidden: ({ document }) => !document?.memberId }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: {
    select: { title: "title.0.value", status: "status", access: "access" },
    prepare: ({ title, status, access }) => ({ title, subtitle: `${status === "pending" ? "⏳ " : status === "rejected" ? "✗ " : ""}${status ?? ""} · ${access ?? ""}` }),
  },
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
    // Antes se guardaba aquí el correo de quien subía la foto; ya no (el contenido de Sanity es público). Queda en audit_log.
    defineField({ name: "uploadedBy", title: "Uploaded by (old field) / Subida por (campo anterior)", type: "string", readOnly: true, hidden: ({ document }) => !document?.uploadedBy }),
  ],
  preview: { select: { title: "organization", subtitle: "status", media: "image" } },
});
