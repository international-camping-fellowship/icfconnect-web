import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

// Cliente con la llave SECRETA: lee y escribe las tablas de miembros saltándose RLS.
// Solo se usa en el servidor, y siempre después de comprobar quién es la persona y qué puede ver.
let client: SupabaseClient | null = null;

export function adminDb(): SupabaseClient {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Falta SUPABASE_SECRET_KEY");
  client ??= createClient(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
