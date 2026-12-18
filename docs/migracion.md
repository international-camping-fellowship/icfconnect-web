# Migración del contenido (etapa 4)

Pasar el contenido del WordPress actual al panel (Sanity), **con traducción** a es / ru / zh.
No toca el sitio actual: solo lee su API pública. El sitio nuevo sigue sin publicarse.

## Estado

| Contenido | Cantidad | Estado |
|---|---|---|
| Noticias marcadas "migrar" en el inventario | 234 (≈900,000 caracteres por idioma, ≈2,300 imágenes) | ✅ Conversión lista y revisada · ⏳ falta la llave de escritura de Sanity para subirlas |
| Noticias "archivar" / "revisar" | 10 | Esperan la decisión del comité |
| Páginas | 87 "migrar" | ⏳ Después de las noticias: se agrupan según `src/content/site-map.ts` (`oldUrls`) |

## Cómo se traduce

- **Noticias viejas (migración): las traduce Claude dentro de la sesión de trabajo**, sin costo extra (usa el plan de
  Claude que la ICF ya tiene). No se usa DeepL para esto: 900,000 caracteres × 3 idiomas serían más de 5 meses de la
  cuota gratuita y dejarían sin cuota al equipo editorial.
- **Noticias nuevas:** el botón "Traducir" del panel (DeepL, gratis; ver `cms.md`).
- Orden: de la más reciente a la más antigua (2026: 52 noticias, 2025: 33, 2024: 27…). Mientras una noticia no esté
  traducida, el sitio la muestra en inglés con aviso.

## Qué necesita la persona (una sola vez)

Una llave de Sanity con permiso de escritura, guardada en el entorno de Claude (nunca en el chat ni en el repositorio):
1. sanity.io/manage → **ICF Connect** → **API** → **Tokens** → **Add API token**. Nombre: `migracion-claude`;
   permisos: **Editor**. Copiar la llave.
2. En la sesión de Claude: menú del entorno en la barra de título → **Edit** → **Network secrets** (o "API credentials"):
   host `8z5zhs0u.api.sanity.io`, encabezado `Authorization`, valor `Bearer ` seguido de la llave.
   (Si no aparece esa sección: variable de entorno `SANITY_WRITE_TOKEN` con la llave.)
3. Abrir una **sesión nueva** en ese entorno (la llave se carga al iniciar).
4. Al terminar la migración, **borrar la llave** en sanity.io/manage → API → Tokens.

## Para Claude: pasos

Script: `scripts/migrar-noticias.ts` (Node ≥ 22, corre TypeScript directo). En la sesión: `export NODE_USE_ENV_PROXY=1
NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`. Trabaja en el scratchpad, no en el repositorio (los datos no se suben a git).

1. `node scripts/migrar-noticias.ts --preparar DIR` → `DIR/noticias/<_id>.json` (documento en inglés) y
   `DIR/textos/<_id>.json` (lista `[{id, text, xml?}]` a traducir; IDs `post-wp-<id de WordPress>`).
2. Traducir cada `textos/<_id>.json` a `DIR/traducciones/<_id>.<es|ru|zh>.json` con la forma `{ "<id>": "texto" }`.
   Reglas (las mismas del botón del panel, ver `src/app/api/translate/claude.ts`):
   - Fragmentos con `xml: true`: conservar cada `<x i="n">…</x>` alrededor de las palabras que marca, y el escape `&amp; &lt; &gt;`.
   - No traducir nombres de personas, campamentos, organizaciones ni siglas (ICF, ICDC, ICC, ACA…). "camp" = campamento / лагерь / 营地.
   - Español latinoamericano neutro, de "tú"; chino simplificado. Tono cálido y profesional; no agregar ni quitar nada.
   - Revisar que estén todos los IDs. Si se pierde una etiqueta, el texto no se pierde (va completo al primer trozo).
   - Trabajar por lotes (p. ej., 5 noticias por subagente), empezando por las más recientes.
3. `node scripts/migrar-noticias.ts --subir DIR [--solo 15121,15100]` → sube imágenes (las recuerda en
   `DIR/imagenes-subidas.json` para no repetirlas) y crea o reemplaza cada noticia con sus idiomas. Es seguro repetirlo.
4. Revisar en el staging (`/es/news/latest`) y marcar avances en `docs/plan.md`.

## Límites a vigilar

- Plan Free de Sanity: 10,000 documentos; cada imagen subida cuenta como uno. Noticias + imágenes ≈ 2,550.
- Una noticia (post-wp-8357) tiene 199 fotos; otras 14 tienen más de 30. Se suben todas; si el conteo preocupa,
  se pueden dejar solo las primeras de cada galería.
