# Arquitectura

## Piezas

| Pieza | Herramienta | Estado |
|---|---|---|
| Sitio web | **Next.js** (React), en este repositorio | Funcionando (página temporal) |
| Idiomas | Rutas por idioma: `/en`, `/es`, `/ru`, `/zh` | Funcionando |
| Hosting + staging | **Vercel** (plan Hobby, gratuito) mientras se construye; staging en https://icfconnect-web.vercel.app | Funcionando |
| Contenido editorial | **Sanity** (plan gratuito), proyecto `8z5zhs0u`, panel en `/studio`, 4 idiomas por campo. Ver `cms.md` | Proyecto creado y conectado |
| Miembros, accesos y datos | **Supabase** (base de datos y acceso por código de correo) | Por crear (etapa 5) |
| Membresías hoy | Google Sheets + Apps Script + Stripe / PayPal | Se mantiene por ahora |
| Dominio | Registrado en NameSilo (en transferencia a una cuenta de la ICF); DNS en Hetzner | Sin cambios hasta la etapa 7 |

## Hosting

- **Mientras se construye:** Vercel, plan Hobby (gratis). Así se puede construir y mostrar el sitio al comité sin costo
  y sin tocar el WordPress actual.
- **Repositorio público:** el plan Hobby de Vercel no importa repositorios *privados* de una organización de GitHub,
  así que el repositorio se hizo público (18 de diciembre de 2026). Se puede porque nunca guarda secretos ni datos de miembros.
  Alternativa evaluada: Netlify gratis con repositorio privado (se descartó para no abrir otra cuenta).
- **Producción:** la asociación lo decidirá antes de la salida a producción. El plan Hobby de Vercel es para uso
  personal y no comercial, así que lo previsto es pasar a **Vercel Pro** (unos US$20 al mes por miembro); con Pro
  el repositorio puede volver a ser privado. Cambiar de hosting también es sencillo: se conecta el mismo repositorio
  en el servicio nuevo y se apunta el DNS.
- **No sirven** el hosting compartido de NameSilo ni el de Hetzner: no corren Next.js
  (o exigirían administrar un servidor). Se mantienen solo mientras sigan alojando el WordPress actual.

### Staging oculto a buscadores

Mientras no sea el sitio oficial, Google no debe indexar el staging (para no competir con el sitio actual).
`src/site.ts` revisa la variable de entorno `SITE_IS_PRODUCTION`:
- Si **no** es `true` (staging y vistas previas): `robots.txt` bloquea todo y cada página lleva `noindex, nofollow`.
- Solo el hosting de producción debe tener `SITE_IS_PRODUCTION=true`.

Esto no es una contraseña: quien tenga el enlace puede ver el staging. Por ahora no hay datos privados, así que alcanza.
Cuando exista el área de miembros, esa parte estará protegida por el acceso con código.

## Estructura del código

- `src/content/site-map.ts`: el mapa del sitio (menú, títulos en 4 idiomas, páginas viejas que junta cada página nueva).
  Las rutas `src/app/[lang]/[section]/` y `[section]/[page]/` generan todas las páginas a partir de él.
- `src/app/[lang]/dictionaries/*.json`: textos fijos de la interfaz y de la portada.
- `src/components/`: encabezado, pie, selector de idioma, aviso de contenido en migración, etc.
- `src/content/sample-news.ts`: noticias del sitio actual que completan la portada mientras haya menos de 3 noticias en Sanity (temporal).
- `src/sanity/news.ts` y `src/sanity/client.ts`: lectura de noticias publicadas en Sanity (solo lectura, sin llaves).
  Se guardan en caché con `"use cache"` y se vuelven a pedir cada minuto (`cacheLife`), así lo publicado aparece en 1–2 minutos
  sin volver a desplegar. `src/sanity/localize.ts` elige el idioma y, si falta, usa el inglés (la página avisa).
- Traducción automática (decidido 18/12/2026): botón "Traducir" en el panel (`src/sanity/translate/`) que llama a
  `src/app/api/translate/`. Usa **DeepL API Free** (`DEEPL_API_KEY`, 500,000 caracteres al mes sin costo), porque
  cualquier gasto necesita aprobación del Board; Claude (`ANTHROPIC_API_KEY`) queda como alternativa de pago, sin
  activar. Llena solo los idiomas vacíos y deja un borrador para revisión humana, porque nadie del equipo editorial
  lee los 4 idiomas. La ruta solo atiende a editores con sesión en el panel. Cada párrafo va completo con etiquetas
  `<x i="n">` para conservar el formato. Si un idioma falta, el sitio muestra el inglés con aviso.
