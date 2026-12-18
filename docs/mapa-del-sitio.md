# Mapa del sitio nuevo

Propuesta del 18 de diciembre de 2026, basada en el [inventario](inventario.md) del sitio actual.
**Pendiente: aprobación del comité.**

El mapa vive en el código en `src/content/site-map.ts`: ahí están el menú, los títulos en los 4 idiomas y qué páginas del
sitio viejo se juntan en cada página nueva. Cambiar el menú = cambiar ese archivo.

## Idea general

El sitio actual tiene 106 páginas en una estructura que creció con los años. La propuesta las ordena en
**5 secciones en el menú** más el **Área de miembros**:

| Menú | Páginas | Qué junta del sitio actual |
|---|---|---|
| **Sobre la ICF** | Quiénes somos · Historia y la mariposa · Consejo y gobierno · Voluntariado · Informe anual · Para madres y padres | About ICF, History, Governance, Board 2026–2029, Volunteers, Annual Report, Parents |
| **Programas** | Congreso Internacional (ICC) · Curso de Directores (ICDC) · ICF Academy · Tours de estudio · Premios · Youth Achievement Award · Fondo Bowker · Investigación | ICF Programs y todas sus subpáginas; las 7 páginas de premiados por año se vuelven una sola lista |
| **Membresía** | Tipos y cómo unirte · Red de asociaciones · Empresas afiliadas · Patrocinadores Premium | Membership, How to join, formulario de solicitud, Association Network, Business Affiliates, Premium Supporter |
| **Noticias y medios** | Últimas noticias · Boletín · Comparte tu historia · Fotos · Videos · Sala de prensa · Recursos y archivo | News (244 entradas), E-Newsletter, Your Stories, ICF Media, Press Room, Resources y el material de COVID-19 |
| **Contacto** | — | Contact Us |
| **Área de miembros** (botón) | Acceso con correo + código | Nuevo |

En el pie de página: Aviso de privacidad y Términos de uso.

El detalle completo (qué URL vieja va a cada página nueva) está en `src/content/site-map.ts` y en `inventario/contenido.csv`.

## Páginas que se actualizarán solas

Marcadas en el sitio con "Se actualiza sola con la base de miembros":

- **Red de asociaciones**: lista de asociaciones miembro, a partir de la base de membresías.
- **Empresas afiliadas** y **Patrocinadores Premium**: perfiles a partir de la base de membresías.
- **Premios**: lista de premiados por año, a partir de una tabla de premios.

## Direcciones (URLs)

- Cada idioma tiene su prefijo: `/en/...`, `/es/...`, `/ru/...`, `/zh/...`. La dirección es la misma en los 4 idiomas
  (por ejemplo `/es/membership/join` y `/zh/membership/join`).
- Las direcciones del sitio viejo (`/icf-programs/awards/...`, `/titulo-de-noticia/`) se redirigirán a las nuevas
  en la salida a producción (etapa 7).

## Mientras se migra el contenido

Cada página nueva muestra un aviso "Esta página se está renovando" con enlaces a las páginas del sitio actual
donde está ese contenido hoy. Así el comité puede revisar la estructura sin esperar a que todo el contenido esté migrado.

## Preguntas para el comité

1. ¿Los nombres de las 5 secciones del menú son claros?
2. ¿Falta alguna página importante o sobra alguna?
3. ¿"Para madres y padres" va en "Sobre la ICF" o merece estar en otro lugar?
4. ¿Queremos el calendario de eventos como página propia? (Hoy existe pero está vacío.)
