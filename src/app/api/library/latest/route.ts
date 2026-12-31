import { getLibrary } from "@/sanity/library";
import { isLocale } from "@/i18n/config";

// Lo más reciente de la Biblioteca, para el aviso de "material nuevo" (components/library/LibraryNews.tsx).
// Solo fechas y títulos: los títulos de lo exclusivo también se anuncian (invitan a entrar o unirse), nunca el archivo.
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang") ?? "en";
  const items = await getLibrary(isLocale(lang) ? lang : "en");
  return Response.json(
    items.slice(0, 30).map((i) => ({ id: i.id, date: i.date, title: i.title, kind: i.kind, access: i.access })),
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } },
  );
}
