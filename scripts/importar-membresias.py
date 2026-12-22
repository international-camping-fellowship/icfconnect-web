#!/usr/bin/env python3
"""Carga una copia (Excel) de la hoja de membresías en la base de Supabase. Ver docs/miembros.md.

Uso:  python3 scripts/importar-membresias.py ARCHIVO.xlsx --reiniciar

- --reiniciar BORRA todos los datos de miembros de la base antes de cargar (solo para el staging / la migración final).
- El archivo tiene datos personales: nunca se guarda en el repositorio.
- Necesita SUPABASE_ACCESS_TOKEN (llave personal de Supabase) en el entorno.

Qué hace con cada hoja:
- Membership → una membresía por (nombre normalizado, país, tipo); cada fila es un periodo de esa membresía.
  El correo es una persona (una sola vez aunque aparezca en varias filas) y queda como contacto principal.
  "Payment Status" queda como nota del pago; las columnas de recordatorios pasan al registro de correos enviados.
- Affiliates → personas con estatus de Affiliate (gratis) desde su "Start Date".
- Logs, Analytics y Milestones no se cargan: el sistema nuevo los calcula.
- Los roles del panel (tabla roles) se conservan: se leen antes de borrar y se vuelven a poner.
"""
import datetime, json, os, re, sys, unicodedata, urllib.request, uuid

import openpyxl

PROJECT_REF = "nxhlmajlncgdgyppezdr"

COUNTRIES = {
    "Afghanistan": "AF", "Algeria": "DZ", "Argentina": "AR", "Armenia": "AM", "Australia": "AU", "Austria": "AT",
    "Azerbaijan": "AZ", "Bangladesh": "BD", "Belarus": "BY", "Belgium": "BE", "Benin": "BJ", "Bolivia": "BO",
    "Brazil": "BR", "Bulgaria": "BG", "Cambodia": "KH", "Cameroon": "CM", "Canada": "CA", "Chile": "CL", "China": "CN",
    "Colombia": "CO", "Costa Rica": "CR", "Croatia": "HR", "Cyprus": "CY", "Czech Republic": "CZ",
    "Democratic Republic of the Congo (Kinshasa)": "CD", "Denmark": "DK", "Dominican Republic": "DO",
    "East Timor (Timor-Leste)": "TL", "Ecuador": "EC", "Egypt": "EG", "Finland": "FI", "France": "FR", "Gambia": "GM",
    "Georgia": "GE", "Germany": "DE", "Ghana": "GH", "Great Britain": "GB", "Greece": "GR", "Guam": "GU",
    "Hong Kong": "HK", "Hong Kong SAR China": "HK", "Hungary": "HU", "Iceland": "IS", "India": "IN", "Indonesia": "ID",
    "Iran (Islamic Republic of)": "IR", "Ireland": "IE", "Israel": "IL", "Italy": "IT", "Jamaica": "JM", "Japan": "JP",
    "Jordan": "JO", "Kazakhstan": "KZ", "Kenya": "KE", "Korea": "KR", "Korea, Republic of (South Korea)": "KR",
    "Latvia": "LV", "Lebanon": "LB", "Liberia": "LR", "Libya": "LY", "Lithuania": "LT", "Macau": "MO",
    "Malaysia": "MY", "Mauritius": "MU", "Mexico": "MX", "Moldova": "MD", "Mongolia": "MN", "Montenegro": "ME",
    "Morocco": "MA", "Myanmar, Burma": "MM", "Nepal": "NP", "Netherlands": "NL", "New Zealand": "NZ", "Niger": "NE",
    "Nigeria": "NG", "Norway": "NO", "Pakistan": "PK", "Palestine": "PS", "Panama": "PA", "Papua New Guinea": "PG",
    "Peru": "PE", "Philippines": "PH", "Poland": "PL", "Portugal": "PT", "Puerto Rico": "PR", "Romania": "RO",
    "Russia": "RU", "Russian Federation": "RU", "Rwanda": "RW", "Saudi Arabia": "SA", "Serbia": "RS",
    "Sierra Leone": "SL", "Singapore": "SG", "Slovakia (Slovak Republic)": "SK", "Slovenia": "SI",
    "South Africa": "ZA", "Spain": "ES", "Sri Lanka": "LK", "Sweden": "SE", "Switzerland": "CH", "Taiwan": "TW",
    "Taiwan (Republic of China)": "TW", "Tajikistan": "TJ", "Thailand": "TH", "Togo": "TG", "Tunisia": "TN",
    "Turkey": "TR", "US Minor Outlying Islands": "UM", "Uganda": "UG", "Ukraine": "UA", "United Arab Emirates": "AE",
    "United Kingdom": "GB", "United States": "US", "United States of America (USA)": "US", "Uruguay": "UY",
    "Uzbekistan": "UZ", "Venezuela": "VE", "Vietnam": "VN", "Virgin Islands (British)": "VG", "Zambia": "ZM",
    "Zimbabwe": "ZW",
}
SPANISH = {"AR", "BO", "CL", "CO", "CR", "DO", "EC", "ES", "MX", "PA", "PE", "PR", "UY", "VE"}
RUSSIAN = {"RU", "BY", "KZ", "UZ", "TJ", "AM", "AZ", "MD", "KG"}
CHINESE = {"CN", "TW", "HK", "MO"}
KINDS = {"Camp Membership": "camp", "Association Membership": "association",
         "Business Affiliate": "business", "Individual Membership": "individual"}


