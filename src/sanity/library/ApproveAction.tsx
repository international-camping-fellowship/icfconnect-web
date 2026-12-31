"use client";

import { useState } from "react";
import { useClient, type DocumentActionComponent } from "sanity";
import { apiVersion } from "../env";
import { translateMissing } from "../translate/TranslateAction";

// Botón "Approve & publish / Aprobar y publicar" en la Biblioteca y en las fotos de la Galería: pone el estado en
// "Aprobado" y publica en un solo paso; en la Biblioteca pone además la fecha de publicación (la que usa el sitio
// para avisar a los visitantes que hay material nuevo). Si hay cambios sin publicar, se publican junto con eso.
// Antes de publicar traduce automáticamente (DeepL) los idiomas que estén vacíos, para que salga en los 4 idiomas
// (pedido por Pablo, 31/12/2026). Si la traducción falla (p. ej. se acabó la cuota del mes), publica igual y avisa.
export const ApproveAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion });
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState("");
  const doc = (props.draft ?? props.published) as ({ _id: string; status?: string; publishedAt?: string } & Record<string, unknown>) | null;
  if (!warning && (!doc || (doc.status === "approved" && !props.draft))) return null;
  if (!doc) return null;

  return {
    label: busy ? "Translating & publishing… / Traduciendo y publicando…" : "Approve & publish / Aprobar y publicar",
    tone: "positive",
    disabled: busy,
    onHandle: async () => {
      setBusy(true);
      const set: Record<string, string> = { status: "approved" };
      if (props.type === "libraryResource" && !doc.publishedAt) set.publishedAt = new Date().toISOString();
      let translated: Record<string, unknown> = {};
      let problem = "";
      try {
        translated = (await translateMissing(client, doc)) ?? {};
      } catch (e) {
        problem = e instanceof Error ? e.message : String(e);
      }
      try {
        if (props.draft) {
          const { _id, _rev, _updatedAt, _createdAt, ...rest } = props.draft as Record<string, unknown>;
          void _id; void _rev; void _updatedAt; void _createdAt;
          await client.transaction()
            .createOrReplace({ ...rest, ...translated, ...set, _id: props.id, _type: props.type })
            .delete(`drafts.${props.id}`)
            .commit();
        } else {
          await client.patch(props.id).set({ ...translated, ...set }).commit();
        }
      } finally {
        setBusy(false);
        if (problem) setWarning(problem);
        else props.onComplete();
      }
    },
    dialog: warning
      ? {
          type: "dialog",
          header: "Published without translations / Publicado sin traducciones",
          content: <p style={{ margin: 0, lineHeight: 1.5 }}>{warning} — Puedes pulsar «Traducir / Translate» más tarde. / You can use “Translate” later.</p>,
          onClose: () => { setWarning(""); props.onComplete(); },
        }
      : null,
  };
};
