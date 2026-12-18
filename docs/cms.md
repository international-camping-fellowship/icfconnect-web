# Panel editorial (CMS): Sanity

Decidido el 18 de diciembre de 2026. El equipo editorial (3 personas) edita aquí noticias, páginas, la Biblioteca
y la galería de fotos, en los 4 idiomas, sin tocar código.

## Dónde está

- El panel vive dentro del mismo sitio, en **`/studio`** (por ejemplo `https://icfconnect-web.vercel.app/studio`).
- El contenido se guarda en Sanity (plan gratuito), en un proyecto a nombre de la ICF.
- Cada texto tiene una pestaña por idioma: English, Español, Русский, 中文. El inglés es el idioma base.

## Qué se edita ahí

| Tipo | Para qué |
|---|---|
| **Páginas** | El contenido de cada página del mapa del sitio (campo "Dónde va", por ejemplo `about/history`) |
| **Noticias** | Las noticias, con fecha, categorías y foto. Las 244 actuales se migrarán aquí (etapa 4) |
| **Biblioteca** | Documentos, enlaces y videos. Cada uno dice si es para todo público o solo para miembros, y opcionalmente para qué tipos de membresía |
| **Galería** | Fotos de la comunidad con etiquetas (campamento, alberca, ICDC, ICC…). Solo se publican las **aprobadas**; las marcadas como "usar en fotos que rotan" aparecen en distintas secciones del sitio |

Lo que **no** vive en Sanity: los datos de miembros (correos, membresías, inscripciones al ICDC, fichas de campamentos).
Esos van en la base de datos de miembros (Supabase), porque son datos personales y se conectan con el acceso.

## Proyecto de la ICF

- **Project ID:** `8z5zhs0u` (público, no es secreto) · **Dataset:** `production`
- Creado el 18 de diciembre de 2026 con el correo de la ICF. CORS configurado para `https://icfconnect-web.vercel.app`.
- El Project ID está como valor por defecto en `src/sanity/env.ts`, así que **no hace falta configurar nada en Vercel**.
- **No hace falta** correr `npm create sanity@latest` (el comando que sugiere Sanity al crear el proyecto): el panel ya
  está dentro de este sitio. Si alguien lo corrió en su computadora, solo creó una carpeta aparte que se puede borrar.

### Plan y costo

- Todo proyecto nuevo empieza con una **prueba de 30 días del plan Growth** (de pago). Si no se agrega tarjeta,
  **al terminar la prueba pasa solo al plan Free**, sin cobro.
- El plan Free permite hasta **10,000 documentos**. En Sanity cada noticia, página, recurso, foto de la galería y cada
  imagen o archivo subido cuenta como documento. Migrar todo lo actual (~350 páginas y noticias + ~4,800 archivos) deja
  margen, pero conviene **no subir todas las imágenes viejas** sin necesidad y vigilar el conteo en sanity.io/manage → Usage.
- Algunas funciones del periodo de prueba (por ejemplo, roles más finos) pueden desaparecer al pasar a Free.

### Pendiente
- Agregar `https://www.icfconnect.net` a CORS en la salida a producción (con **Allow credentials**).
- Invitar al equipo editorial: **sanity.io/manage → ICF Connect → Members → Invite members**. Dejar a dos personas
  de la ICF como administradoras.

## Para Claude

- Configuración: `src/sanity/config.ts`; tipos de contenido: `src/sanity/schemaTypes/`; datos públicos del proyecto: `src/sanity/env.ts`.
- Validar los tipos de contenido: `NEXT_PUBLIC_SANITY_PROJECT_ID=<id> npx sanity schema validate`.
- Para leer o escribir contenido desde una sesión de Claude, el entorno debe permitir el host `8z5zhs0u.api.sanity.io`
  (y para el panel en el navegador, también `*.sanity.io`, `core.sanity-cdn.com`). Para escribir (migración) hace falta un
  token de API con permiso de escritura, que se guarda como secreto, **nunca** en el repositorio.
