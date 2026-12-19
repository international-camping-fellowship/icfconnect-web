# Migración del contenido (etapa 4)

Pasar el contenido del WordPress actual al panel (Sanity), **con traducción** a es / ru / zh.
No toca el sitio actual: solo lee su API pública. El sitio nuevo sigue sin publicarse.

## Estado

| Contenido | Cantidad | Estado |
|---|---|---|
| Noticias marcadas "migrar" en el inventario | 234 (≈900,000 caracteres por idioma, ≈2,300 imágenes) | ✅ Conversión lista y revisada · ✅ Las 234 traducidas a es/ru/zh y subidas a Sanity (19 dic 2026) |
| Noticias "archivar" / "revisar" | 10 | Esperan la decisión del comité |
| Páginas | 87 "migrar" | ✅ Juntadas en 25 páginas nuevas, traducidas a es/ru/zh y subidas (19 dic 2026). Pendiente: 6 sin lugar en el mapa (ver abajo) |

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
2. En Claude: arriba de la conversación, clic en el nombre del entorno (**icfconnect-web**, con icono de nube) →
   **Edit** → **Environment variables** → agregar la línea `SANITY_WRITE_TOKEN=` seguida de la llave (sin comillas).
   (También sirve **Network secrets**: host `8z5zhs0u.api.sanity.io`, encabezado `Authorization`, valor `Bearer ` + llave.)
3. Abrir una **sesión nueva** en ese entorno (la llave se carga al iniciar).
4. Al terminar la migración, **borrar la llave** en sanity.io/manage → API → Tokens.

## Para Claude: pasos

Script: `scripts/migrar-noticias.ts` (Node ≥ 22, corre TypeScript directo). En la sesión: `export NODE_USE_ENV_PROXY=1
NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`.

**Dónde están los datos:** la rama `migracion-traducciones` (carpeta `migracion/`, ver su `LEEME.md`) guarda las noticias
convertidas, los textos y las traducciones ya hechas, para que no se pierdan entre sesiones. Nunca se une a `main`; se borra
al terminar. Trabaja con `git worktree add ../mig migracion-traducciones` y usa `../mig/migracion` como `DIR`.
**No corras `--preparar` sobre esa carpeta** (sobrescribe arreglos hechos a mano, p. ej. `post-wp-10347`).

1. `node scripts/migrar-noticias.ts --preparar DIR` → `DIR/noticias/<_id>.json` (documento en inglés) y
   `DIR/textos/<_id>.json` (lista `[{id, text, xml?}]` a traducir; IDs `post-wp-<id de WordPress>`).
2. Traducir cada `textos/<_id>.json` a `DIR/traducciones/<_id>.<es|ru|zh>.json` con la forma `{ "<id>": "texto" }`.
   Reglas (las mismas del botón del panel, ver `src/app/api/translate/claude.ts`):
   - Fragmentos con `xml: true`: conservar cada `<x i="n">…</x>` alrededor de las palabras que marca, y el escape `&amp; &lt; &gt;`.
   - No traducir nombres de personas, campamentos, organizaciones ni siglas (ICF, ICDC, ICC, ACA…). "camp" = campamento / лагерь / 营地.
   - Español latinoamericano neutro, de "tú"; chino simplificado. Tono cálido y profesional; no agregar ni quitar nada.
   - Revisar que estén todos los IDs. Si se pierde una etiqueta, el texto no se pierde (va completo al primer trozo).
   - Trabajar por lotes (≈30,000 caracteres por subagente), empezando por las más recientes. Cada subagente usa
     **su propia carpeta** para sus scripts (si comparten una, se pisan los archivos).
   - Glosario ya usado: Torchbearer = Portador(es) de la Antorcha / факелоносец / 火炬手; "Board" se deja "Board" en es;
     Thaiwoo = 太舞 en zh. Nombres de personas: en ru y zh se dejan en letras latinas salvo que el original ya sea ruso o chino.
   - Revisar con `python3 migracion/check_tr.py migracion <ids>`, guardar dudas en `migracion/notas-revision.md` y
     hacer commit y push a la rama al terminar cada año.
3. `node scripts/migrar-noticias.ts --subir DIR [--solo 15121,15100]` → sube imágenes (las recuerda en
   `DIR/imagenes-subidas.json` para no repetirlas) y crea o reemplaza cada noticia con sus idiomas. Es seguro repetirlo.
4. Revisar en el staging (`/es/news/latest`) y marcar avances en `docs/plan.md`.

## Fotos de la Galería

Las fotos de la ICF viven en el repositorio **privado** `icf-fotos` (nunca en este, que es público). La selección
aprobada está en su carpeta `galeria/` (ver su `LEEME.md`). Regla de la ICF: **sin logos de campamentos** impresos en la
foto; se recorta la orilla y, si no se puede, se quita la foto. Para subir:
`node scripts/subir-galeria.ts ../icf-fotos/galeria` (crea cada foto ya aprobada; se puede repetir sin duplicar).

## Límites a vigilar

- Plan Free de Sanity: 10,000 documentos; cada imagen subida cuenta como uno. Noticias + imágenes ≈ 2,550.
- Una noticia (post-wp-8357) tiene 199 fotos; otras 14 tienen más de 30. Se suben todas; si el conteo preocupa,
  se pueden dejar solo las primeras de cada galería.

## Noticias bilingües

Tres noticias tenían el texto en dos idiomas en el mismo artículo y se separaron a mano (no volver a correr `--preparar` sobre ellas):
- `post-wp-7151` y `post-wp-5161`: inglés + español → en y es separados.
- `post-wp-5177` y `post-wp-3899`: inglés + chino original del autor → en y zh separados; zh usa el texto chino original, es y ru se tradujeron del inglés.
- `post-wp-10347` (Uruguay) también se reestructuró a mano.

Imágenes de WordPress dañadas o que en realidad eran PDF se omiten al subir (el script avisa con ⚠).

## Páginas

`scripts/migrar-paginas.ts` (`--preparar DIR` y `--subir DIR`, igual que las noticias) junta en cada página nueva las páginas
viejas que el mapa del sitio le asigna (`oldUrls`, en ese orden; desde la segunda, cada una lleva su título como subtítulo).
- Se quitan los formularios viejos (el sitio nuevo tendrá los suyos) y los "shortcodes" del editor viejo; los botones quedan como enlaces.
- No se pasan los álbumes de fotos (`/icf-media/...`, los reemplaza la Galería) ni la lista vieja de noticias (`/news/`).
- Las versiones en español, ruso y chino de "Camp Study Tours" que ya existían se usan tal cual en vez de traducir.
- Congreso: se quitaron unas 100 etiquetas de fotos ("ICC2026 NOV 8 150"). Tres o más fotos seguidas se ven en cuadrícula.
- Las dudas de traducción de las páginas están en `migracion/notas-revision-paginas.md` (rama `migracion-traducciones`).
  Hay una decisión institucional pendiente: cómo nombrar a Taiwán en chino en la lista de Premios (se dejó como en el original).

Sin lugar en el mapa del sitio (decidir con el comité): `/events/`, `/events/2024-2/` (eventos 2026), `/events/thankstocamp/`,
`/homepage/` (la portada nueva ya la reemplaza), y las introducciones de `/icf-programs/` y `/membership/`
(hoy esas secciones muestran tarjetas con el resumen de cada página).

