# Mapa del sitio nuevo

Propuesta del 18 de diciembre de 2026 (ajustada el mismo día con los comentarios de la ICF), basada en el [inventario](inventario.md) del sitio actual.
**Pendiente: aprobación del comité.**

El mapa vive en el código en `src/content/site-map.ts`: ahí están el menú, los títulos en los 4 idiomas y qué páginas del
sitio viejo se juntan en cada página nueva. Cambiar el menú = cambiar ese archivo.

## Idea general

El sitio actual tiene 106 páginas en una estructura que creció con los años. La propuesta las ordena en
**6 secciones en el menú**, más **Contacto** (arriba, junto a los idiomas) y el botón **Acceso**:

| Menú | Páginas | Qué junta del sitio actual |
|---|---|---|
| **Sobre la ICF** | Quiénes somos · Historia y la mariposa · Consejo y gobierno · Voluntariado · Informe anual · Para madres y padres | About ICF, History, Governance, Board 2026–2029, Volunteers, Annual Report, Parents |
| **Programas** | Congreso (ICC) · Curso de Directores (ICDC), con sus subpáginas en el menú: **Inscripción** 📝 · **Comunidad de alumni** 🔒 · **Buscar egresados** (buscador y verificación de certificados) · ICF Academy · Tours de estudio · Premios · Youth Achievement Award · Fondo Bowker · Investigación | ICF Programs y sus subpáginas; las 7 páginas de premiados por año se vuelven una sola lista |
| **Membresía** | Tipos y cómo unirte 📝 · Red de asociaciones · **Zona de representantes de asociaciones** 🔒📝 · Empresas afiliadas · Patrocinadores Premium 📝 · **Aniversarios de miembros** (en vivo) | Membership, How to join, solicitud, Association Network, Business Affiliates, Premium Supporter |
| **Campamentos miembros** | Directorio de los campamentos miembros de la ICF en el mundo, **por país** (por ciudad solo si el nuevo formulario de membresía la pide) | Nuevo |
| **Biblioteca** | Una sola página con pestañas (todo público · Affiliates y miembros 🔒 · miembros 🔒) · Comparte tu conocimiento | Camp Resources, Research, episodios de ICF Academy, material de COVID-19 (todo llega a `/library`) |
| **Noticias y medios** | Últimas noticias · Boletín · Comparte tu historia · **Galería de la comunidad** · **Sube tus fotos** 🔒📝 · Videos · Sala de prensa | News (244 entradas), E-Newsletter, Your Stories, ICF Media (galerías de fotos), Press Room |

🔒 = zona privada · 📝 = formulario conectado a la base de datos

En el pie de página: Contacto, Aviso de privacidad, Términos de uso y el aviso de marca del logo.

Además, al entrar con **Acceso**, cada persona tiene **Mi información** (`/account`): edita sus datos de contacto y su ficha
en "Campamentos miembros" (nombre, país, sitio web, descripción, logo o foto).

El detalle completo (qué URL vieja va a cada página nueva) está en `src/content/site-map.ts` y en `inventario/contenido.csv`.

## Zonas privadas

No hay un "área de miembros" separada: las zonas privadas viven dentro de cada sección, junto a su parte pública.
Se entra desde el botón **Acceso** con el correo registrado y un código de un solo uso (sin contraseñas).

| Zona | Quién entra | Dónde |
|---|---|---|
| Material de la Biblioteca para Affiliates o miembros | Se ve en la lista con candado; solo lo abre quien tiene acceso (y, si se eligió, solo ciertos tipos de membresía) | Biblioteca |
| Comunidad de alumni del ICDC | Personas que tomaron el ICDC | Programas |
| Zona de representantes de asociaciones | Representantes de asociaciones nacionales o regionales | Membresía |
| Sube tus fotos | Miembros de la ICF | Noticias y medios |
| Mi información | Cualquier persona con acceso (edita solo sus propios datos) | Botón Acceso |

## Formularios conectados a la base de datos

| Formulario | Alimenta |
|---|---|
| Solicitud y renovación de membresía | Base de miembros (hoy Google Sheets; después Supabase) |
| Inscripción al ICDC | Registro de participantes; al terminar el curso, pasan a ser alumni con acceso a la comunidad |
| Registro de asociaciones y representantes | Red de asociaciones (directorio público) y acceso a la zona de representantes |
| Solicitud de Patrocinador Premium | Base de miembros |
| Mi información (editar datos y ficha) | Base de miembros y directorio "Campamentos miembros" |
| Sube tus fotos (con etiquetas) | Galería (Sanity), pendiente de aprobación |

## Páginas que se actualizarán solas

Marcadas en el sitio con "Se actualiza sola con la base de miembros":

- **Lista de miembros / Member List** (`/member-list`): campamentos, asociaciones, individuales y Business Affiliates, en vivo, vigentes o también vencidas.
- **Red de asociaciones**: lista de asociaciones miembro.
- **Empresas afiliadas** y **Patrocinadores Premium**: perfiles a partir de la base de membresías.
- **Premios**: lista de premiados por año.
- **Galería de la comunidad**: fotos aprobadas, con filtro por etiqueta (campamento, alberca, ICDC, ICC…).
- **Fotos que rotan**: las fotos de la galería marcadas para ello aparecen y van cambiando en distintas secciones del sitio
  (portada, encabezados de sección, "Campamentos miembros").

## Direcciones (URLs)

- Cada idioma tiene su prefijo: `/en/...`, `/es/...`, `/ru/...`, `/zh/...`. La dirección es la misma en los 4 idiomas
  (por ejemplo `/es/membership/join` y `/zh/membership/join`).
- Las direcciones del sitio viejo (`/icf-programs/awards/...`, `/titulo-de-noticia/`) se redirigirán a las nuevas
  en la salida a producción (etapa 7).

## Mientras se migra el contenido

Cada página nueva muestra un aviso "Esta página se está renovando" con enlaces a las páginas del sitio actual
donde está ese contenido hoy. Así el comité puede revisar la estructura sin esperar a que todo el contenido esté migrado.

## Preguntas para el comité

1. ¿Los nombres de las 6 secciones del menú son claros?
2. ¿Falta alguna página importante o sobra alguna?
3. ¿"Para madres y padres" va en "Sobre la ICF" o merece estar en otro lugar?
4. ¿Queremos el calendario de eventos como página propia? (Hoy existe pero está vacío.)
5. ~~Cambios en "Mi información": ¿al instante o con revisión?~~ **Decidido (18/12/2026): al instante.** Cada campamento
   es responsable de su información; el directorio y "Mi información" muestran un aviso de que aparecer en el listado
   no hace a la ICF responsable del campamento. Para no sugerir que la ICF recomienda campamentos, la sección se llama
   **"Campamentos miembros"** ("encuentra campamentos en el mundo que son miembros de la ICF"), no "Encuentra un campamento".
