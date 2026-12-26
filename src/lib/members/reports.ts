import "server-only";
import ExcelJS from "exceljs";
import { adminDb } from "@/lib/supabase/admin";
import { countryName } from "@/lib/countries";
import { FUNDS, TYPE_LABEL, paidWith } from "./welcome";

// Reportes del panel en Excel, en inglés (entregables de la ICF). Rango de fechas por fecha de pago, ambos días incluidos.

type Row = {
  id: string; provider: string; status: string; amount: number | null; donation_amount: number; bowker_amount: number;
  currency: string; collected_by: string | null; provider_ref: string | null; note: string | null; paid_at: string | null;
  membership_periods: { start_date: string | null; expiry_date: string; duration_years: number | null; kind: string; source: string;
    member_id: string; members: { name: string; country: string | null } | null }[];
  people: { full_name: string | null; email: string; country: string | null } | null; // donativos sin membresía (Affiliates)
};

async function paymentsBetween(from: string, to: string) {
  const db = adminDb();
  const end = new Date(`${to}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  const rows: Row[] = [];
  for (let page = 0; ; page++) {
    const { data, error } = await db.from("payments")
      .select("id, provider, status, amount, donation_amount, bowker_amount, currency, collected_by, provider_ref, note, paid_at, membership_periods(start_date, expiry_date, duration_years, kind, source, member_id, members(name, country)), people(full_name, email, country)")
      .eq("status", "paid").gte("paid_at", `${from}T00:00:00Z`).lt("paid_at", end.toISOString())
      .order("paid_at", { ascending: true }).range(page * 1000, page * 1000 + 999);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as unknown as Row[]));
    if ((data ?? []).length < 1000) break;
  }
  // Correo del contacto principal de cada miembro.
  const ids = [...new Set(rows.flatMap((r) => r.membership_periods.map((p) => p.member_id)))];
  const contact = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await db.from("member_contacts").select("member_id, is_primary, people(email)").in("member_id", ids.slice(i, i + 200));
    for (const c of (data ?? []).sort((a, b) => Number(a.is_primary) - Number(b.is_primary))) {
      contact.set(c.member_id, (c.people as unknown as { email: string }).email);
    }
  }
  return rows.map((r) => {
    const p = r.membership_periods[0];
    const person = r.people ? { name: r.people.full_name || r.people.email, country: r.people.country } : null;
    return { ...r, period: p, member: p?.members ?? person, email: p ? contact.get(p.member_id) ?? "" : r.people?.email ?? "" };
  });
}

const date = (iso: string | null | undefined) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00Z`) : null);

function sheet(wb: ExcelJS.Workbook, name: string, title: string, columns: { header: string; key: string; width: number; money?: boolean; date?: boolean }[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 3 }] });
  ws.getCell("A1").value = title;
  ws.getCell("A1").font = { bold: true, size: 14, color: { argb: "FF00483A" } };
  ws.columns = columns.map((c) => ({ key: c.key, width: c.width }));
  const header = ws.getRow(3);
  columns.forEach((c, i) => {
    const cell = header.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF00483A" } };
    cell.alignment = { vertical: "middle", wrapText: true };
    if (c.money) ws.getColumn(i + 1).numFmt = "#,##0.00";
    if (c.date) ws.getColumn(i + 1).numFmt = "dd/mm/yyyy";
  });
  header.height = 30;
  return ws;
}

function totals(ws: ExcelJS.Worksheet, firstData: number, columns: string[]) {
  const last = ws.rowCount;
  const row = ws.addRow({});
  row.getCell(1).value = "Total";
  row.font = { bold: true };
  for (const key of columns) {
    const col = ws.getColumn(key);
    const letter = col.letter;
    row.getCell(col.number).value = last >= firstData ? { formula: `SUM(${letter}${firstData}:${letter}${last})` } : 0;
  }
}

