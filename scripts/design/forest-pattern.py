"""Genera public/images/forest-pattern.svg: un bosque tupido visto de cerca (solo árboles), para el fondo de todo el
sitio (decisión de Pablo, 28/12/2026). Se repite sin cortes a lo ancho y a lo alto.

Es una máscara: líneas blancas sobre negro. El sitio la usa con `mask-image` (modo luminancia) y le pone el color que
toque: verde sobre fondos claros, beige sobre fondos verdes (ver `.forest-bg` en src/app/globals.css).
Los árboles van rellenos de negro, así los de adelante tapan las líneas de los de atrás.

Uso: python3 scripts/design/forest-pattern.py
"""
import random

W, H = 960, 720
random.seed(1987)


def pine(x, base, h, seed):
    # Mismo árbol con la misma forma en todas sus copias (si no, se notarían costuras)
    random = __import__("random").Random(seed)
    w = h * random.uniform(0.26, 0.34)
    tiers = random.choice([4, 5, 5, 6])
    trunk = h * 0.07
    top = base - h
    body = h - trunk
    left, right = [], []
    for i in range(1, tiers + 1):
        y = top + body * i / tiers
        ww = w * (0.35 + 0.65 * i / tiers)
        droop = body / tiers * random.uniform(0.05, 0.14)
        left.append((x - ww, y + droop))
        right.append((x + ww, y + droop))
        if i < tiers:
            left.append((x - ww * 0.38, y - body / tiers * 0.1))
            right.append((x + ww * 0.38, y - body / tiers * 0.1))
    tw = max(3.0, w * 0.1)
    pts = [(x, top)] + right + [(x + tw, right[-1][1] - 2), (x + tw, base), (x - tw, base), (x - tw, left[-1][1] - 2)] + left[::-1]
    return "M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in pts) + " Z"


# Filas de árboles: cada fila un poco más abajo (más cerca) que la anterior; los altos se encajan entre filas.
rows = []
ROW = 60
for r in range(H // ROW):
    base = r * ROW + random.uniform(-8, 8)
    count = random.randint(7, 9)
    off = random.uniform(0, W / count)
    for i in range(count):
        x = (off + i * W / count + random.uniform(-25, 25)) % W
        h = random.uniform(170, 290)
        rows.append((base, x, h, len(rows)))

# Cada árbol se dibuja también corrido una vez a lo ancho y a lo alto, para que el mosaico no tenga costuras.
# Todo se ordena por la base: lo que está más abajo queda adelante.
shapes = []
for base, x, h, seed in rows:
    for dy in (0, H, -H):
        for dx in (0, W, -W):
            b, xx = base + dy, x + dx
            if b - h < H and b > 0 and -h < xx < W + h:
                shapes.append((b, xx, h, seed))
shapes.sort()
paths = [f'<path d="{pine(x, b, h, seed)}"/>' for b, x, h, seed in shapes]

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
       f'<rect width="{W}" height="{H}" fill="#000"/>'
       f'<g fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round">' + "".join(paths) + "</g></svg>\n")
open("public/images/forest-pattern.svg", "w").write(svg)
print(len(svg), "bytes,", len(shapes), "árboles dibujados")
