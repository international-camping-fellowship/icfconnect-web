"""Genera public/images/forest-lines.svg: contornos de pinos y montañas para el fondo de las propuestas de diseño.
Se repite a lo ancho sin cortes (los árboles de las orillas se dibujan dos veces). Uso: python3 scripts/design/forest-lines.py"""
import math, random

W, H = 1600, 420
random.seed(1987)
paths = []

def ridge(base, amp, seed):
    r = random.Random(seed)
    pts = []
    phases = [r.uniform(0, 6.28) for _ in range(3)]
    for i in range(0, W + 1, 20):
        t = i / W * 2 * math.pi
        y = base - amp * (0.55 * math.sin(t * 1 + phases[0]) + 0.3 * math.sin(t * 3 + phases[1]) + 0.15 * math.sin(t * 7 + phases[2]))
        pts.append(f"{i},{y:.1f}")
    return "M" + " L".join(pts)

# Montañas al fondo (líneas de contorno). El relleno es el color de fondo (sand-50): lo de adelante tapa lo de atrás.
for k, (base, amp) in enumerate([(170, 70), (205, 55), (240, 40)]):
    paths.append(f'<path d="{ridge(base, amp, k)} L{W},{H} L0,{H} Z" fill="#fbfaf5" stroke-opacity="{0.45 + 0.2 * k:.2f}"/>')

def pine(x, base, h):
    w = h * random.uniform(0.28, 0.36)
    tiers = random.choice([3, 4, 4, 5])
    trunk = h * 0.08
    top = base - h
    body = h - trunk
    left, right = [], []
    for i in range(1, tiers + 1):
        y = top + body * i / tiers
        ww = w * (0.45 + 0.55 * i / tiers)
        left.append((x - ww, y))
        right.append((x + ww, y))
        if i < tiers:
            left.append((x - ww * 0.42, y - body / tiers * 0.08))
            right.append((x + ww * 0.42, y - body / tiers * 0.08))
    tw = max(2.5, w * 0.12)
    pts = [(x, top)] + right + [(x + tw, right[-1][1]), (x + tw, base), (x - tw, base), (x - tw, left[-1][1])] + left[::-1]
    return "M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in pts) + " Z"

trees = []
for layer, (count, base, hmin, hmax, op) in enumerate([(16, 330, 70, 115, 0.55), (11, 375, 110, 165, 0.8), (6, 420, 160, 235, 1.0)]):
    # Espaciados más o menos parejos, con un poco de azar
    xs = [W * (i + random.uniform(0.15, 0.85)) / count for i in range(count)]
    for x in xs:
        h = random.uniform(hmin, hmax)
        for dx in (0, -W, W):
            xx = x + dx
            if -h < xx < W + h:
                trees.append(f'<path d="{pine(xx, base, h)}" fill="#fbfaf5" stroke-opacity="{op}"/>')
paths += trees
# Línea de suelo
paths.append(f'<path d="M0,{H-1} L{W},{H-1}"/>')

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" '
       f'fill="none" stroke="#004839" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">'
       + "".join(paths) + "</svg>\n")
open("public/images/forest-lines.svg", "w").write(svg)
print(len(svg), "bytes")
