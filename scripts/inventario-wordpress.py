#!/usr/bin/env python3
"""Inventario del WordPress actual (icfconnect.net).

Lee la API pública del WordPress (no necesita contraseña) y genera:
  docs/inventario/contenido.csv  -> cada página y entrada, con su URL y una propuesta (migrar / archivar / eliminar)
  docs/inventario/medios.csv     -> resumen de archivos (imágenes, PDFs, etc.) por tipo y año

Uso (desde la raíz del repositorio):
  python3 scripts/inventario-wordpress.py              # descarga todo (los medios tardan ~15 min)
  python3 scripts/inventario-wordpress.py --sin-medios # solo páginas y entradas
  python3 scripts/inventario-wordpress.py --cache DIR  # guarda/reutiliza las descargas en DIR

La columna "propuesta" es solo una sugerencia automática: la decisión final es del comité.
"""
import argparse, collections, csv, html, json, os, re, subprocess, sys, time

API = "https://www.icfconnect.net/wp-json/wp/v2"
FIELDS = {
    "pages": "id,date,modified,slug,status,link,title,parent,content",
    "posts": "id,date,modified,slug,link,title,categories,content",
    "categories": "id,name,slug,count",
    "media": "id,date,media_type,mime_type,source_url",
}


def get(url):
    """Descarga JSON; tolera avisos de PHP antes del JSON y reintenta."""
    for intento in range(4):
        r = subprocess.run(["curl", "-s", "--max-time", "60", url], capture_output=True, text=True).stdout
        i = min([k for k in (r.find("["), r.find("{")) if k >= 0], default=-1)
        try:
            return json.loads(r[i:]) if i >= 0 else None
        except json.JSONDecodeError:
            time.sleep(2 * (intento + 1))
    return None


def fetch(tipo, por_pagina=100):
    items, vistos, n = [], set(), 1
    while True:
        lote = get(f"{API}/{tipo}?per_page={por_pagina}&page={n}&_fields={FIELDS[tipo]}")
        if lote is None and por_pagina > 1:
            # Una página que falla se pide de a uno para no perder elementos.
            inicio = (n - 1) * por_pagina
            lote = []
            for k in range(1, por_pagina + 1):
                uno = get(f"{API}/{tipo}?per_page=1&page={inicio + k}&_fields={FIELDS[tipo]}")
                if uno:
                    lote += uno
                elif uno == []:
                    break
                else:
                    print(f"  aviso: no se pudo leer {tipo} #{inicio + k}", file=sys.stderr)
        if not lote:
            break
        for x in lote:
            if x["id"] not in vistos:
                vistos.add(x["id"]); items.append(x)
        print(f"  {tipo}: {len(items)}", file=sys.stderr)
        n += 1
    return items


def cargar(tipo, cache):
    ruta = os.path.join(cache, f"{tipo}.jsonl") if cache else None
    if ruta and os.path.exists(ruta):
        return [json.loads(l) for l in open(ruta, encoding="utf-8")]
    datos = fetch(tipo, 10 if tipo == "media" else 100)
    if ruta:
        os.makedirs(cache, exist_ok=True)
        with open(ruta, "w", encoding="utf-8") as f:
            f.writelines(json.dumps(x, ensure_ascii=False) + "\n" for x in datos)
    return datos


PRUEBA = re.compile(r"(^|-)(test|testing|draft|aaaaa)(-|$)|^form-\d", re.I)
ARCHIVO = re.compile(r"covid|campcares|camp-cares", re.I)


def propuesta(slug, palabras):
    if PRUEBA.search(slug):
        return "eliminar (página de prueba)"
    if ARCHIVO.search(slug):
        return "archivar (contenido de una época específica)"
    if palabras < 5:
        return "revisar (casi vacía)"
    return "migrar"


def texto(c):
    return html.unescape(re.sub(r"<[^>]+>", " ", c))


def formularios(c):
    tipos = []
    if "wpcf7" in c: tipos.append("Contact Form 7")
    if "forminator" in c: tipos.append("Forminator")
    if re.search(r"docs\.google\.com/forms|forms\.gle", c): tipos.append("Google Forms")
    if re.search(r"paypal\.com|stripe\.com", c): tipos.append("pago")
    return ", ".join(tipos)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sin-medios", action="store_true")
    ap.add_argument("--cache")
    a = ap.parse_args()
    os.makedirs("docs/inventario", exist_ok=True)

    pages, posts = cargar("pages", a.cache), cargar("posts", a.cache)
    cats = {c["id"]: c["name"] for c in cargar("categories", a.cache)}
    por_id = {p["id"]: p for p in pages}

    def ruta(p):
        partes, q = [], p
        while q:
            partes.append(q["slug"]); q = por_id.get(q["parent"])
        return "/" + "/".join(reversed(partes)) + "/"

    filas = []
    for p in pages:
        c = p["content"]["rendered"]; w = len(texto(c).split())
        filas.append(["página", ruta(p), html.unescape(p["title"]["rendered"]), p["date"][:10], p["modified"][:10],
                      w, "", formularios(c), propuesta(p["slug"], w)])
    for p in posts:
        c = p["content"]["rendered"]; w = len(texto(c).split())
        url = p["link"].replace("https://www.icfconnect.net", "")
        filas.append(["entrada", url, html.unescape(p["title"]["rendered"]), p["date"][:10], p["modified"][:10],
                      w, "; ".join(cats.get(i, "") for i in p["categories"]), formularios(c), propuesta(p["slug"], w)])
    filas.sort(key=lambda f: (f[0] != "página", f[1] if f[0] == "página" else "", f[3]), reverse=False)
    with open("docs/inventario/contenido.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["tipo", "url_actual", "titulo", "publicada", "ultima_modificacion", "palabras",
                    "categorias", "formularios_o_pagos", "propuesta"])
        w.writerows(filas)
    print(f"contenido.csv: {len(pages)} páginas, {len(posts)} entradas")

    if not a.sin_medios:
        media = cargar("media", a.cache)
        resumen = collections.Counter()
        for m in media:
            ext = os.path.splitext(m.get("source_url", ""))[1].lower().lstrip(".") or "?"
            resumen[(m["date"][:4], ext)] += 1
        with open("docs/inventario/medios.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["año", "tipo_de_archivo", "cantidad"])
            for (anio, ext), n in sorted(resumen.items()):
                w.writerow([anio, ext, n])
        print(f"medios.csv: {len(media)} archivos")


if __name__ == "__main__":
    main()
