import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { publishableKey, supabaseUrl } from "./config";

// Cliente con la llave PÚBLICA y la sesión de la persona (cookies). Solo sirve para entrar, salir y saber quién es:
// las tablas de miembros no se pueden leer con esta llave.
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Desde una página no se pueden escribir cookies; el proxy (src/proxy.ts) renueva la sesión.
        }
      },
    },
  });
}
