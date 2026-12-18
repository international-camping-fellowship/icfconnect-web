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

## Pasos para conectarlo (una sola vez)

### 1. Crear la cuenta y el proyecto
1. Entra a **https://www.sanity.io/login** y elige **Sign up**. Usa el **correo de la ICF** (puedes entrar con Google si es una cuenta de Google).
2. Si te pregunta por un plan, elige **Free**.
3. En **https://www.sanity.io/manage** da clic en **Create new project** (o "New project").
   - Nombre: **ICF Connect**
   - Dataset: deja **production** y que sea **public** (las noticias y páginas son públicas; lo privado no se guarda aquí).
4. Al crearlo verás el **Project ID** (unas 8 letras y números, por ejemplo `a1b2c3d4`). **No es secreto.** Cópialo.

### 2. Permitir que el sitio use el proyecto
1. En el proyecto, ve a **API → CORS origins → Add CORS origin**.
2. Agrega `https://icfconnect-web.vercel.app` y marca **Allow credentials**. Guarda.
3. Repite con `http://localhost:3000` (para pruebas), marcando también **Allow credentials**.
4. Después, en la salida a producción, se agregará `https://www.icfconnect.net`.

### 3. Decirle a Vercel cuál es el proyecto
1. En Vercel, entra al proyecto **icfconnect-web → Settings → Environment Variables**.
2. Agrega `NEXT_PUBLIC_SANITY_PROJECT_ID` con el Project ID, para todos los entornos.
3. Agrega `NEXT_PUBLIC_SANITY_DATASET` con el valor `production`.
4. Ve a **Deployments**, abre el último y elige **Redeploy**.

### 4. Invitar al equipo editorial
En **sanity.io/manage → el proyecto → Members → Invite members**, invita a las 3 personas (el plan gratuito incluye
varios usuarios). Rol sugerido: **Editor**. Deja a dos personas de la ICF como **Administrator**.

## Para Claude

- Configuración: `src/sanity/config.ts`; tipos de contenido: `src/sanity/schemaTypes/`; datos públicos del proyecto: `src/sanity/env.ts`.
- Validar los tipos de contenido: `NEXT_PUBLIC_SANITY_PROJECT_ID=<id> npx sanity schema validate`.
- Para leer o escribir contenido desde una sesión de Claude, el entorno debe permitir el host `<projectId>.api.sanity.io`
  (y para el panel en el navegador, también `*.sanity.io`, `core.sanity-cdn.com`). Para escribir (migración) hace falta un
  token de API con permiso de escritura, que se guarda como secreto, **nunca** en el repositorio.
