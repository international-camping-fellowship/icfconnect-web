"use client";

import { useState } from "react";
import { useClient, type DocumentActionComponent } from "sanity";
import { apiVersion } from "../env";

// Botón "Approve & publish / Aprobar y publicar" en la Biblioteca y en las fotos de la Galería: pone el estado en
// "Aprobado" y publica en un solo paso; en la Biblioteca pone además la fecha de publicación (la que usa el sitio
// para avisar a los visitantes que hay material nuevo). Si hay cambios sin publicar, se publican junto con eso.
export const ApproveAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion });
  const [busy, setBusy] = useState(false);
  const doc = (props.draft ?? props.published) as ({ _id: string; status?: string; publishedAt?: string } & Record<string, unknown>) | null;
  if (!doc || (doc.status === "approved" && !props.draft)) return null;

  return {
    label: busy ? "Publishing… / Publicando…" : "Approve & publish / Aprobar y publicar",
    tone: "positive",
    disabled: busy,
    onHandle: async () => {
      setBusy(true);
      const set: Record<string, string> = { status: "approved" };
      if (props.type === "libraryResource" && !doc.publishedAt) set.publishedAt = new Date().toISOString();
      try {
        if (props.draft) {
          const { _id, _rev, _updatedAt, _createdAt, ...rest } = props.draft as Record<string, unknown>;
          void _id; void _rev; void _updatedAt; void _createdAt;
          await client.transaction()
            .createOrReplace({ ...rest, ...set, _id: props.id, _type: props.type })
            .delete(`drafts.${props.id}`)
            .commit();
        } else {
          await client.patch(props.id).set(set).commit();
        }
      } finally {
        setBusy(false);
        props.onComplete();
      }
    },
  };
};
