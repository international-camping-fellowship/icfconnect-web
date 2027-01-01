import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publishableKey, supabaseConfigured, supabaseUrl } from "@/lib/supabase/config";
import { defaultLocale, isLocale, locales, type Locale } from "@/i18n/config";
import oldUrls from "@/content/redirects.json";
import { siteMap } from "@/content/site-map";

// Si alguien entra sin idioma en la dirección (por ejemplo "/"),
// lo mandamos a su idioma preferido según el navegador, o a inglés.
function preferredLocale(request: NextRequest): Locale {
  const header = request.headers.get("accept-language") ?? "";
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((entry) => entry.tag)
    .sort((a, b) => b.q - a.q);

  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}

// Quien entró con correo + código tiene cookies "sb-…" de Supabase. Las páginas no pueden escribir cookies,
// así que aquí se renueva la sesión cuando su llave de una hora caduca (ver src/lib/supabase/server.ts).
async function refreshSession(request: NextRequest) {
  if (!supabaseConfigured() || !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return;
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

// Direcciones del WordPress viejo (icfconnect.net) → su página nueva, con 301 para no perder buscadores ni enlaces.
// El mapa sale de scripts/generar-redirecciones.ts. Si no está exacta, prueba con su carpeta padre; los archivos de
// categorías, etiquetas, autores y el feed van a Noticias.
const OLD = oldUrls as Record<string, string>;
const NEW_TOP = new Set([...siteMap.map((s) => s.slug), "news", "member-list", "sign-in", "account", "admin"]);
function oldTarget(pathname: string): string | null {
  let p: string;
  try { p = decodeURIComponent(pathname).toLowerCase(); } catch { return null; }
  if (!p.endsWith("/")) p += "/";
  if (OLD[p]) return OLD[p];
  if (/^\/(category|tag|author|feed|page|comments)\//.test(p)) return "/news";
  const parts = p.split("/").filter(Boolean);
  // Enlaces del sitio nuevo sin idioma (p. ej. "/news/latest" en el texto de una página) no se tocan.
  if (NEW_TOP.has(parts[0])) return null;
  for (let n = parts.length - 1; n > 0; n--) {
    const t = OLD[`/${parts.slice(0, n).join("/")}/`];
    if (t) return t;
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return refreshSession(request);

  const url = request.nextUrl.clone();
  const old = pathname === "/" ? null : oldTarget(pathname);
  if (old) {
    url.pathname = `/${preferredLocale(request)}${old === "/" ? "" : old}`;
    url.search = "";
    return NextResponse.redirect(url, 301);
  }
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // No tocar archivos internos, la API, archivos con extensión (imágenes, favicon, etc.)
  // ni el panel editorial (/studio).
  matcher: ["/((?!_next|api|studio|.*\\..*).*)"],
};