- Migración del contenido (ver `migracion.md`): `scripts/migrar-noticias.ts` lee la API pública de WordPress, convierte
  el HTML a Portable Text (párrafos, títulos, listas, enlaces, imágenes; videos como enlace) y sube a Sanity con `_id`
  fijos (`post-wp-<id>`) para poder repetirlo. Las noticias viejas las traduce Claude en la sesión (sin costo extra), para
  no gastar la cuota gratuita de DeepL que usa el equipo editorial. Los scripts no entran en la compilación del sitio.
- `src/app/[lang]/news/[page]/`: dentro de "Noticias" atiende tanto las páginas del mapa del sitio (latest, gallery…) como
  cada noticia de Sanity por su dirección (`/es/news/<direccion>`). Las demás secciones usan `[section]/[page]`;
  ambas comparten `src/components/ContentPageView.tsx`.
- Páginas propias: `src/app/[lang]/member-list/` (Lista de miembros; `/find-a-camp` y `/member-camps` redirigen ahí) y `src/app/[lang]/sign-in/` (acceso).
- Estos textos viven en el código mientras se elige el CMS; luego el contenido editorial pasará al CMS.

## Herramientas de apoyo

- `scripts/inventario-wordpress.py`: lee la API pública del WordPress actual y regenera `docs/inventario/`.
  Para correrlo desde una sesión de Claude, el entorno debe permitir `www.icfconnect.net`
  (el entorno de Claude Code "icfconnect-web" ya lo permite).

## Páginas que se actualizan solas (01/01/2027)

- Business Affiliates y Red de asociaciones (`src/components/members/BusinessAffiliates.tsx`, `kind`): lista en vivo
  de los vigentes de la base (Supabase, `member_status`), arriba del texto del panel.
- Encabezados de sección: la foto de la sección más 3 fotos de la galería marcadas "usar en las fotos que rotan"
  (`PageHero slides`), distintas en cada sección.

## Redirecciones del sitio viejo (01/01/2027)

Cuando icfconnect.net apunte al sitio nuevo, las direcciones del WordPress tienen que seguir funcionando (buscadores,
enlaces en correos y en otros sitios). `scripts/generar-redirecciones.ts` arma `src/content/redirects.json` (dirección
vieja → nueva, sin idioma) con: las noticias migradas (`oldUrl`), las páginas del panel y del mapa del sitio (`oldUrls`)
y, para lo que no se migró, su sección (entradas → Noticias; páginas → la página de su carpeta padre; algunos casos a
mano). `src/proxy.ts` responde con **301** al idioma del navegador. Si la dirección no está, prueba con su carpeta padre;
categorías, etiquetas, autores y feed van a Noticias. Los enlaces del sitio nuevo sin idioma ("/news/latest") no se
tocan. Los archivos `/wp-content/...` no se redirigen (no hay a dónde): ver `plan.md`.

## Idiomas

- El inglés es el idioma por defecto.
- Quien entra a `icfconnect.net/` es enviado al idioma de su navegador si es uno de los 4; si no, al inglés (`src/proxy.ts`).
- Los textos fijos de la interfaz están en `src/app/[lang]/dictionaries/`.
- El contenido editorial vivirá en el CMS, con una versión por idioma.

## Acceso a zonas privadas

No hay cuentas ni contraseñas, ni un "área de miembros" aparte: cada sección tiene su parte pública y, si aplica,
una zona privada (ver `mapa-del-sitio.md`). El acceso funciona así:

1. La persona da clic en **Acceso** y escribe su correo.
2. El sistema busca ese correo en la base de datos y averigua a qué grupos pertenece:
   - **Miembro** (y de qué tipo: afiliado, individual, campamento, asociación, empresa, premium)
   - **Alumni del ICDC** (registrado como participante de un ICDC terminado)
   - **Representante de asociación** (registrado por una asociación miembro)
3. Si no pertenece a ningún grupo → se le dice que no tiene acceso y se le invita a hacerse miembro.
4. Si pertenece a alguno → se le envía un código de 6 dígitos, válido 10 minutos, y con eso entra.
5. Cada página privada declara qué grupo la puede ver (`access` en `src/content/site-map.ts`); dentro de la
   Biblioteca para miembros, cada recurso puede pedir además un tipo de membresía ("profundidades" de acceso).

