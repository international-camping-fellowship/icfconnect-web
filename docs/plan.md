# Plan del proyecto

Última actualización: 1 de enero de 2027.

El sitio actual (WordPress) **sigue funcionando** hasta el día de la salida a producción (etapa 7).

## Etapa 1: Cimientos ✅
- [x] Organización de GitHub `international-camping-fellowship`
- [x] Repositorio `icfconnect-web`
- [x] Base del sitio (Next.js) con los 4 idiomas y una página temporal
- [x] Documentación inicial
- [x] Staging oculto a buscadores (solo producción se deja indexar; ver `arquitectura.md`)
- [x] Cuenta de Vercel (plan Hobby, gratis) con correo de la ICF
- [x] Hacer público el repositorio (el plan gratuito de Vercel no acepta repositorios privados de organizaciones)
- [x] Importar el repositorio en Vercel
- [x] Staging visible en https://icfconnect-web.vercel.app (revisado en los 4 idiomas, también sin sesión iniciada)

## Etapa 2: Inventario del sitio actual
- [x] Inventario automático de páginas, entradas y archivos (`docs/inventario.md`, `scripts/inventario-wordpress.py`)
- [x] Lista de URLs actuales (para las redirecciones): `docs/inventario/contenido.csv`
- [x] Propuesta automática de qué migrar, archivar o eliminar
- [ ] **Revisión del comité** de esa propuesta (en `docs/inventario/contenido.csv`)
- [ ] Copia completa del WordPress (base de datos y carpeta `wp-content/uploads`), para la migración y como respaldo
- [ ] Revisar los registros DNS actuales en Hetzner, sobre todo los de **correo** (MX, SPF, DKIM)

## Etapa 3: Diseño y estructura ← *estamos aquí*
- [x] Propuesta de mapa del sitio (`docs/mapa-del-sitio.md`, `src/content/site-map.ts`)
- [x] Propuesta de diseño visual en el staging (`docs/diseno.md`): portada, secciones, páginas y acceso de miembros
- [ ] **Aprobación del comité** del mapa del sitio y del diseño
- [ ] Revisión de las traducciones al ruso y al chino por hablantes nativos
- [x] Logo oficial en vectorial convertido para la web; ™ en los logos y aviso de marca en el pie de página
- [x] Fotos del sitio actual autorizadas; precios de membresía confirmados
- [x] Ajuste de estructura: Biblioteca (abierta + miembros), zonas de alumni del ICDC y de representantes de asociaciones, Campamentos miembros (antes "Encuentra un campamento")
- [ ] Recibir más fotos de la ICF (campamentos de distintos países, ICDC, congresos)
- [x] Elegir el CMS: **Sanity** (ver `cms.md`); panel configurado en el código en `/studio`
- [x] Crear la cuenta y el proyecto de Sanity con el correo de la ICF (`8z5zhs0u`) y configurar CORS
- [x] Conectar el panel `/studio` al proyecto
- [x] El sitio muestra las noticias publicadas en Sanity (portada, "Últimas noticias" con botón "Ver más" y página de cada noticia); si falta un idioma, se muestra en inglés con un aviso
- [x] Traducción automática: botón "Traducir" en el panel con DeepL, plan gratuito (llena idiomas vacíos como borrador; ver `cms.md`)
- [x] Crear la cuenta de DeepL API Free de la ICF y guardar `DEEPL_API_KEY` en Vercel (probado: primera noticia traducida a los 4 idiomas)
- [ ] (Opcional, requiere aprobación del Board por costo) Usar Claude para traducir
- [ ] Invitar al equipo editorial al panel

## Etapa 4: Migración del contenido (empezada en paralelo; ver `migracion.md`)
- [x] Script de migración de noticias (`scripts/migrar-noticias.ts`): 234 noticias convertidas y revisadas
- [x] Llave de escritura de Sanity en el entorno de Claude (temporal; borrada el 19/12/2026)
- [x] Subir las 234 noticias con traducción a es / ru / zh (traduce Claude en la sesión, de la más reciente a la más antigua)
  - [x] 2026: 52 noticias traducidas, revisadas y subidas al panel (se ven en el staging)
  - [x] 2025 y anteriores: 182 noticias traducidas, revisadas y subidas (dudas para revisión nativa en `migracion/notas-revision.md` de la rama `migracion-traducciones`)
