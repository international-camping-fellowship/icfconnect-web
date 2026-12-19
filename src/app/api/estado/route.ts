import { mailConfig, verifyMail, isProduction } from "@/lib/mail";

// Revisión rápida de la configuración en Vercel: dice si cada ajuste existe, nunca su valor.
export async function GET() {
  const mail = mailConfig();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let supabase: string = "falta NEXT_PUBLIC_SUPABASE_URL";
  if (supabaseUrl && process.env.SUPABASE_SECRET_KEY) {
    const res = await fetch(`${supabaseUrl.replace(/\/rest\/v1\/?$/, "")}/auth/v1/settings`, {
      headers: { apikey: process.env.SUPABASE_SECRET_KEY },
      cache: "no-store",
    }).catch((e: Error) => ({ ok: false, status: e.message }) as const);
    supabase = res.ok ? "ok" : `error (${res.status})`;
  }
  return Response.json({
    produccion: isProduction,
    supabase: {
      url: Boolean(supabaseUrl),
      urlTermina: supabaseUrl ? supabaseUrl.slice(-25) : null,
      llavePublica: Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
      llaveSecreta: Boolean(process.env.SUPABASE_SECRET_KEY),
      conexion: supabase,
    },
    correo: {
      usuario: mail.user ?? null,
      contrasena: mail.hasPassword,
      desvioDePrueba: mail.redirectTo ?? null,
      gmailAceptaLaContrasena: mail.user && mail.hasPassword ? await verifyMail() : "faltan datos",
    },
  });
}
