import { getLibraryFile } from "@/sanity/library";
import { canSee } from "@/lib/library/access";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { adminDb } from "@/lib/supabase/admin";
import { LIBRARY_BUCKET } from "@/lib/library/upload";

// Abre el archivo de un material de la Biblioteca, revisando antes quién lo pide:
//  - aprobado: según "Quién lo puede ver" (lib/library/access.ts);
//  - por revisar: solo el personal de la ICF (es el enlace "Abrir el archivo para revisarlo" del panel).
// Los archivos que mandan los miembros están en un bucket privado: se responde con un enlace firmado de 1 hora
// (alcanza para ver un video completo) y nunca con la dirección permanente.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getLibraryFile(id);
  if (!item || item.status === "rejected") return new Response("Not found", { status: 404 });
  const viewer = await getViewer();
  const approved = (item.status ?? "approved") === "approved";
  const allowed = approved ? canSee({ access: item.access ?? "public", membershipTypes: item.membershipTypes }, viewer) : isStaff(viewer);
  if (!allowed) {
    // Sin sesión: a entrar; con sesión pero sin permiso: aviso corto.
    if (!viewer) return Response.redirect(new URL("/sign-in", _req.url), 303);
    return new Response("This material is not available for your membership type.", { status: 403 });
  }
  if (item.storagePath) {
    const { data, error } = await adminDb().storage.from(LIBRARY_BUCKET).createSignedUrl(item.storagePath, 3600);
    if (error || !data) return new Response("File not found", { status: 404 });
    return Response.redirect(data.signedUrl, 302);
  }
  if (item.file?.url) return Response.redirect(item.file.url, 302);
  return new Response("Not found", { status: 404 });
}
