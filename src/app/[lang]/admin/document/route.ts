import { NextResponse, type NextRequest } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { BUCKET } from "@/lib/members/kit";

// Descarga de un certificado o una factura guardados en el almacenamiento privado. Solo para el panel (quien tiene rol).
export async function GET(req: NextRequest) {
  const viewer = await getViewer();
  if (!isStaff(viewer)) return new NextResponse("Not allowed", { status: 403 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const db = adminDb();
  const { data: doc } = await db.from("documents").select("kind, storage_path, number, year, members(name)").eq("id", id).maybeSingle();
  if (!doc) return new NextResponse("Not found", { status: 404 });
  const { data, error } = await db.storage.from(BUCKET).download(doc.storage_path);
  if (error || !data) return new NextResponse("Not found", { status: 404 });
  const name = (doc.members as unknown as { name: string } | null)?.name ?? "member";
  const label = doc.kind === "invoice" ? `ICF Invoice ${doc.year}-${String(doc.number).padStart(4, "0")} ${name}` : `ICF Certificate ${name}`;
  return new NextResponse(await data.arrayBuffer(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(label)}.pdf`,
      "Cache-Control": "private, no-store",
    },
  });
}
