import { NextResponse, type NextRequest } from "next/server";
import { canManageIcdcEvent, getViewer } from "@/lib/members/viewer";
import { getRegistration } from "@/lib/icdc/data";
import { certificateFiles } from "@/lib/icdc/mail";
import { adminDb } from "@/lib/supabase/admin";

// Certificado ICDC en PDF: para el panel (icdc@ u organizador) y para la propia persona ("Mi información").
export async function GET(req: NextRequest) {
  const viewer = await getViewer();
  const reg = await getRegistration(req.nextUrl.searchParams.get("reg") ?? "");
  if (!viewer || !reg || !reg.certificate_no) return new NextResponse("Not found", { status: 404 });
  if (reg.person_id !== viewer.person.id && !canManageIcdcEvent(viewer, reg.event_id)) return new NextResponse("Not allowed", { status: 403 });
  let level: string | null = null;
  if (reg.level_id) level = (await adminDb().from("icdc_levels").select("name").eq("id", reg.level_id).single()).data?.name ?? null;
  const files = await certificateFiles(reg, level);
  const want = req.nextUrl.searchParams.get("lang");
  const file = files.find((f) => want && f.filename.endsWith(`-${want.toUpperCase()}.pdf`)) ?? files[0];
  return new NextResponse(new Uint8Array(file.content), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${file.filename}"`, "Cache-Control": "private, no-store" },
  });
}