export async function paymentsReport(from: string, to: string) {
  const rows = await paymentsBetween(from, to);
  const wb = new ExcelJS.Workbook();
  wb.creator = "icfconnect.net";
  const ws = sheet(wb, "Membership payments", `ICF membership payments · ${from} to ${to}`, [
    { header: "Payment date", key: "paid", width: 13, date: true },
    { header: "Member", key: "member", width: 34 },
    { header: "Membership type", key: "type", width: 22 },
    { header: "Country", key: "country", width: 16 },
    { header: "Main contact email", key: "email", width: 30 },
    { header: "New or renewal", key: "source", width: 13 },
    { header: "Period start", key: "start", width: 13, date: true },
    { header: "Period end", key: "end", width: 13, date: true },
    { header: "How it was paid", key: "how", width: 26 },
    { header: "Note", key: "note", width: 26 },
    { header: "Currency", key: "currency", width: 9 },
    { header: "Membership fee", key: "fee", width: 14, money: true },
    { header: "Butterfly Fund", key: "butterfly", width: 14, money: true },
    { header: "Bowker Fund", key: "bowker", width: 14, money: true },
    { header: "Total paid", key: "total", width: 14, money: true },
  ]);
  for (const r of rows) {
    const fee = Number(r.amount ?? 0), b = Number(r.donation_amount ?? 0), w = Number(r.bowker_amount ?? 0);
    ws.addRow({
      paid: date(r.paid_at), member: r.member?.name ?? "", type: TYPE_LABEL[r.period?.kind ?? ""] ?? "",
      country: countryName(r.member?.country, "en"), email: r.email,
      source: r.period?.source === "renewal" ? "Renewal" : r.period?.source === "import" ? "Imported" : "New / panel",
      start: date(r.period?.start_date), end: date(r.period?.expiry_date), how: paidWith(r), note: r.note ?? "",
      currency: r.currency, fee, butterfly: b, bowker: w, total: fee + b + w,
    });
  }
  totals(ws, 4, ["fee", "butterfly", "bowker", "total"]);
  ws.addRow({});
  ws.addRow({ paid: null, member: "Amounts are in the currency of each row. Membership fee excludes donations." }).font = { italic: true, color: { argb: "FF666666" } };
  return wb.xlsx.writeBuffer();
}

export async function donationsReport(from: string, to: string) {
  const rows = await paymentsBetween(from, to);
  const wb = new ExcelJS.Workbook();
  wb.creator = "icfconnect.net";
  const ws = sheet(wb, "Donations", `ICF donations · ${from} to ${to}`, [
    { header: "Date", key: "paid", width: 13, date: true },
    { header: "Fund", key: "fund", width: 36 },
    { header: "Donor (member)", key: "member", width: 34 },
    { header: "Country", key: "country", width: 16 },
    { header: "Contact email", key: "email", width: 30 },
    { header: "How it was paid", key: "how", width: 26 },
    { header: "Currency", key: "currency", width: 9 },
    { header: "Amount", key: "amount", width: 14, money: true },
  ]);
  const sums = new Map<string, number>();
  for (const r of rows) {
    for (const [fund, amount] of [[FUNDS.butterfly, Number(r.donation_amount ?? 0)], [FUNDS.bowker, Number(r.bowker_amount ?? 0)]] as const) {
      if (amount <= 0) continue;
      ws.addRow({
        paid: date(r.paid_at), fund, member: r.member?.name ?? "", country: countryName(r.member?.country, "en"), email: r.email,
        how: paidWith(r), currency: r.currency, amount,
      });
      sums.set(`${fund}|${r.currency}`, (sums.get(`${fund}|${r.currency}`) ?? 0) + amount);
    }
  }
  totals(ws, 4, ["amount"]);
  ws.addRow({});
  const head = ws.addRow({ paid: null, fund: "Total by fund" });
  head.font = { bold: true };
  for (const [k, v] of [...sums].sort()) {
    const [fund, currency] = k.split("|");
    ws.addRow({ fund, currency, amount: v });
  }
  return wb.xlsx.writeBuffer();
}