Esto además confirma que el correo registrado funciona.

### Cómo está hecho (fase 1, 19/12/2026)

- **Supabase Auth guarda la sesión y genera el código, pero no manda correos.** El sitio pide el código con
  `auth.admin.generateLink` (no envía nada) y lo manda con `src/lib/mail.ts`. **Por qué:** así el código respeta el
  "modo prueba" (fuera de producción todo correo va a `MAIL_REDIRECT_TO`) y sale de membership@ con el formato de la ICF.
- Supabase Auth tiene registrado un "Send Email Hook" vacío (`hook_send_email_noop`, migración `0002_acceso.sql`) y los
  registros públicos apagados (`disable_signup`). **Por qué:** sin esto, cualquiera podría usar la API pública de
  Supabase para mandarle un correo directo a un miembro, saltándose el desvío. Ajustes en `scripts/supabase-auth.ts`.
- Pueden entrar: contactos de cualquier membresía (también vencida, para que puedan renovar), affiliates, personas con
  rol, representantes de asociación y quien tenga una inscripción ICDC. Los **grupos** (miembro vigente, alumni,
  representante) se calculan en `src/lib/members/viewer.ts`, que es el único lugar que decide el acceso.
- Límite: 3 códigos por correo cada 15 minutos (se cuentan en `email_log`, tipo `login_code`). Supabase limita además los
  intentos de verificación; como todas las verificaciones salen del servidor de Vercel, ese límite es compartido
  (revisar si hay muchos accesos a la vez).
- Las tablas de miembros solo se leen con la llave secreta en el servidor (`src/lib/supabase/admin.ts`). La llave pública
  solo sirve para entrar y salir (`src/lib/supabase/server.ts`). `src/proxy.ts` renueva la sesión cuando caduca (1 hora).
- Páginas: `/sign-in` (correo → código), `/account` ("Mi información": datos personales y de sus membresías, se publica al
  instante y queda en `audit_log` con antes y después) y `/admin` (panel de consulta, solo lectura, para quien tenga un
  rol en la tabla `roles`; ficha de cada membresía en `/admin/member?id=…`). Con Cache Components, lo que depende de la
  sesión va dentro de `<Suspense>` y `getViewer` llama a `io()`.
- Edición en el panel (`src/app/[lang]/admin/actions.ts`): solo roles `admin` y `membership` (`canEditMembers`). Las
  reglas de los campos están en un solo lugar (`src/lib/members/fields.ts`) para "Mi información" y el panel.
- Los formularios usan `useFormAction` (`src/components/members/`) en vez de `<form action>`: React vacía los campos
  después de cada envío, y así no se pierde lo escrito si hay un error o una posible duplicada.
- Pagos que junta otra persona: `provider = 'collector'` y `collected_by` (migración `0003_panel.sql`).
- La ficha del panel usa `?id=` en vez de una carpeta `[id]`: con una ruta dinámica, el selector de idioma del
  encabezado impedía compilar.

Nota: responder "no eres miembro" permite saber si un correo está en la base. Para la ICF es aceptable; está documentado
por si en el futuro se quiere un mensaje neutro ("si tienes acceso, te llegará un código").

### Documentos y correos de membresía (fase 2, 21/12/2026)

- **PDF en el servidor con `pdf-lib`**, no con Google Docs: el sitio no depende de la cuenta de Drive de nadie y no
  necesita permisos de Google. Se copió el diseño de las plantillas (medidas en puntos). Letra Noto Sans y Noto Sans SC
  (incrustadas solo con las letras usadas) porque hay nombres en chino y ruso.
- **Archivos privados en Supabase Storage (bucket `private`)**, no en `public/` ni en el repositorio: firmas, sello y la
  guía aún sin aprobar no deben ser públicos. Se leen con la llave secreta y se guardan en memoria mientras el servidor vive.
- **Textos de correo en la base (`email_templates`, `settings`)** y no en los diccionarios: los cambia membership desde
  el panel sin tocar código, y cada cambio queda en la bitácora. Formato tipo texto (párrafos, `**negritas**`,
  `{{campo}}`) para personas no técnicas; el HTML se arma en `src/lib/members/mail-texts.ts`, escapando los datos.
- **Excel con `exceljs`** para los reportes (`/admin/reports/download`), en inglés.
- **Pruebas:** fuera de producción `sendMail` desvía todo a `MAIL_REDIRECT_TO`, también los avisos al tesorero.

