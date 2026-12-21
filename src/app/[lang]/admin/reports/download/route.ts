import { NextResponse, type NextRequest } from "next/server";
import { getViewer, isStaff } from "@/lib/members/viewer";
import { donationsReport, paymentsReport } from "@/lib/members/reports";

// Descarga de los reportes del panel (Excel). Solo quien tiene un rol en el panel.
export async function GET(req: NextRequest) {
  const viewer = await getViewer();
  if (!isStaff(viewer)) return new NextResponse("Not allowed", { status: 403 });
  const q = req.nextUrl.searchParams;
  const from = q.get("from") ?? "", to = q.get("to") ?? "", type = q.get("type");
  const valid = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
  if (!valid(from) || !valid(to) || from > to || (type !== "payments" && type !== "donations")) {
    return new NextResponse("Invalid dates", { status: 400 });
  }
  const buffer = type === "payments" ? await paymentsReport(from, to) : await donationsReport(from, to);
  const name = `ICF ${type === "payments" ? "membership payments" : "donations"} ${from} to ${to}.xlsx`;
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
