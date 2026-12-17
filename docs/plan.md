# Plan del proyecto

Última actualización: 17 de diciembre de 2026.

El sitio actual (WordPress) **sigue funcionando** hasta el día de la salida a producción (etapa 7).

## Etapa 1: Cimientos ← *estamos aquí*
- [x] Organización de GitHub `international-camping-fellowship`
- [x] Repositorio `icfconnect-web`
- [x] Base del sitio (Next.js) con los 4 idiomas y una página temporal
- [x] Documentación inicial
- [ ] Cuenta de Vercel (hosting) con correo de la ICF y conectada al repositorio
- [ ] Sitio de staging visible en una dirección de Vercel (y después en `staging.icfconnect.net`)

## Etapa 2: Inventario del sitio actual
- [ ] Exportar el WordPress: contenido (Herramientas → Exportar) y biblioteca de medios
- [ ] Lista de todas las páginas y entradas: qué se queda, qué se fusiona, qué se archiva
- [ ] Lista de URLs actuales (para las redirecciones)
- [ ] Revisar los registros DNS actuales en Hetzner, sobre todo los de **correo** (MX, SPF, DKIM)

## Etapa 3: Diseño y estructura
- [ ] Mapa del sitio nuevo (menús y secciones)
- [ ] Diseño visual (colores, tipografía, logo)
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
- [ ] Bajar el TTL de los registros DNS unos días antes
- [ ] Respaldo completo del WordPress
- [ ] Apuntar `icfconnect.net` a Vercel **conservando los registros de correo**
- [ ] Verificar redirecciones y certificado SSL
- [ ] Dejar el WordPress viejo accesible unas semanas (por ejemplo en `old.icfconnect.net`)

## Después: Pagos y automatizaciones
- [ ] Mover pagos (Stripe, PayPal), recordatorios y certificados del Apps Script al sistema nuevo
- [ ] Cuando esto funcione, Supabase pasa a ser la fuente de verdad de la membresía