### Reporte trimestral y fotos de la membresía (22/12/2026)

- **Foto guardada cada trimestre** y no solo cálculo con los periodos: el tipo y el país de una membresía pueden cambiar
  y una membresía se puede borrar; la foto conserva cómo estaba ese día. La toma `pg_cron` dentro de Supabase (no
  depende de Vercel ni de que alguien entre). La tabla no tiene llave hacia `members` para que la foto no cambie.
- **Los cálculos del reporte van en una función de la base** (`membership_compare`, devuelve JSON): PostgREST corta las
  respuestas en 1,000 filas y hay más de 4,700 Affiliates. Por lo mismo, las listas del panel usan funciones
  (`snapshot_dates`, `member_countries`). Todas sin permiso para `anon` ni `authenticated`.
- **Gráficas en HTML/CSS** (sin librería): barras con su número escrito al lado; "ahora" en verde `forest-600` (validado
  para contraste y daltonismo) y "antes" en gris de contexto; trimestres aproximados con rayado.

### Directorio público de miembros (23/12/2026)

- Lo arma una función de la base (`member_directory`) que devuelve solo nombre, país, vigencia y vencimiento: la
  página pública nunca recibe correos ni contactos, aunque se use la llave secreta en el servidor.
- Organizaciones y membresías individuales (migración 0007); los Affiliates no salen.
- Enlaces internos en el CMS: se escriben como `/membership/join` (sin idioma) y `RichText` les pone el idioma de la
  página. El campo de enlace del panel acepta direcciones que empiezan con `/`.

### Solicitudes de membresía (26/12/2026)

- El formulario público no crea membresías: guarda una **solicitud** que se completa al confirmarse el pago. Así una
  membresía nunca existe sin pago, y Stripe/PayPal (cuando lleguen) solo tienen que llamar a `completeApplication`.
- Al completar, la solicitud se "reserva" primero (`status` pendiente → completada en una sola operación) para que dos
  confirmaciones al mismo tiempo no creen dos membresías; si algo falla, vuelve a quedar pendiente.
- Un correo que ya es de la ICF necesita su código antes de renovar o cambiar datos; uno nuevo no (menos clics). Hay
  un campo trampa para robots y un límite de 5 solicitudes por correo por hora.

- Logos de Business Affiliates: mientras la solicitud espera el pago, el logo va al bucket **privado**; al confirmarse
  pasa al bucket **público** `logos` (Supabase, solo el servidor escribe). Se revisa el contenido del archivo (no solo
  la extensión) y se limita a 2 MB; por eso las acciones de servidor aceptan hasta 3 MB (`next.config.ts`).
- La lista de Business Affiliates se lee en cada visita (`connection()`), así refleja al momento quién está vigente.

### ICDC (27/12/2026)

- Panel aparte (`/admin/icdc`) y rol aparte: la persona del ICDC no ve membresías, y el organizador regional solo ve
  sus talleres (tabla `icdc_event_managers`). Así se reparte la gestión sin dar acceso a datos de otros.
- **Correo desde icdc@:** `sendMail` acepta una cuenta (`account: "icdc"`) con su propia contraseña de aplicación
  (`ICDC_SMTP_USER`, `ICDC_SMTP_PASSWORD` en Vercel). Mientras no existan, sale de membership@ con el nombre "ICF ICDC"
  y responde a icdc@. Gmail no deja mandar "desde" otra cuenta sin su contraseña o un alias.
- Textos de correo por idioma en `email_templates` con clave `icdc_x.idioma`. Certificados con número de un contador
  por año y tipo (`next_icdc_certificate`), PDF generado al momento (también se guarda copia en el bucket privado).
- Las páginas de inscripción y búsqueda se leen en cada visita (`connection()`).
- Menú: una página puede tener subpáginas (`parent` en `site-map.ts`, con `navTitle` corto). Las direcciones no cambian
  (`/programs/icdc-registration`), solo cómo se agrupan en el menú, el pie, el menú lateral y la ruta de migas.

### Tareas automáticas (28/12/2026)

