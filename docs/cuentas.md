# Cuentas y servicios

**Aquí nunca van contraseñas, llaves ni códigos.** Solo qué existe, con qué correo y quién lo administra.
Las contraseñas se guardan en el gestor de contraseñas de la ICF.

Regla: toda cuenta va a nombre de la ICF (correo institucional) y tiene **al menos dos administradores**.

| Servicio | Para qué | Cuenta / organización | Administradores | Estado |
|---|---|---|---|---|
| GitHub | Código del sitio (repositorio **público**) | Organización `international-camping-fellowship` | 2 owners | ✅ Creada |
| App de Claude en GitHub | Que Claude trabaje en el repositorio | Instalada en la organización | — | ✅ Instalada |
| Vercel | Hosting y staging (plan Hobby, gratis) | Cuenta "ICF Connect", correo de la ICF | 1 (Hobby no permite más) | ✅ Proyecto `icfconnect-web` publicado en https://icfconnect-web.vercel.app |
| DeepL (API Free) | Traducción automática en el panel (botón "Traducir"), 500,000 caracteres al mes gratis | — (correo de la ICF) | — | ✅ Creada; llave en Vercel como `DEEPL_API_KEY` |
| Sanity: llave `migracion-claude` | Permiso de escritura temporal para la migración (en el entorno de Claude, nunca en el repositorio) | Proyecto `8z5zhs0u` | — | 🗑️ Borrada el 19/12/2026 al terminar la migración de noticias y páginas (si hace falta otra vez, se crea una nueva) |
| Supabase: llave personal para Claude | Aplicar cambios a la base (migraciones) desde las sesiones de Claude. Guardada como secreto de red del entorno de Claude "icfconnect-web" para `api.supabase.com` (26/12/2026); la variable vieja `SUPABASE_ACCESS_TOKEN` del entorno ya no sirve y se puede borrar | Cuenta de Supabase de la ICF | — | ✅ En uso |
| Supabase | Base de miembros y acceso | Organización "International Camping Fellowship", proyecto `icfconnect` (plan Free), correo de la ICF | 1 (falta un segundo administrador) | ✅ Creado el 19/12/2026. Auth: sin registros públicos y sin correos propios (los manda el sitio), ver `arquitectura.md`. Almacenamiento privado (bucket `private`, 21/12/2026): guía, logos, firmas, certificados y facturas. Tarea programada `pg_cron` "membership-quarter-snapshot" (22/12/2026). Bucket público `logos` (26/12/2026): logos de Business Affiliates. Bucket privado `library` (31/12/2026): documentos y videos de la Biblioteca, hasta 50 MB cada uno (el plan Free guarda 1 GB en total) |
| Google Workspace (icdc@) | Correos del ICDC | Contraseña de aplicación de icdc@ para Vercel (`ICDC_SMTP_USER`, `ICDC_SMTP_PASSWORD`) | — | ✅ Guardada en Vercel el 28/12/2026 (si se revoca, los correos del ICDC vuelven a salir de membership@ como "ICF ICDC") |
| Google Workspace (membership@) | Envío de correos del sitio | Contraseña de aplicación "icfconnect-web" de membership@, guardada solo en Vercel (`SMTP_PASSWORD`) | — | ✅ Creada el 19/12/2026 (si se revoca, el sitio deja de mandar correos) |
| Sanity: llave de escritura para Claude | Cambios en bloque del contenido (enlaces al sitio viejo, archivos copiados). Guardada como secreto de red del entorno de Claude "icfconnect-web" para `8z5zhs0u.api.sanity.io`, nunca en el repositorio | Proyecto `8z5zhs0u` | — | ✅ Creada por Pablo el 22/12/2026. Borrarla en sanity.io/manage → API → Tokens cuando ya no se necesite |
| Sanity: llave `subida-de-fotos` | Permiso Editor para que "Sube tus fotos" cree fotos "Por revisar" en la Galería. Va en Vercel como `SANITY_WRITE_TOKEN`, nunca en el repositorio | Proyecto `8z5zhs0u` | — | ✅ Creada por Pablo y cargada en Vercel el 28/12/2026 |
| Sanity | Panel editorial (CMS) | Proyecto "ICF Connect" (`8z5zhs0u`), correo de la ICF | 1 (falta un segundo administrador) | ✅ Creado. Prueba Growth de 30 días; pasa solo a Free sin tarjeta |
| NameSilo | Registro del dominio `icfconnect.net` | Cuenta nueva de la ICF | — | ⏳ Transferencia en curso |
| Hetzner | DNS de `icfconnect.net` | — | — | ✅ Con acceso |
| WordPress actual | Sitio actual (fuente del contenido) | — | — | ✅ Con acceso de administrador |
| Google Sheets + Apps Script | Membresías, recordatorios y certificados | — | — | ✅ En uso |
| Stripe / PayPal | Pagos de membresía | — | — | ✅ En uso |
