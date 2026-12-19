// Corre SQL en la base de Supabase del proyecto con la API de administración (solo para Claude o una persona técnica).
//
// Uso:
//   node scripts/supabase-sql.ts supabase/migrations/0001_miembros.sql   Aplica un archivo
//   node scripts/supabase-sql.ts -e "select count(*) from people"         Corre una consulta
//
// Necesita la variable SUPABASE_ACCESS_TOKEN (llave personal de supabase.com/dashboard/account/tokens),
// guardada en el entorno de Claude, nunca en el repositorio. En la sesión de Claude, Node necesita NODE_USE_ENV_PROXY=1.

import { readFileSync } from "node:fs";

export const PROJECT_REF = "nxhlmajlncgdgyppezdr";

export async function sql<T = Record<string, unknown>>(query: string): Promise<T[]> {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) throw new Error("Falta SUPABASE_ACCESS_TOKEN (ver docs/miembros.md)");
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${text.slice(0, 500)}`);
  return JSON.parse(text) as T[];
}

if (process.argv[1]?.endsWith("supabase-sql.ts")) {
  const args = process.argv.slice(2);
  const query = args[0] === "-e" ? args[1] : readFileSync(args[0], "utf8");
  const rows = await sql(query);
  console.log(JSON.stringify(rows, null, 1));
}