- Una sola tarea diaria: **pg_cron** en Supabase (trabajo `daily-automation`, 13:15 UTC ≈ 8:15 am en Toronto) llama con
  **pg_net** a `POST /api/cron/daily` con una clave en el encabezado `Authorization`. La dirección y la clave viven en la
  tabla `private_config` (`cron_url`, `cron_secret`), que solo lee el servidor; no están en el repositorio ni en Vercel.
  Se eligió así en lugar de Vercel Cron para no depender de otra variable en Vercel y porque pg_cron ya toma las fotos
  trimestrales.
- La ruta solo hace lo que esté prendido (`automation_reminders`, `automation_milestones` en `settings`), anota la corrida
  en `automation_runs` y manda hasta 40 correos. Es segura de repetir: lo enviado se reconoce por `email_log` (`kind` + `ref`).
- Al lanzar: actualizar `cron_url` a `https://icfconnect.net/api/cron/daily`.

### Portada y fondo de bosque (28/12/2026)

Diseño "Bosque" elegido por Pablo (ver `diseno.md`). La portada lee sus cifras en vivo al visitarla (`liveStats()` en
`src/components/home/data.ts`, caché de una hora): miembros vigentes y sus países, y los países de toda la red con la
función `network_countries()` (migración 0012: solo códigos de país, sin datos personales). El fondo de bosque es una
sola imagen usada como máscara CSS (`mask-image`), así el mismo dibujo sirve en verde o en beige según el fondo, sin
archivos de más; va fijo en `body::before` y en las secciones verdes con `.forest-bg-dark`.

## Formularios

Los formularios nuevos (membresía, inscripción al ICDC, registro de asociaciones y representantes, Patrocinador Premium)
guardan sus respuestas en la base de datos y alimentan las páginas que se actualizan solas. Mientras Google Sheets siga siendo
la fuente de verdad de la membresía, el formulario de membresía escribirá también en la hoja (o la hoja se sincronizará),
para que los Apps Script de recordatorios y certificados sigan funcionando.

## Datos de membresía: plan por etapas

1. **Ahora:** Google Sheets es la fuente de verdad. Los formularios, pagos y Apps Script siguen igual.
2. **Etapa 5 (cambio de plan, 19/12/2026):** en vez de sincronizar la hoja, el sistema nuevo **reemplaza** la hoja y los
   Apps Script (formularios, pagos, documentos, recordatorios, aniversarios y reportes). Se construye y se prueba en el
   staging con una copia de la hoja; la hoja real no se toca. Diseño completo en `miembros.md`.
3. **Salida a producción:** se carga la hoja real en Supabase, que pasa a ser la fuente de verdad, y se apagan los Apps Script.

## CMS: Sanity (decidido el 18/12/2026)

Ver `cms.md`. Se eligió por su panel amigable para personas no técnicas, el manejo de 4 idiomas en cada campo y su plan gratuito.
Se descartaron Payload (más trabajo técnico, panel menos cómodo en 4 idiomas) y Decap (poco cómodo en 4 idiomas).

Reparto de datos:
- **Sanity:** contenido público y editorial (páginas, noticias, Biblioteca, galería).
- **Supabase:** datos de personas (miembros, accesos, inscripciones ICDC, representantes, fichas del directorio).

Páginas del mapa del sitio: el texto vive en Sanity (tipo "Pages / Páginas"), y su campo "Dónde va" (`path`) es la dirección
del mapa (`about/history`, o `contact` para secciones sin subpáginas). `src/components/CmsContent.tsx` lo busca
(`src/sanity/pages.ts`, caché de 60 s); si no hay contenido, muestra el aviso "se está renovando" con enlaces al sitio viejo.
Título y resumen siguen saliendo de `src/content/site-map.ts`, porque también arman el menú. Noticias y páginas usan el mismo
`src/components/RichText.tsx`, que muestra tres o más fotos seguidas en cuadrícula.

## Biblioteca (31/12/2026)

Idea de Pablo: un espacio donde miembros y la ICF suben documentos y videos con información valiosa; la ICF los revisa,
les pone temas y define con el autor quién los puede ver.

- **Quién ve qué** (`src/lib/library/access.ts`): *todo público*; *Affiliates y miembros* (cualquier persona con algo
  vigente, Affiliates incluidos); *miembros* (membresía pagada vigente; opcionalmente solo ciertos tipos). El personal
  de la ICF ve todo. Quien no lo puede ver ve solo título, descripción y temas con un candado, para invitarle a entrar
  o unirse; el archivo y el enlace nunca llegan a su navegador.
