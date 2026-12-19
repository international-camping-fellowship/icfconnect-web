import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publishableKey, supabaseConfigured, supabaseUrl } from "@/lib/supabase/config";
import { defaultLocale, isLocale, locales, type Locale } from "@/i18n/config";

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

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return refreshSession(request);

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // No tocar archivos internos, la API, archivos con extensión (imágenes, favicon, etc.)
  // ni el panel editorial (/studio).
  matcher: ["/((?!_next|api|studio|.*\\..*).*)"],
};
