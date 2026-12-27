import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { adminDb } from "@/lib/supabase/admin";
import { countryName } from "@/lib/countries";
import { canManageIcdcEvent, getViewer, isIcdcStaff } from "@/lib/members/viewer";
import { membershipsOf, type Reference } from "@/lib/icdc/data";

// Lista de inscritos en Excel (en inglés): de un taller (icdc@ o su organizador) o de todos (icdc@).
export async function GET(req: NextRequest) {
  const viewer = await getViewer();
  const eventId = req.nextUrl.searchParams.get("event");
  const allowed = eventId ? canManageIcdcEvent(viewer, eventId) : isIcdcStaff(viewer) || Boolean(viewer?.icdcEvents.length);
  if (!viewer || !allowed) return new NextResponse("Not allowed", { status: 403 });
  let q = adminDb().from("icdc_registrations")
    .select("status, created_at, organization, position, experience_years, references_list, certificate_no, person_id, people(full_name, email, phone, country), icdc_events(title, kind, start_date), icdc_levels(name)")
    .order("created_at");
  if (eventId) q = q.eq("event_id", eventId);
  else if (!isIcdcStaff(viewer)) q = q.in("event_id", viewer.icdcEvents);
  const { data, error } = await q;
  if (error) return new NextResponse(error.message, { status: 500 });
  type Row = { status: string; created_at: string; organization: string | null; position: string | null; experience_years: number | null;
    references_list: Reference[]; certificate_no: string | null; person_id: string;
    people: { full_name: string | null; email: string; phone: string | null; country: string | null };
    icdc_events: { title: string; kind: string; start_date: string | null }; icdc_levels: { name: string } | null };
  const rows = (data ?? []) as unknown as Row[];
  const ms = await membershipsOf([...new Set(rows.map((r) => r.person_id))]);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Registrations", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Workshop", key: "event", width: 28 }, { header: "Course", key: "kind", width: 16 }, { header: "Status", key: "status", width: 14 },
    { header: "Name", key: "name", width: 26 }, { header: "Email", key: "email", width: 30 }, { header: "Phone", key: "phone", width: 16 },
    { header: "Country", key: "country", width: 16 }, { header: "Organization", key: "org", width: 26 }, { header: "Position", key: "pos", width: 20 },
    { header: "Years in camping", key: "years", width: 10 }, { header: "ICF membership", key: "member", width: 24 },
    { header: "Reference 1", key: "ref1", width: 40 }, { header: "Reference 2", key: "ref2", width: 40 },
    { header: "Certificate No.", key: "cert", width: 16 }, { header: "Trainer level", key: "level", width: 18 }, { header: "Registered", key: "at", width: 12 },
  ];
  const ref = (r?: Reference) => (r ? [r.name, r.relationship, r.email, r.phone].filter(Boolean).join(" · ") : "");
  for (const r of rows) {
    ws.addRow({
      event: r.icdc_events.title, kind: r.icdc_events.kind === "ttt" ? "Train the Trainers" : "ICDC", status: r.status.replace("_", " "),
      name: r.people.full_name, email: r.people.email, phone: r.people.phone, country: countryName(r.people.country, "en"),
      org: r.organization, pos: r.position, years: r.experience_years, member: (ms.get(r.person_id) ?? []).join(", "),
      ref1: ref(r.references_list[0]), ref2: ref(r.references_list[1]), cert: r.certificate_no, level: r.icdc_levels?.name,
      at: new Date(r.created_at),
    });
  }
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF00483A" } };
  ws.getColumn("at").numFmt = "dd/mm/yyyy";
  const name = `ICF ICDC registrations${eventId && rows[0] ? ` – ${rows[0].icdc_events.title}` : ""}.xlsx`;
  return new NextResponse((await wb.xlsx.writeBuffer()) as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