- **Páginas:** una sola Biblioteca (Pablo, 01/01/2027: antes parecían tres). `/library` tiene un buscador grande,
  pestañas por público con color (todo público = leaf, Affiliates y miembros = sun, miembros = forest) y cuántos hay,
  filtros por tipo, idioma y tema, y un botón grande "¿Haces algo muy bien? Compártelo en la Biblioteca" arriba y
  abajo. Lo exclusivo sale con candado grande en la portada. `?who=public|affiliates|members` abre una pestaña; las
  páginas viejas "Biblioteca abierta", "Biblioteca para miembros" y "Recursos y archivo" redirigen ahí
  (`next.config.ts`). "Comparte tu conocimiento" (`/library/share`) es el formulario. Los videos de YouTube/Vimeo y los videos subidos se ven dentro de la tarjeta.
- **Subida** (`src/lib/library/upload.ts`, `src/components/library/`): **cualquier persona** (Pablo, 31/12/2026: p. ej.
  alguien de su equipo que no es miembro; la revisión filtra lo que no sirve). Quien entró queda identificado; quien no,
  escribe nombre y correo (sus archivos van a `uploads/guest/`, el aviso dice "not signed in" y en Sanity sale
  "(not signed in)"). Contra abusos: campo trampa para robots y límites por día en `audit_log` (con sesión 10; sin
  sesión 3 por correo y 3 por conexión —guardada cifrada— y 30 entre todas las visitas; los archivos empezados cuentan
  aparte, `library_upload_start`). Si algo falla se guarda el motivo (`library_upload_failed`) y se borra el archivo
  huérfano. Al pedir entrar desde la Biblioteca, el acceso regresa a la misma página (`/sign-in?next=`). Documentos (PDF,
  Word, PowerPoint, Excel) y videos (MP4, MOV, WebM) de hasta **50 MB** (límite por archivo del plan gratis de Supabase),
  o un enlace de YouTube/Vimeo para videos largos. El navegador sube el archivo **directo** al bucket **privado**
  `library` de Supabase con una dirección firmada (Vercel no acepta envíos grandes). Luego el servidor revisa que el
  archivo sea de esa persona (carpeta `uploads/<id de la persona>/`), de un tipo permitido y de menos de 50 MB, y crea
  el material en Sanity como "Por revisar". Cada envío queda en `audit_log` (acción `library_upload`).
- **Revisión:** aviso por correo a quien revisa (ajuste `notify_library`, hoy communications@; en Textos de los correos)
  con nombre, correo y enlace al panel; se le puede responder al autor. En `/studio`, lista "Library to review /
  Biblioteca por revisar"; el botón **"Approve & publish / Aprobar y publicar"** aprueba, pone la fecha de publicación
  y publica en un paso; antes traduce con DeepL los idiomas vacíos (título y descripción), para que salga en los 4 idiomas (si falla, publica igual y avisa). El enlace "Abrir el archivo para revisarlo" solo funciona para el personal de la ICF.
- **Videos exclusivos:** a quien no tiene acceso no le llega ninguna pista de dónde está el video (ni enlace, ni
  miniatura, ni la palabra YouTube; solo "Video" con candado). Quien sí lo ve podría compartir un enlace de
  YouTube/Vimeo: Pablo decidió (01/01/2027) que ese riesgo se acepta. Solo se recomienda "No listado" en YouTube para
  que no salga en búsquedas (aviso en el formulario y en el panel).
- **Archivos:** `/api/library/<id>` revisa permisos y responde con un enlace firmado de 1 hora (nunca la dirección
  permanente). Los archivos que el equipo sube directo en Sanity sí tienen dirección pública: lo exclusivo conviene
  subirlo desde el sitio.
- **Privacidad:** el contenido de Sanity es **público** (cualquiera puede consultar su API), así que ahí NO se guarda
  el correo de quien manda material, solo su nombre; el correo queda en Supabase (`audit_log`) y en el aviso. Por lo
  mismo, "Sube tus fotos" dejó de guardar el correo en Sanity (31/12/2026).
- **"Material nuevo desde tu última visita":** el navegador de cada persona guarda la fecha de su última visita a la
  Biblioteca (`localStorage`; sin cookies y sin mandar nada al servidor, `src/components/library/seen.ts`). Con eso:
  globo junto a "Biblioteca" en el menú ("Nuevo" en la primera visita, "+N" después), tarjeta abajo a la izquierda una
  vez por sesión con lo más reciente (no sale dentro de la Biblioteca) y marca "Nuevo" en las tarjetas. En la primera
  visita se marcan como nuevos los 3 más recientes. Lo más reciente sale de `/api/library/latest` (caché de 1 minuto).

