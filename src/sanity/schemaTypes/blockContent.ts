import { defineArrayMember, defineType } from "sanity";

// Texto con formato (títulos, listas, enlaces, imágenes) para páginas y noticias.
export const blockContent = defineType({
  name: "blockContent",
  title: "Text",
  type: "array",
  of: [
    defineArrayMember({
      type: "block",
      styles: [
        { title: "Normal", value: "normal" },
        { title: "Heading", value: "h2" },
        { title: "Subheading", value: "h3" },
        { title: "Quote", value: "blockquote" },
      ],
      // Enlaces: una dirección completa (https://…) o una página de este sitio empezando con "/" (por ejemplo /membership/join).
      marks: {
        annotations: [
          {
            name: "link", type: "object", title: "Link",
            fields: [{
              name: "href", type: "url", title: "Link / Enlace",
              description: "A full address (https://…) or a page of this site starting with / (for example /membership/join)",
              validation: (rule) => rule.uri({ allowRelative: true, scheme: ["http", "https", "mailto", "tel"] }),
            }],
          },
        ],
      },
    }),
    defineArrayMember({ type: "image", options: { hotspot: true }, fields: [{ name: "alt", type: "string", title: "Description (for accessibility)" }] }),
  ],
});
