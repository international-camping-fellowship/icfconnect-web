"use client";

import { useState } from "react";
import { useClient, type DocumentActionComponent } from "sanity";
import { apiVersion, projectId } from "../env";
import { applyTranslations, buildPlan, type Lang } from "./segments";

// Botón "Translate / Traducir" en el menú de publicar de cada documento.
// Llena con traducción automática (DeepL, o Claude si se configura) los idiomas que están vacíos y deja el resultado como BORRADOR:
// la persona revisa y luego pulsa "Publish". No cambia los idiomas que ya tienen texto.

const NAMES: Record<Lang, string> = { en: "English", es: "Español", ru: "Русский", zh: "中文" };

const ERRORS: Record<string, string> = {
  "missing-key": "La traducción automática todavía no está activada (falta la llave de DeepL en Vercel). / Automatic translation is not set up yet.",
  "invalid-key": "La llave de traducción guardada en Vercel no es válida. / The translation key saved in Vercel is not valid.",
  unauthorized: "Tu sesión del panel expiró. Sal y vuelve a entrar. / Your session expired. Log out and in again.",
  "too-long": "El texto es demasiado largo para traducirlo de una vez. / The text is too long to translate at once.",
  quota: "Se acabó la traducción gratuita de este mes (500,000 caracteres de DeepL). Se renueva el próximo mes. / The free monthly translation quota is used up.",
  busy: "El servicio de traducción está ocupado. Intenta de nuevo en un minuto. / The service is busy, try again in a minute.",
};

function getToken(client: ReturnType<typeof useClient>): string | undefined {
  const fromClient = client.config().token;
  if (fromClient) return fromClient;
  try {
    const stored = window.localStorage.getItem(`__studio_auth_token_${projectId}`);
    return stored ? (JSON.parse(stored) as { token?: string }).token : undefined;
  } catch {
    return undefined;
  }
}

/** Traduce los idiomas vacíos del documento y devuelve los campos para guardar (null si no falta ninguno). */
export async function translateMissing(client: ReturnType<typeof useClient>, doc: Record<string, unknown>) {
  const plan = buildPlan(doc);
  if (!plan) return null;
  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken(client) ?? ""}` },
    body: JSON.stringify({ source: plan.source, targets: plan.targets, segments: plan.segments }),
  });
  const data = (await res.json().catch(() => ({}))) as { translations?: Record<Lang, Record<string, string>>; error?: string };
  if (!res.ok || !data.translations) {
    throw new Error(ERRORS[data.error ?? ""] ?? "No se pudo traducir. Intenta de nuevo. / Translation failed, please try again.");
  }
  return applyTranslations(doc, plan, data.translations);
}

export const TranslateAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion });
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const doc = (props.draft ?? props.published) as Record<string, unknown> | null;
  const plan = doc ? buildPlan(doc) : null;

  return {
    label: status === "working" ? "Traduciendo… / Translating…" : "Traducir / Translate",
    title: plan
      ? `Traducir automáticamente desde ${NAMES[plan.source]} a: ${plan.targets.map((l) => NAMES[l]).join(", ")}`
      : "Todos los idiomas ya tienen texto / All languages are filled in",
    disabled: !plan || status === "working",
    onHandle: async () => {
      if (!doc || !plan) return;
      setStatus("working");
      setMessage(`Traduciendo a ${plan.targets.map((l) => NAMES[l]).join(", ")}. Puede tardar uno o dos minutos; no cierres esta página.`);
      try {
        const fields = (await translateMissing(client, doc))!;
        const draftId = `drafts.${props.id}`;
        const base = { ...(props.draft ?? props.published), _id: draftId, _type: props.type };
        delete (base as Record<string, unknown>)._rev;
        await client.transaction().createIfNotExists(base).patch(draftId, (p) => p.set(fields)).commit();
        setStatus("done");
        setMessage("Listo: revisa las pestañas de cada idioma y pulsa «Publish» cuando esté bien. / Done: review each language tab, then Publish.");
      } catch (e) {
        setStatus("error");
        setMessage(e instanceof Error ? e.message : String(e));
      }
    },
    dialog:
      status === "idle"
        ? null
        : {
            type: "dialog",
            header: status === "working" ? "Traduciendo… / Translating…" : status === "done" ? "Traducción lista / Translation ready" : "No se pudo traducir / Translation failed",
            content: <p style={{ margin: 0, lineHeight: 1.5 }}>{message}</p>,
            onClose: () => {
              if (status !== "working") { setStatus("idle"); props.onComplete(); }
            },
          },
  };
};