- [ ] Revisión de las traducciones por alguien que hable el idioma (ver `migracion/notas-revision.md` en la rama `migracion-traducciones`)
- [x] (revisado 01/01/2027: ya ninguna noticia ni página enlaza a `icfconnect.net/wp-content/...`) PDFs y videos enlazados desde las noticias siguen apuntando a `icfconnect.net/wp-content/...`: pasarlos al panel antes de apagar el WordPress (dos banners eran PDF y no se pasaron como imagen: `2025/04/Mongolia-national-meeting-banner.pdf` y `2025/12/camp-caucus-banner.pdf`)
- [ ] Decidir las 10 noticias marcadas "archivar" o "revisar"
- [x] Páginas: pasar las 87 marcadas "migrar", agrupadas según el mapa del sitio, con traducción (25 páginas nuevas, `scripts/migrar-paginas.ts`)
- [ ] Decidir dónde van: eventos (`/events/...`) y las introducciones de Programas y Membresía (ver `migracion.md`)
- [ ] Decidir cómo nombrar a Taiwán en chino en la lista de Premios (ver `migracion.md`)
- [ ] Recortar o revisar las páginas largas (Premios, Congreso, Academy): hoy juntan todo lo que había en el sitio viejo
- [ ] Fotos de la ICF (ZIP de ≈900 MB): recibirlas en un repositorio **privado**, elegir y subir a la Galería del panel
  - [x] Recibidas en `icf-fotos` (privado) y revisadas: 79 elegidas y optimizadas (59 para rotar), ver `galeria/LEEME.md` en ese repositorio
  - [x] Subidas al panel como fotos aprobadas (`scripts/subir-galeria.ts`), sin logos de campamentos
  - [x] Mostrar la Galería en el sitio: página con filtros y vista ampliada, y fotos que rotan en la portada
- [x] Mapa de redirecciones 301 de URLs viejas a nuevas: las 350 del inventario, probadas una por una (`scripts/generar-redirecciones.ts` → `src/content/redirects.json`, las usa `src/proxy.ts`; 01/01/2027). Volver a correr el script si se migran más noticias o páginas
- [x] Revisión en celular de las 42 páginas principales en los 4 idiomas (168 en total): todas abren; se corrigió un enlace largo que se salía de la pantalla (01/01/2027). Las descripciones de los Business Affiliates quedan en el idioma en que cada empresa las escribió
- [x] "Red de asociaciones" se actualiza sola: lista en vivo de las asociaciones con membresía vigente (01/01/2027). La lista fija "List of Camp Associations Around the World" del texto del panel es un directorio general; el equipo decide si la deja
- [x] Fotos que rotan en los encabezados de cada sección: su foto y 3 de la galería marcadas "usar en las fotos que rotan" (01/01/2027)
- [ ] Premium Supporters y Premios en automático: hoy la base no guarda quién es Premium Supporter ni los premios como datos; habría que agregarlo (decisión de la ICF)
- [ ] Al cambiar el dominio: los archivos viejos `icfconnect.net/wp-content/...` (PDFs e imágenes que otros sitios enlazan) dejarán de existir; el contenido del sitio nuevo ya no los usa. Decidir si se deja el WordPress un tiempo en otro subdominio o se aceptan esos enlaces rotos

