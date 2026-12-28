"""Genera public/images/forest-pattern.svg: un bosque tupido visto de cerca (solo árboles), para el fondo de todo el
sitio (decisión de Pablo, 28/12/2026). Se repite sin cortes a lo ancho y a lo alto. Mezcla varias formas de árbol
(pino, abeto angosto, árbol de copa redonda y álamo alto) para que no se vea como un solo pino repetido.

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


def trunk(x, base, top, tw):
    return f"M{x - tw:.1f},{base:.1f} L{x - tw:.1f},{top:.1f} L{x + tw:.1f},{top:.1f} L{x + tw:.1f},{base:.1f} Z"


def cypress(x, base, h, seed):
    """Abeto angosto: muchas ramitas cortas en zigzag, más delgado que el pino."""
    r = __import__("random").Random(seed)
    w = h * r.uniform(0.11, 0.15)
    top, bot = base - h, base - h * 0.06
    n = r.randint(9, 12)
    right = []
    for i in range(1, n + 1):
        y = top + (bot - top) * i / n
        ww = w * (0.2 + 0.8 * (i / n) ** 0.8)
        right += [(x + ww, y), (x + ww * 0.55, y - (bot - top) / n * 0.35)]
    right = right[:-1]
    left = [(2 * x - a, b) for a, b in right]
    pts = [(x, top)] + right + [(x + 2.5, bot), (x + 2.5, base), (x - 2.5, base), (x - 2.5, bot)] + left[::-1]
    return ["M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in pts) + " Z"]


def canopy(cx, cy, rx, ry, bumps, r):
    """Copa con bordes en curvas (como nube), alrededor de una elipse."""
    import math
    pts = []
    for i in range(bumps):
        t = 2 * math.pi * i / bumps + r.uniform(-0.12, 0.12)
        k = r.uniform(0.9, 1.05)
        pts.append((cx + rx * k * math.cos(t), cy + ry * k * math.sin(t)))
    d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f}"
    for i in range(1, bumps + 1):
        a, b = pts[i % bumps]
        rad = max(rx, ry) * 2 * math.pi / bumps * 0.62
        d += f" A{rad:.1f},{rad:.1f} 0 0 1 {a:.1f},{b:.1f}"
    return d + " Z"


def round_tree(x, base, h, seed):
    """Árbol de hojas con copa redonda y tronco que se abre en dos ramas."""
    r = __import__("random").Random(seed)
    h *= 0.8
    rx = h * r.uniform(0.3, 0.38)
    ry = h * r.uniform(0.3, 0.36)
    cy = base - h + ry
    tw = max(3.0, rx * 0.08)
    t = trunk(x, base, cy + ry * 0.55, tw)
    # El tronco va primero y la copa encima (rellena), así no se ve el tronco a través de la copa
    return [t, canopy(x, cy, rx, ry, r.randint(9, 12), r)]


def poplar(x, base, h, seed):
    """Álamo: copa alta y angosta, en curvas."""
    r = __import__("random").Random(seed)
    rx = h * r.uniform(0.13, 0.17)
    ry = h * 0.42
    cy = base - h + ry
    return [trunk(x, base, cy + ry * 0.8, max(2.5, rx * 0.12)), canopy(x, cy, rx, ry, r.randint(10, 13), r)]


def tree(x, base, h, seed):
    """Elige la forma según el árbol (siempre la misma para el mismo árbol). Devuelve las figuras en orden."""
    kind = __import__("random").Random(seed * 7 + 3).random()
    if kind < 0.42:
        return [pine(x, base, h, seed)]
    if kind < 0.62:
        return cypress(x, base, h, seed)
    if kind < 0.85:
        return round_tree(x, base, h, seed)
    return poplar(x, base, h, seed)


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
paths = []
for b, x, h, seed in shapes:
    paths += [f'<path d="{d}"/>' for d in tree(x, b, h, seed)]

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
       f'<rect width="{W}" height="{H}" fill="#000"/>'
       f'<g fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round">' + "".join(paths) + "</g></svg>\n")
open("public/images/forest-pattern.svg", "w").write(svg)
print(len(svg), "bytes,", len(shapes), "árboles dibujados")
