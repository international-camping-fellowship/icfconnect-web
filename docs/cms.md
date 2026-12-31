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
| **Biblioteca** | Documentos, enlaces y videos. Cada uno dice si es para todo público, para Affiliates y miembros o solo para miembros (y opcionalmente qué tipos), sus temas e idioma. Lo que mandan los miembros desde "Comparte tu conocimiento" llega a la lista **"Library to review / Biblioteca por revisar"** (arriba de todo); se revisa, se define con el autor quién lo puede ver y se pulsa **"Approve & publish / Aprobar y publicar"**. Ese botón traduce solo (DeepL) los idiomas vacíos antes de publicar; si la traducción falla, publica igual y avisa. Ver `arquitectura.md`, "Biblioteca" |
| **Galería** | Fotos de la comunidad con etiquetas (campamento, alberca, ICDC, ICC…). Solo se publican las **aprobadas**; las marcadas como "usar en fotos que rotan" aparecen en distintas secciones del sitio. Las que suben los miembros desde "Sube tus fotos" llegan como **"Por revisar"** (primera lista del panel: "Photos to review / Fotos por revisar") con el correo de quien la subió: revisa permiso, que no haya logos impresos y cuidado con menores; luego cambia el estado a "Aprobada" o "Rechazada" y da clic en **Publish** |

Lo que **no** vive en Sanity: los datos de miembros (correos, membresías, inscripciones al ICDC, fichas de campamentos).
Esos van en la base de datos de miembros (Supabase), porque son datos personales y se conectan con el acceso.

## Dónde ver lo que se publica

- Al pulsar **Publish** en el panel, la noticia aparece en el sitio en **1 a 2 minutos**: en la portada
  ("Últimas noticias"), en **Noticias y medios → Últimas noticias** (`/es/news/latest`) y en su propia página,
  `/<idioma>/news/<dirección>` (la "Address / Dirección" de la noticia; por ejemplo `/es/news/this-is-a-test`).
- Si una noticia no tiene texto en un idioma, en ese idioma se muestra **en inglés con un aviso** ("todavía no está traducida").
- Las fechas futuras no se muestran hasta ese día (sirve para programar).
- Justo después de un cambio, la primera visita a una página puede mostrar la versión anterior una vez; la siguiente
  visita ya muestra la nueva.

## Traducción a los 4 idiomas

Quien publica puede escribir solo en inglés (o en su idioma): el sitio muestra el inglés en los idiomas que falten.

**Botón "Traducir / Translate"** (decidido el 18/12/2026: traduce **DeepL**, con su plan gratuito):
1. Escribe la noticia o página en un idioma (de preferencia inglés).
2. Abre el menú junto al botón **Publish** (la flechita ▾) y pulsa **Traducir / Translate**. Tarda unos segundos.
3. DeepL llena **solo los idiomas vacíos** (no toca lo que ya tiene texto) y deja todo como **borrador**.
   Conserva negritas, cursivas y enlaces.
4. Revisa las pestañas de cada idioma y pulsa **Publish**.

Para volver a traducir un idioma (por ejemplo, después de cambiar mucho el inglés), borra el texto de ese idioma y pulsa
"Traducir" otra vez. Conviene que alguien que hable ruso y chino revise de vez en cuando.

Costo y límites:
- **DeepL API Free: 500,000 caracteres al mes sin costo.** Cada traducción cuenta los caracteres del texto original
  por cada idioma: una noticia de unos 4,000 caracteres a 3 idiomas gasta unos 12,000, así que alcanza para unas
  40 noticias al mes. Si se acaba, el botón avisa y se renueva el mes siguiente; **no cobra nada** en el plan gratuito.
- Es posible que DeepL pida una tarjeta al registrarse, solo para verificar identidad.
- La llave se guarda en Vercel como variable de entorno **`DEEPL_API_KEY`** (secreta, nunca en el repositorio).
  Las llaves del plan gratuito terminan en `:fx`.
- Sin la llave, el botón avisa que la traducción automática no está activada; el resto del panel funciona igual.

Alternativa de pago (no activada): el mismo botón puede usar **Claude** si se guarda `ANTHROPIC_API_KEY` en Vercel y se
quita `DEEPL_API_KEY`. Requiere cuenta en la Claude Console (distinta del plan de chat) y cuesta unos 10 a 20 centavos
de dólar por noticia (modelo Claude Opus 5.5: US$4 por millón de tokens de entrada y US$20 de salida). Necesita
aprobación del Board.

Detalles técnicos: el botón está en `src/sanity/translate/` y llama a `src/app/api/translate/` (`deepl.ts`, `claude.ts`),
que solo acepta a personas con sesión en el panel (verifica la sesión con Sanity). Cada párrafo se manda completo, con
etiquetas `<x i="n">` que marcan los trozos con formato, para que la traducción sea natural. Por eso el panel guarda
la sesión en el navegador (`auth.loginMethod: "token"`).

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
- Lectura en el sitio: `src/sanity/client.ts`, `src/sanity/news.ts` (caché de 1 minuto), `src/sanity/localize.ts` (idioma con respaldo en inglés).
- El entorno `icfconnect-web` de Claude ya permite `8z5zhs0u.api.sanity.io`, `8z5zhs0u.apicdn.sanity.io` y `cdn.sanity.io`.
  En el contenedor, Node necesita `NODE_USE_ENV_PROXY=1` para usar el proxy; el optimizador de imágenes de `next start`
  no funciona ahí (no hay DNS directo), pero sí en Vercel.
- Para leer o escribir contenido desde una sesión de Claude, el entorno debe permitir el host `8z5zhs0u.api.sanity.io`
  (y para el panel en el navegador, también `*.sanity.io`, `core.sanity-cdn.com`). Para escribir (migración) hace falta un
  token de API con permiso de escritura, que se guarda como secreto, **nunca** en el repositorio.