## Etapa 5: Miembros, formularios y zonas privadas (diseño en `miembros.md`)
- [x] Proyecto de Supabase con correo de la ICF
- [x] Llaves de Supabase y correo de membership@ (contraseña de aplicación) en Vercel; desvío de prueba a la dirección de la ICF; revisado con `/api/estado` (19/12/2026)
- [x] Revisar la hoja de membresías (copia) y sus Apps Script; diseño para reemplazarlos (`miembros.md`)
- [x] Logos con ™ y guía de marca 2026 (quién puede usar el logo y con qué frases; ver `diseno.md`)
- [x] Board: primeros cambios a la guía (Member Emeritus y Premium Supporters, "Our brand identity", "Usage by membership type", excepción con confirmación por escrito)
- [x] **Board:** aprobación final de la guía de marca 2026 (avisado por Pablo el 22/12/2026)
- [ ] Confirmar que la guía que se manda por correo es la versión final aprobada (con la fecha de aprobación en su última página); si cambió, volver a subirla
- [x] Fase 1: tablas (migraciones 0001 y 0002 aplicadas), carga de la copia de prueba, acceso con correo + código, "Mi información", panel de consulta (19/12/2026)
- [x] Rol del panel: `membership` para membership@icfconnect.net (19/12/2026; ver `miembros.md`)
- [x] Panel: agregar miembros (pagos por transferencia o que junta otra persona), renovar, editar, contactos, "vencen pronto" (19/12/2026)
- [ ] ICF: revisar las listas de "Somos" e "Intereses" (`miembros.md`, "Panel de membresías")
- [ ] Probar en el staging el acceso con un correo real de la copia (el código llega a la dirección de prueba)
- [ ] Lista de posibles duplicados para que la ICF los limpie en la hoja (archivo, nunca en el repositorio)
- [x] Mi información: subir logo o foto de la ficha (almacenamiento público `logos` de Supabase) (28/12/2026)
- [x] Fase 2 en el panel: certificado, factura, logos ™, guía de marca y correo de bienvenida o renovación desde membership@; avisos al tesorero por donaciones (Butterfly y Bowker) y por Business Affiliate nuevo; textos editables en `/admin/emails`; reportes en Excel por fechas (21/12/2026)
- [ ] ICF: revisar los textos de los correos y la explicación de cada fondo (la "i" del formulario)
- [ ] Probar en el staging un alta real del panel (todo llega a la dirección de prueba)
- [ ] Formulario público (fase 3): poner la "i" de los fondos y el aviso de que el correo sirve para entrar
- [ ] Guía aprobada: cambiar en la carpeta LOGOS de Drive (la que usa hoy el Apps Script) los logos de 2011 sin ™ por los nuevos (lo hace la ICF; Claude no ve esa unidad compartida)
- [x] Aviso a membership@ en cada alta o renovación del panel, aunque no se mande el paquete (22/12/2026)
- [x] Borrar membresías desde el panel (pruebas y duplicados), con copia en la bitácora (22/12/2026)
- [x] Contactos extra: el titular agrega hasta 3 que reciben noticias; solo el titular entra a la zona de miembros (22/12/2026)
- [x] Foto trimestral automática de la membresía y "Reporte para el Board" (`/admin/board`) comparando trimestres (22/12/2026)
- [x] Aniversarios en vivo (`/admin/milestones`) y filtro por país y "vencen en 90 días" en el panel (22/12/2026)
- [x] Los ~745 registros sin fecha de inicio que vencieron el 30/12/2025 son **prospectos** (nunca fueron socios; venían de una base vieja para invitarlos): marcados con `members.prospect`, fuera de "vencidas", del directorio y de los reportes (23/12/2026)
- [x] "Campamentos miembros" en vivo: buscar por nombre, tipo y país; vigentes o también vencidas, con su fecha de término (23/12/2026)
- [x] "Reports" del panel se llama ahora "Payment reports" / "Reportes de pagos" (23/12/2026)
- [x] Ningún enlace al sitio viejo (23/12/2026): en el CMS, las páginas apuntan al sitio nuevo, 68 archivos (PDF, videos) se copiaron a Sanity y se quitaron los enlaces a formularios del ICC, eventos viejos y 10 archivos que ya no existían. El aviso "se está renovando" ya no enlaza al sitio viejo
- [x] "Member List" / "Lista de miembros" (antes "Campamentos miembros", `/member-camps` redirige): incluye membresías individuales; los Affiliates no (23/12/2026)
- [ ] Al lanzar (etapa 7): redirigir las direcciones viejas de icfconnect.net (páginas: `oldUrls` del mapa del sitio; noticias: `oldUrl` en Sanity) a las nuevas, para enlaces de otros sitios y Google
- [ ] Formularios propios: alta y renovación de membresía (fase 3), inscripción al ICDC, nominaciones (premios y Board). El ICC ya no se inscribe con la ICF
- [ ] Avisar qué correos rebotan (buzón de membership@) y listar esos miembros, del que venció más recientemente al más viejo
- [ ] Mandar a los contactos extra las noticias de la ICF (cuando exista el boletín) y decidir si reciben copia de los recordatorios
- [x] Fase 3: formulario único de alta y renovación, solicitudes y confirmación de pago en el panel; renovar antes de tiempo no acorta la membresía (26/12/2026)
- [x] Guía de marca 2026 publicada (PDF en Sanity, 4 idiomas) en Historia, "How to join" y Membresía (26/12/2026)
- [ ] Fase 3: pagos con Stripe y PayPal (falta que la ICF consiga las llaves de prueba)
- [x] Formulario: aviso de duplicados antes de enviar, país una sola vez, contactos extra e intereses, donativos de Affiliates, logo y texto de Business Affiliates con su página en vivo (26/12/2026)
- [ ] ICF: escribir en `/admin/emails` las instrucciones de pago (datos bancarios) que recibe el solicitante
- [x] Fase 4: recordatorios, aniversarios (con página pública) y retención anual para el Board; tarea diaria con pg_cron (28/12/2026)
- [ ] Al lanzar: prender las tareas automáticas en el panel **el mismo día** en que se apague `sendMembershipEmails` y `runMembershipAnniversaries` del Apps Script, y cambiar `cron_url` a icfconnect.net
- [ ] ICF: poner en `notify_milestones` (Textos de los correos) el correo de la Secretaría y revisar los textos de los recordatorios
- [x] Fase 5: ICDC: talleres, inscripción con referencias, panel propio para icdc@ y organizadores, certificados con número verificable, alumni, Train the Trainers con niveles, buscador público (27/12/2026)
- [x] ICDC: contraseña de aplicación de icdc@ guardada en Vercel (`ICDC_SMTP_USER`, `ICDC_SMTP_PASSWORD`) (28/12/2026)
- [x] Rol `admin` para pcasas@icfconnect.net: ve el panel de membresías y el del ICDC (28/12/2026)
- [x] ICDC agrupado en el menú con sus subpáginas; rol `icdc` para Simon Sambrano (icdc@ y ssambrano@) (28/12/2026)
- [ ] ICDC: Simon sube su firma en el panel y se cargan listas de alumni pasados si aparecen
- [ ] Sincronizar la hoja de Google Sheets de membresías → Supabase (solo lectura)
- [x] Acceso por correo + código, con grupos: miembros (por tipo), alumni del ICDC, representantes de asociaciones
- [x] Biblioteca: miembros y la ICF suben documentos y videos cortos (o enlaces de YouTube/Vimeo); la ICF revisa, pone temas y define quién lo ve (todo público, Affiliates o miembros); aviso visual de material nuevo desde la última visita (31/12/2026)
- [x] "Comparte tu conocimiento" abierto a cualquier persona (no solo miembros), con límites contra spam; al entrar desde la Biblioteca se regresa a la misma página (31/12/2026)
- [x] Biblioteca en una sola página: buscador, pestañas de colores por público, candado visible, botón grande para compartir; se quitaron "Biblioteca abierta", "Biblioteca para miembros" y "Recursos y archivo" (01/01/2027)
- [x] "Aprobar y publicar" traduce solo los idiomas vacíos (31/12/2026)
- [ ] ICF: decidir quién revisa la Biblioteca (hoy el aviso va a communications@) y subir el primer material para que no arranque vacía
- [ ] Si la Biblioteca crece mucho: el plan gratis de Supabase guarda 1 GB en total; más espacio es Supabase Pro (requiere aprobación del Board)
- [ ] Formulario de membresía conectado a la base de datos (sin romper la hoja ni sus Apps Script)
- [x] Formulario de inscripción al ICDC (27/12/2026)
- [ ] Contenido de la comunidad de alumni del ICDC
- [ ] Registro de asociaciones y representantes, y su zona privada (en pausa: Pablo, 28/12/2026, "todavía está muy verde")
- [ ] Campamentos miembros con los campamentos miembros reales, por país (ciudad, si el nuevo formulario de membresía la incluye)
- [x] Mi información: cada persona edita sus datos y su ficha del directorio (se publica al instante, con aviso de responsabilidad); ficha pública de cada campamento, asociación o empresa en `/member-list/<id>` (28/12/2026)
- [x] Sube tus fotos: formulario con etiquetas → galería en Sanity con aprobación (28/12/2026)
- [x] Pablo: llave `subida-de-fotos` de Sanity en Vercel como `SANITY_WRITE_TOKEN` (28/12/2026)
- [ ] Fotos que rotan en distintas secciones del sitio, desde la galería aprobada
- [x] Dos propuestas de diseño más moderno (A inmersiva, B editorial); Pablo eligió la inmersiva (28/12/2026)
- [x] Dos opciones inmersivas con fondo cálido de bosque, página interior de muestra y 3 formas de mostrar fotos (`/preview/1`, `/2`, `/interior`, `/photos`; ver `diseno.md`) (28/12/2026)
- [x] Pablo eligió la opción Bosque y las fotos en columnas; aplicada a la portada y a todas las páginas, con fondo de bosque tupido (verde en fondos claros, beige en verdes); pruebas borradas (28/12/2026)
- [x] Correo "Vence hoy" el mismo día del vencimiento (28/12/2026)
- [x] Portada: cifras y franja hablan de los campamentos en el mundo (más de 100 países), con espacio propio para los miembros (28/12/2026)
- [ ] Revisar con la ICF los demás textos de la portada (título y presentación) con el mensaje de la industria
- [ ] Red de asociaciones, Empresas afiliadas, Patrocinadores Premium y Premios actualizándose solos

