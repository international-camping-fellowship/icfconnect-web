import nodemailer, { type Transporter } from "nodemailer";

// Correo del sistema: sale de membership@icfconnect.net por el SMTP de Google Workspace
// (contraseña de aplicación en Vercel: SMTP_USER y SMTP_PASSWORD).
//
// Seguridad para pruebas: fuera de producción, TODO correo se desvía a MAIL_REDIRECT_TO y el asunto dice a quién iba.
// Si no es producción y no hay MAIL_REDIRECT_TO, no se manda nada.

export const isProduction = process.env.SITE_IS_PRODUCTION === "true";

export function mailConfig() {
  return {
    user: process.env.SMTP_USER,
    hasPassword: Boolean(process.env.SMTP_PASSWORD),
    redirectTo: process.env.MAIL_REDIRECT_TO,
  };
}

let transport: Transporter | null = null;
function getTransport() {
  const { user } = mailConfig();
  if (!user || !process.env.SMTP_PASSWORD) throw new Error("Faltan SMTP_USER o SMTP_PASSWORD en Vercel");
  transport ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass: process.env.SMTP_PASSWORD },
  });
  return transport;
}

/** Comprueba que Gmail acepte el usuario y la contraseña (no manda nada). */
export async function verifyMail(): Promise<true | string> {
  try {
    await getTransport().verify();
    return true;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

export type Mail = {
  to: string;
  subject: string;
  html: string;
  fromName?: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer; contentType?: string; cid?: string }[];
};

/** Manda un correo; devuelve a dónde llegó de verdad (en pruebas, la dirección de prueba). */
export async function sendMail(m: Mail): Promise<{ deliveredTo: string }> {
  const { user, redirectTo } = mailConfig();
  let to = m.to;
  let subject = m.subject;
  if (!isProduction) {
    if (!redirectTo) throw new Error("Fuera de producción hace falta MAIL_REDIRECT_TO: no se manda nada");
    subject = `[PRUEBA → ${m.to}] ${m.subject}`;
    to = redirectTo;
  }
  await getTransport().sendMail({
    from: { name: m.fromName ?? "ICF Membership", address: user! },
    replyTo: m.replyTo ?? user,
    to,
    subject,
    html: m.html,
    attachments: m.attachments,
  });
  return { deliveredTo: to };
}
