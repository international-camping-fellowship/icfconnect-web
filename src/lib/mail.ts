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

// Cuentas que mandan correo. El ICDC sale de icdc@icfconnect.net con su propia contraseña de aplicación
// (ICDC_SMTP_USER e ICDC_SMTP_PASSWORD en Vercel). Mientras no existan, sale de membership@ con el nombre
// "ICF ICDC" y las respuestas van a icdc@.
export type MailAccount = "membership" | "icdc";
export const ICDC_ADDRESS = "icdc@icfconnect.net";

function credentials(account: MailAccount) {
  if (account === "icdc" && process.env.ICDC_SMTP_USER && process.env.ICDC_SMTP_PASSWORD) {
    return { user: process.env.ICDC_SMTP_USER, pass: process.env.ICDC_SMTP_PASSWORD, own: true };
  }
  return { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD, own: account === "membership" };
}

const transports = new Map<string, Transporter>();
function getTransport(account: MailAccount = "membership") {
  const { user, pass } = credentials(account);
  if (!user || !pass) throw new Error("Faltan SMTP_USER o SMTP_PASSWORD en Vercel");
  let t = transports.get(user);
  if (!t) {
    t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    transports.set(user, t);
  }
  return t;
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
  account?: MailAccount;
  attachments?: { filename: string; content: Buffer; contentType?: string; cid?: string }[];
};

/** Manda un correo; devuelve a dónde llegó de verdad (en pruebas, la dirección de prueba). */
export async function sendMail(m: Mail): Promise<{ deliveredTo: string }> {
  const { redirectTo } = mailConfig();
  const account = m.account ?? "membership";
  const { user, own } = credentials(account);
  let to = m.to;
  let subject = m.subject;
  if (!isProduction) {
    if (!redirectTo) throw new Error("Fuera de producción hace falta MAIL_REDIRECT_TO: no se manda nada");
    subject = `[PRUEBA → ${m.to}] ${m.subject}`;
    to = redirectTo;
  }
  await getTransport(account).sendMail({
    from: { name: m.fromName ?? (account === "icdc" ? "ICF ICDC" : "ICF Membership"), address: user! },
    replyTo: m.replyTo ?? (account === "icdc" && !own ? ICDC_ADDRESS : user),
    to,
    subject,
    html: m.html,
    attachments: m.attachments,
  });
  return { deliveredTo: to };
}