## Etapa 6: Revisión
- [ ] Revisión del comité en staging
- [ ] Pruebas en celular y en los 4 idiomas

## Etapa 7: Salida a producción
- [ ] Evaluar si la ICF aplica al Open Source Program de Vercel (créditos para Pro; convocatoria reabre en enero de 2027) o escribir a sponsorships@vercel.com
- [ ] **Decisión de la asociación** sobre el hosting de producción (Vercel Pro, que permitiría volver a hacer privado el repositorio, u otra opción)
- [ ] Poner `SITE_IS_PRODUCTION=true` en las variables de entorno del hosting de producción
- [ ] Bajar el TTL de los registros DNS unos días antes
- [ ] Respaldo completo del WordPress
- [ ] Apuntar `icfconnect.net` a Vercel **conservando los registros de correo**
- [ ] Verificar redirecciones y certificado SSL
- [ ] Dejar el WordPress viejo accesible unas semanas (por ejemplo en `old.icfconnect.net`)

## Ideas para más adelante
- [ ] **Intercambios**: un espacio para que campamentos de distintos países se encuentren y coordinen intercambios
      de staff o de campers (publicar ofertas y búsquedas, por país y fechas, con contacto entre campamentos miembros).

## Después: Pagos y automatizaciones
- [ ] Mover pagos (Stripe, PayPal), recordatorios y certificados del Apps Script al sistema nuevo
- [ ] Cuando esto funcione, Supabase pasa a ser la fuente de verdad de la membresía
- [ ] Cancelar el hosting viejo (NameSilo o Hetzner) donde hoy vive el WordPress, cuando ya no se use
