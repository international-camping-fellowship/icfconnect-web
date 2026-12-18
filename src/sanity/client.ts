import { createClient } from "next-sanity";
import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { apiVersion, dataset, projectId } from "./env";

// Solo lectura del contenido publicado (no usa ninguna llave secreta).
export const client = createClient({ projectId, dataset, apiVersion, useCdn: true, perspective: "published" });

const builder = createImageUrlBuilder({ projectId, dataset });
export const imageUrl = (source: SanityImageSource) => builder.image(source).auto("format");