def sql(query):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{PROJECT_REF}/database/query",
        data=json.dumps({"query": query}).encode(),
        headers={"Authorization": f"Bearer {os.environ['SUPABASE_ACCESS_TOKEN']}", "Content-Type": "application/json",
                 "User-Agent": "icfconnect-import"},
    )
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)


def insert(table, rows, chunk=400):
    for i in range(0, len(rows), chunk):
        payload = json.dumps(rows[i:i + chunk], default=str).replace("'", "''")
        cols = ", ".join(rows[0].keys())
        sql(f"insert into {table} ({cols}) select {cols} from jsonb_populate_recordset(null::{table}, '{payload}'::jsonb)")
    print(f"  {table}: {len(rows)}")


def country(v):
    s = str(v or "").replace("\u00ca", " ").replace("Ê", " ").strip()
    s = re.sub(r"\s+", " ", s)
    return COUNTRIES.get(s)


def lang_for(c):
    return "es" if c in SPANISH else "ru" if c in RUSSIAN else "zh" if c in CHINESE else "en"


def norm(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def day(v):
    if isinstance(v, datetime.datetime):
        return v.date().isoformat()
    if isinstance(v, datetime.date):
        return v.isoformat()
    return None


def year(v):
    if isinstance(v, (datetime.date, datetime.datetime)):
        return v.year
    m = re.search(r"(18|19|20)\d\d", str(v or ""))
    return int(m.group(0)) if m else None


def text(v):
    s = str(v).strip() if v is not None else ""
    return s or None


def main():
    if len(sys.argv) < 2 or "--reiniciar" not in sys.argv:
        sys.exit(__doc__)
    wb = openpyxl.load_workbook(sys.argv[1], data_only=True)

    def sheet(name):
        rows = list(wb[name].iter_rows(values_only=True))
        header = rows[0]
        idx = {}
        for i, h in enumerate(header):
            if h and h not in idx:
                idx[h] = i
        return idx, [(n + 2, r) for n, r in enumerate(rows[1:]) if any(c not in (None, "") for c in r)]

    people, members, contacts, periods, payments, emails = {}, {}, {}, [], [], []
    latest = {}  # member_id -> (vencimiento, person_id): el contacto del periodo más reciente queda como principal
    stats = {"sin_pais": set(), "sin_correo": 0}

    def person(email, name, c, row_ref):
        e = (email or "").strip().lower()
        if "@" not in e:
            return None
        p = people.get(e)
        if not p:
            p = people[e] = {"id": str(uuid.uuid4()), "email": e, "full_name": text(name), "country": c,
                             "language": lang_for(c), "affiliate_since": None, "do_not_email": False,
                             "legacy": {"rows": []}}
        if not p["full_name"] and text(name):
            p["full_name"] = text(name)
        p["legacy"]["rows"].append(row_ref)
        return p

    ix, rows = sheet("Membership")
    g = lambda r, c: r[ix[c]] if c in ix and ix[c] < len(r) else None
    for n, r in rows:
        kind = KINDS.get(text(g(r, "Membership Type")) or "")
        if not kind:
            continue
        c = country(g(r, "Country"))
        if not c and g(r, "Country"):
            stats["sin_pais"].add(str(g(r, "Country")))
        key = (norm(g(r, "Member")), c, kind)
        m = members.get(key)
        if not m:
            m = members[key] = {"id": str(uuid.uuid4()), "kind": kind, "name": text(g(r, "Member")) or "(sin nombre)",
                                "country": c, "website": text(g(r, "website")), "founding_year": year(g(r, "Founding Year")),
                                "phone": text(g(r, "Phone")), "do_not_email": False,
                                "other_icf_status": None, "legacy": {"rows": []}}
        m["legacy"]["rows"].append(f"Membership!{n}")
        for f, v in (("website", text(g(r, "website"))), ("founding_year", year(g(r, "Founding Year"))), ("phone", text(g(r, "Phone")))):
            if v and not m[f]:
                m[f] = v
        other = text(g(r, "Other ICF Status"))
        if other and other.lower() != "none":
            m["other_icf_status"] = other
        if str(g(r, "Do Not Email") or "").strip().upper() == "YES":
            m["do_not_email"] = True

        p = person(g(r, "Email"), g(r, "Contact Person"), c, f"Membership!{n}")
        if p:
            contacts[(m["id"], p["id"])] = True
            if str(g(r, "Do Not Email") or "").strip().upper() == "YES":
                p["do_not_email"] = True
            exp = day(g(r, "Expiry Date")) or ""
            if m["id"] not in latest or exp >= latest[m["id"]][0]:
                latest[m["id"]] = (exp, p["id"])
        else:
            stats["sin_correo"] += 1

        pay_note = text(g(r, "Payment Status"))
        pay_id = None
        if pay_note and pay_note.lower() != "n/a":
            pay_id = str(uuid.uuid4())
            provider = "stripe" if "stripe" in pay_note.lower() else "paypal" if "paypal" in pay_note.lower() \
                else "bank_transfer" if "transfer" in pay_note.lower() else "legacy"
            payments.append({"id": pay_id, "purpose": "membership", "provider": provider,
                             "status": "paid" if pay_note.lower().startswith("paid") else "pending",
                             "note": pay_note, "currency": "USD", "donation_amount": 0})
        expiry = day(g(r, "Expiry Date"))
        if not expiry:
            continue
        m_dur = re.match(r"\s*(\d+)", str(g(r, "Duration") or ""))
        dur = int(m_dur.group(1)) if m_dur else None
        period_id = str(uuid.uuid4())
        periods.append({"id": period_id, "member_id": m["id"], "kind": kind, "start_date": day(g(r, "Start Date")),
                        "expiry_date": expiry, "duration_years": dur, "source": "import", "payment_id": pay_id})

        # Recordatorios ya enviados (para no repetirlos)
        to = p["email"] if p else "(sin correo)"
        for kind_mail, col in (("reminder_30", "Reminder 30 Days"), ("reminder_15", "Reminder 15 Days"),
                               ("expired_1", "Renewal Email")):
            when = g(r, col)
            if isinstance(when, datetime.datetime):
                emails.append({"kind": kind_mail, "ref": expiry, "member_id": m["id"], "to_email": to,
                               "sent_at": when.isoformat(), "subject": "(hoja vieja)"})
        count = int(g(r, "Expired Reminder Count") or 0)
        last = g(r, "Last Expired Reminder")
        if count >= 2 and isinstance(last, datetime.datetime):
            emails.append({"kind": f"expired_{count}", "ref": expiry, "member_id": m["id"], "to_email": to,
                           "sent_at": last.isoformat(), "subject": "(hoja vieja)"})

    # El contacto del periodo que vence más tarde es el principal
    contact_rows = [{"member_id": mid, "person_id": pid, "is_primary": latest.get(mid, (None, None))[1] == pid}
                    for mid, pid in contacts]

    ix, rows = sheet("Affiliates")
    g = lambda r, c: r[ix[c]] if c in ix and ix[c] < len(r) else None
    for n, r in rows:
        c = country(g(r, "Country"))
        p = person(g(r, "Email"), g(r, "Full Name"), c, f"Affiliates!{n}")
        if p and str(g(r, "Do Not Email") or "").strip().upper() == "YES":
            p["do_not_email"] = True
        if p and str(g(r, "Status") or "").lower() == "active":
            p["affiliate_since"] = day(g(r, "Start Date")) or p["affiliate_since"]

    # Correos repetidos dentro de un mismo periodo (ref) se quedan con el último
    uniq = {}
    for e in emails:
        uniq[(e["member_id"], e["kind"], e["ref"])] = e
    emails = list(uniq.values())

    # Los roles del panel (quién administra) no vienen de la hoja: se guardan y se vuelven a poner después de cargar.
    saved_roles = sql("select p.email, p.full_name, r.role from roles r join people p on p.id = r.person_id")
    print("Borrando datos anteriores…")
    sql("truncate audit_log, email_log, documents, membership_periods, payments, member_contacts, contact_change_requests, "
        "association_reps, icdc_registrations, roles, members, people, membership_snapshots, invoice_counters restart identity cascade")
    print("Cargando…")
    insert("people", list(people.values()))
    insert("members", list(members.values()))
    insert("member_contacts", contact_rows)
    if payments:
        insert("payments", payments)
    insert("membership_periods", periods)
    if emails:
        insert("email_log", emails)
    for r in saved_roles:
        e = r["email"].lower()
        if e not in people:
            people[e] = {"id": str(uuid.uuid4()), "email": e, "full_name": r["full_name"]}
            insert("people", [{"id": people[e]["id"], "email": e, "full_name": r["full_name"]}])
        sql(f"insert into roles (person_id, role) values ('{people[e]['id']}', '{r['role']}') on conflict do nothing")
    if saved_roles:
        print(f"  roles conservados: {len(saved_roles)}")
    # Las fotos trimestrales usan los identificadores de los miembros: se rehacen con los datos recién cargados.
    sql("select mark_prospects()")  # los que nunca fueron socios (ver migración 0006)
    sql("select backfill_membership_snapshots()")
    sql("insert into audit_log (actor_label, action, details) values ('importación', 'import', "
        f"'{json.dumps({'archivo': os.path.basename(sys.argv[1]), 'personas': len(people), 'membresias': len(members), 'periodos': len(periods)})}')")
    print(f"Listo. Filas sin correo: {stats['sin_correo']}. Países sin código: {sorted(stats['sin_pais']) or 'ninguno'}")


if __name__ == "__main__":
    main()
