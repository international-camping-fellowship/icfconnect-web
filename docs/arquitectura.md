# Arquitectura

## Piezas

| Pieza | Herramienta | Estado |
|---|---|---|
| Sitio web | **Next.js** (React), en este repositorio | Funcionando (página temporal) |
| Idiomas | Rutas por idioma: `/en`, `/es`, `/ru`, `/zh` | Funcionando |
| Hosting + staging | **Vercel**: cada cambio genera un enlace de vista previa | Por crear |
| Contenido editorial | CMS con soporte de varios idiomas | Por decidir (etapa 3) |
| Miembros, accesos y datos | **Supabase** (base de datos y acceso por código de correo) | Por crear (etapa 5) |
| Membresías hoy | Google Sheets + Apps Script + Stripe / PayPal | Se mantiene por ahora |
| Dominio | Registrado en NameSilo (en transferencia a una cuenta de la ICF); DNS en Hetzner | Sin cambios hasta la etapa 7 |

## Idiomas

- El inglés es el idioma por defecto.
- Quien entra a `icfconnect.net/` es enviado al idioma de su navegador si es uno de los 4; si no, al inglés (`src/proxy.ts`).
- Los textos fijos de la interfaz están en `src/app/[lang]/dictionaries/`.
- El contenido editorial vivirá en el CMS, con una versión por idioma.

## Acceso para miembros

No hay cuentas ni contraseñas. El acceso funciona así:

1. La persona escribe su correo en "Área de miembros".
2. El sistema busca ese correo en la base de miembros:
   - **No es miembro** → se le dice que no tiene acceso y se le invita a hacerse miembro.
   - **Es miembro** → se le envía un código de 6 dígitos al correo (Supabase Auth, "email OTP").
3. Con el código entra. Su sesión dura un tiempo y luego se le vuelve a pedir el código.
4. Lo que puede ver depende de su **tipo de membresía** (niveles de acceso).

Esto además confirma que el correo registrado del miembro funciona.

Nota: responder "no eres miembro" permite saber si un correo está en la base. Para la ICF es aceptable; está documentado
por si en el futuro se quiere un mensaje neutro ("si eres miembro, te llegará un código").

## Datos de membresía: plan por etapas

1. **Ahora:** Google Sheets es la fuente de verdad. Los formularios, pagos y Apps Script siguen igual.
2. **Etapa 5:** una sincronización copia la hoja a Supabase (solo lectura) para que el sitio sepa quién es miembro y de qué tipo.
3. **Después:** pagos, recordatorios y certificados se mueven al sistema nuevo y Supabase pasa a ser la fuente de verdad.

## CMS: opciones a decidir en la etapa 3

Requisitos: fácil para 3 personas no técnicas, 4 idiomas, buen costo para una organización sin fines de lucro.

- **Sanity:** panel en la nube muy amigable, buen manejo de idiomas, plan gratuito para equipos pequeños.
- **Payload:** se instala dentro de este mismo proyecto y guarda el contenido en la base de Supabase; sin servicio extra, pero más trabajo técnico.
- **Decap / archivos en el repositorio:** el más simple y gratuito, pero menos cómodo para editar en 4 idiomas.
