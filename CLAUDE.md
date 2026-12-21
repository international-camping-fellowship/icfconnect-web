# Instrucciones para Claude — icfconnect-web

@AGENTS.md

## Contexto

Sitio nuevo de la International Camping Fellowship (ICF), que reemplaza el WordPress de icfconnect.net.
Lee `docs/plan.md` (etapas y estado) y `docs/arquitectura.md` (decisiones técnicas) antes de cambios grandes.

## Con quién trabajas

- Las personas que piden cambios **no son técnicas**. Responde en el idioma en que te escriben (normalmente español),
  explica en lenguaje sencillo y, cuando necesites que hagan algo en un servicio externo (GitHub, Vercel, Supabase, DNS),
  dales pasos numerados con los nombres exactos de los botones y menús.
- El equipo editorial (3 personas) no edita código: el contenido debe poder editarse desde un CMS.
- **Entregables de la ICF siempre en inglés primero**, aunque la conversación sea en español: archivos, hojas de Excel
  (encabezados y explicaciones incluidas), reportes. Si es un documento que se va a compartir con miembros o el público,
  va en los 4 idiomas (inglés primero, luego español, ruso y chino). La conversación sigue en el idioma de la persona.
  (La documentación interna de `docs/` sigue en español.)

## Reglas del proyecto

- **Idiomas:** `en` (por defecto), `es`, `ru`, `zh`. Están definidos en `src/i18n/config.ts`.
  Todo texto visible debe existir en los 4 idiomas; los textos fijos de la interfaz van en `src/app/[lang]/dictionaries/*.json`,
  con las mismas claves que `en.json`.
- El menú y las páginas salen de `src/content/site-map.ts` (títulos y resúmenes en los 4 idiomas). Ver `docs/mapa-del-sitio.md`.
- Páginas privadas: campo `access` en el mapa del sitio (members, icdc-alumni, association-reps); formularios: campo `form`. Ver `docs/arquitectura.md`.
- Contenido editorial: Sanity (`src/sanity/`, panel en `/studio`, ver `docs/cms.md`). Datos de personas: Supabase, nunca Sanity.
- Traducción automática: botón "Traducir" del panel con DeepL API Free (`src/sanity/translate/`, `src/app/api/translate/`). Llena solo idiomas vacíos como borrador; la llave `DEEPL_API_KEY` vive solo en Vercel. Claude es alternativa de pago, sin activar: cualquier gasto necesita aprobación del Board.
- Logo: usa los archivos de `public/brand/` (oficiales) y siempre con ™; no lo redibujes ni cambies sus colores.
- Colores y tipografía: `src/app/globals.css` y `docs/diseno.md`. Usa los colores del tema (forest, leaf, sun, sand, mint).
- Todas las rutas viven bajo `src/app/[lang]/`. `src/proxy.ts` redirige a la versión de idioma correcta.
- Esta versión de Next.js es más nueva que tu entrenamiento: consulta `node_modules/next/dist/docs/` (ver AGENTS.md).
  Por ejemplo, `middleware` ahora se llama `proxy`.
- **El repositorio es PÚBLICO:** cualquiera puede leer todo lo que se sube, incluido el historial.
- **Datos de miembros:** nunca subas al repositorio datos reales de miembros (correos, nombres, pagos), ni exportaciones de
  Google Sheets, ni llaves o contraseñas. Los secretos van en variables de entorno de Vercel o Supabase. Para pruebas usa datos inventados.
- **No rompas lo que funciona hoy:** la hoja de Google Sheets de membresías y sus Apps Script (recordatorios, certificados)
  siguen siendo la fuente de verdad hasta que `docs/plan.md` diga lo contrario.
- Antes de publicar cambios, corre `npm run build` y `npm run lint`.

## Documentación siempre al día (obligatorio)

En **el mismo cambio** en que haces algo, actualiza la documentación afectada, sin esperar a que te lo pidan:
- `docs/plan.md`: marca las casillas terminadas, agrega pasos nuevos y cambia la fecha de "Última actualización".
- `docs/cuentas.md`: cada cuenta o servicio que se crea, cambia de dueño o se da de baja.
- `docs/arquitectura.md`: cada decisión técnica nueva o cambiada, con el porqué.
- `README.md`: si cambia el estado general del proyecto.
- **ICF Systems Handbook** (documento de la ICF en Claude, en inglés: https://claude.ai/artifact/BosqE5UUqjuPdeuwuhjngB):
  es donde la ICF ve cómo está armado todo y dónde vive cada cosa. Actualiza su sección "The new website" y su tabla de
  accesos cuando cambie una pieza del sitio, una cuenta, un servicio o una llave (solo nombres de llaves, nunca valores).
  Se edita con las herramientas de Claude Docs; si la sesión no las tiene, avisa a la persona qué hay que cambiar.
Al terminar, dile a la persona en una línea qué documentos actualizaste (incluido el Handbook).

## Publicar cambios (decidido por Pablo el 21/12/2026)

Claude publica sus cambios en el sitio de prueba sin pedirle a nadie que dé clic: trabaja en su rama, abre el pull
request y lo une a `main` cuando `npm run lint` y `npm run build` pasan. Vercel publica `main` en
icfconnect-web.vercel.app en unos minutos. **Esto vale mientras `main` sea solo el sitio de prueba:** cuando `main`
publique icfconnect.net (etapa 7), hay que confirmar con Pablo antes de unir.
