// Ajusta Supabase Auth para el acceso con correo + código (ver docs/arquitectura.md, "Acceso a zonas privadas").
//
// Uso:  NODE_USE_ENV_PROXY=1 node scripts/supabase-auth.ts          Muestra los ajustes actuales
//       NODE_USE_ENV_PROXY=1 node scripts/supabase-auth.ts --aplicar Los cambia
//
// Necesita SUPABASE_ACCESS_TOKEN (igual que scripts/supabase-sql.ts) y la migración 0002_acceso.sql ya aplicada.

import { PROJECT_REF } from "./supabase-sql.ts";

const WANTED = {
  // Nadie crea cuentas por su cuenta: el sitio las crea solo para correos que están en la base de miembros.
  disable_signup: true,
  // Supabase no manda correos: los manda el sitio (con el desvío de prueba fuera de producción).
  hook_send_email_enabled: true,
  hook_send_email_uri: "pg-functions://postgres/public/hook_send_email_noop",
  // Código de 6 dígitos, válido 10 minutos.
  mailer_otp_length: 6,
  mailer_otp_exp: 600,
};

const url = `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`;
const headers = { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" };

if (process.argv.includes("--aplicar")) {
  const res = await fetch(url, { method: "PATCH", headers, body: JSON.stringify(WANTED) });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 500)}`);
}
const current = (await (await fetch(url, { headers })).json()) as Record<string, unknown>;
for (const key of Object.keys(WANTED)) console.log(key, "=", current[key]);
