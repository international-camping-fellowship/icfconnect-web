# Plan del proyecto

Última actualización: 18 de diciembre de 2026.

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
- [ ] Confirmar uso de las fotos, conseguir el logo en vectorial (SVG/PDF) y confirmar precios de membresía
- [ ] Elegir el CMS para el equipo editorial (ver `arquitectura.md`)

## Etapa 4: Migración del contenido
- [ ] Pasar todo el contenido al CMS
- [ ] Traducciones a es / ru / zh
- [ ] Mapa de redirecciones 301 de URLs viejas a nuevas

## Etapa 5: Miembros
- [ ] Proyecto de Supabase con correo de la ICF
- [ ] Sincronizar la hoja de Google Sheets de membresías → Supabase (solo lectura)
- [ ] Área de miembros con acceso por correo + código
- [ ] Niveles de acceso según el tipo de membresía
- [ ] Secciones que se actualizan solas con datos de miembros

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

## Después: Pagos y automatizaciones
- [ ] Mover pagos (Stripe, PayPal), recordatorios y certificados del Apps Script al sistema nuevo
- [ ] Cuando esto funcione, Supabase pasa a ser la fuente de verdad de la membresía
- [ ] Cancelar el hosting viejo (NameSilo o Hetzner) donde hoy vive el WordPress, cuando ya no se use