## Galería de la comunidad

- Los miembros suben fotos desde "Sube tus fotos" (zona privada) con etiquetas, país y crédito, y confirman que tienen
  permiso para compartirlas (incluidas las personas que aparecen; especial cuidado con menores de edad).
- Cada foto entra a Sanity como **"Por revisar"**; el equipo editorial la aprueba o la rechaza. Solo las aprobadas se ven.
- Las fotos marcadas como "usar en fotos que rotan" alimentan las imágenes de distintas secciones del sitio, que cambian
  cada cierto tiempo (por ejemplo, en cada visita o cada día).
- **Cómo está hecho (19/12/2026):** `src/sanity/gallery.ts` lee las fotos aprobadas (caché de 1 minuto, etiqueta `gallery`)
  y arma las direcciones de imagen con el CDN de Sanity; el país se guarda como código ISO y se muestra traducido con
  `Intl.DisplayNames`, así no hay que escribir nombres en 4 idiomas. Página: `GalleryGrid` (filtros por etiqueta y país,
  vista ampliada con teclado). Portada: `PhotoColumns` muestra las fotos "que rotan" en columnas que suben despacio
  (no se mueven si la persona pidió menos movimiento en su sistema).
- **Subida (28/12/2026):** página "Sube tus fotos" (`/news/share-photos`, `src/components/gallery/`). Solo miembros
  vigentes (o personal de la ICF). El navegador achica cada foto (lado mayor 2400 px, JPEG) y la manda una por una a una
  acción del servidor que revisa tipo y tamaño (máx. 3 MB, que el archivo de verdad sea JPG/PNG/WebP), límite de 30 fotos
  al día por persona (`audit_log`, acción `photo_upload`) y la casilla de permiso. `src/lib/gallery-upload.ts` sube la
  imagen y crea el documento `galleryPhoto` en Sanity con estado "Por revisar", la descripción en el idioma de quien la
  subió y su correo en `uploadedBy` (solo lectura en el panel). Usa la llave `SANITY_WRITE_TOKEN` (solo en Vercel, permiso
  Editor); sin ella el formulario avisa que estará disponible pronto. Se escribe con la API HTTP de Sanity y no con su
  librería, para no cargar más código.
- **Revisión:** en el panel (`/studio`) la primera lista es **"Photos to review / Fotos por revisar"** (fotos con estado
  "Por revisar", las más nuevas arriba); se aprueban cambiando el estado y dando clic en Publish.
- **Fotos en la ficha:** quien sube elige a cuál de sus membresías (campamento, asociación o empresa) se ligan las fotos
  (`memberId` en Sanity; el servidor revisa que sea suya). Las aprobadas salen también en la ficha pública de ese miembro
  (`/member-list/<id>`), además de la galería.
- Regla de la ICF: **sin logos de campamentos** impresos en las fotos (se recorta la orilla o se quita la foto).

## Mi información

Tras entrar con correo + código, cada persona edita **solo sus propios datos** y su ficha del directorio.
Los cambios **se publican al instante** (decisión de la ICF, 18/12/2026): cada campamento es responsable de su información.
El directorio y "Mi información" muestran un aviso de deslinde de responsabilidad de la ICF.

Solo los **miembros** pueden subir fotos a la galería (no visitantes), para evitar fotos inadecuadas o sin permiso.

**Ficha y logo (28/12/2026):** los campamentos, asociaciones y empresas suben su logo (o una foto) desde "Mi información";
se guarda en el almacenamiento público `logos` de Supabase (`members.logo_path`; la vista `member_status` no lo trae,
se lee aparte de `members`). Cada membresía vigente que aparece en la Lista de miembros tiene su **ficha pública** en
`/member-list/<id>` (`memberProfile()` en `src/lib/members/directory.ts`): logo, lugar, año de fundación, descripción,
"Somos", "Intereses", botón al sitio web (`nofollow`) y el aviso de responsabilidad. Las individuales, las vencidas,
los prospectos y las que quitaron la casilla del directorio no tienen ficha (404). "Mi información" enlaza a la ficha o
explica por qué no se ve.

**Selector de idioma:** lee la dirección dentro de un `Suspense` (necesario en páginas con dirección variable como la
ficha; ver `use-pathname.md` en la documentación de Next.js).
