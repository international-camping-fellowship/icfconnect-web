# Diseño visual

Propuesta del 18 de diciembre de 2026. Se puede ver en https://icfconnect-web.vercel.app.
**Pendiente: aprobación del comité.**

## Principios

- **Parte del logo de la mariposa**: los colores salen directamente del logo, para que el sitio se sienta de la ICF.
- **Fotos reales de campamentos y de la comunidad**, grandes y protagonistas.
- **Claro y ordenado**: pocas secciones en el menú, mucho espacio y textos cortos.
- **4 idiomas de verdad**: tipografías que funcionan en alfabeto latino, cirílico y chino.
- **Pensado para celular**: el menú y todas las páginas se adaptan a pantallas pequeñas.

## Colores

| Nombre | Color | Uso |
|---|---|---|
| Verde bosque | `#004839` | Color principal: títulos, fondos de secciones, pie de página (verde oscuro del logo) |
| Verde medio | `#189d75` | Enlaces y detalles |
| Verde lima | `#b6d11b` | Botones principales y acentos (alas de la mariposa) |
| Amarillo sol | `#f6e85a` | Etiquetas como "Próximamente" (centro de la mariposa) |
| Arena | `#fbfaf5` / `#f4f2e8` | Fondos cálidos en lugar de blanco puro |

Están definidos en `src/app/globals.css`.

## Tipografía

- **Títulos:** Source Serif 4, una letra con remates (serif), elegante y cercana a la del logo.
- **Texto:** Inter, muy legible en pantalla.
- Ambas incluyen cirílico (ruso). Para chino se usan las fuentes del sistema de cada dispositivo.
- Se descargan una sola vez al publicar el sitio; los visitantes no se conectan a Google.

## Elementos

- **Franja amarilla de "vista previa"** arriba: aparece en el staging y desaparece en producción.
- **Encabezado** fijo con logo (con ™), menú, Contacto, selector de idioma (conserva la página al cambiar de idioma) y botón de **Acceso**.
- **Pie de página** con el logo en blanco (con ™) y el aviso: "El logo de la ICF es una marca comercial (™) de la International Camping Fellowship. Su uso está restringido." en los 4 idiomas.
- **Portada**: foto grande, visión de la ICF, programas con fotos, próximo congreso (ICC2029, Querétaro),
  buscador de campamentos, tipos de membresía con precios, últimas noticias, Biblioteca y espacios privados.
- **Páginas de sección** con tarjetas y **páginas interiores** con un menú lateral de la sección.
- **Acceso**: diseño del ingreso con correo + código y lista de zonas privadas (todavía no funciona; se conecta en la etapa 5).
- **Zonas privadas**: candado 🔒 en el menú y en las tarjetas; dentro, un aviso para entrar con el correo.
- **Campamentos miembros** (antes "Encuentra un campamento"): diseño del directorio por país, con tarjetas de ejemplo (todavía sin datos reales).
- **Ícono del sitio** (pestaña del navegador): la mariposa.

## Imágenes

- **Logo:** archivos oficiales de la ICF (PDF/AI vectoriales, 4 versiones) convertidos para la web en `public/brand/`:
  `icf-logo-color.svg`, `icf-mark-color.svg` (solo "icf"), `icf-logo-black.svg`, `icf-mark-black.svg`,
  `icf-logo-white.svg` (para fondos oscuros) e `icf-logo.png` (el que usa el encabezado). El ícono del sitio es la mariposa
  recortada del logo vectorial.
- El **™** viene **dentro** de los archivos (edición 2026 de la guía de marca): arriba a la derecha, alineado con las
  mayúsculas, hecho con la T y la M de la propia tipografía del logo. No se agrega aparte en el código.
- **Guía de marca 2026** ("brand identity guidelines", revised edition): la guía de 2011 con ™ en todos los logos correctos y
  4 páginas nuevas: propiedad de la marca, quién puede usar el logo (solo miembros activos de Camp, Association, Individual
  y Business Affiliates, más Member Emeritus y Premium Supporters, que son membresías de por vida y no vencen; los
  Affiliates gratuitos no), frases permitidas ("Member of ICF") y prohibidas ("Accredited by") salvo confirmación
  específica por escrito de la ICF, y uso según el tipo de membresía ("Usage by membership type").
  La página de introducción se titula "Our brand identity" (antes "The new approach").
  Cambios del Board aplicados el 19-dic-2026; **aprobada por el Board** (avisado el 22-dic-2026).
  Existe en un solo PDF con índice y las 4 versiones (EN, ES, RU, ZH; en caso de diferencias prevalece el inglés).
  Las versiones ES/RU/ZH usan la tipografía Bitter en lugar de Caecilia y les falta revisión de hablantes nativos (ru, zh).
  Los logos con ™ también se entregaron en vectores (PDF editable en Illustrator y EPS, en CMYK). El PDF y el paquete de logos se entregan a los miembros desde
  el área de miembros (etapa 5), no desde el repositorio.
- **Fotos:** de la biblioteca de medios del sitio actual (`public/images/`). La ICF confirmó que se pueden usar
  y puede aportar muchas más.

## Textos

- Los textos de la portada y los nombres de secciones salen del sitio actual, traducidos al español, ruso y chino.
- **Por revisar:** las traducciones al ruso y al chino las hizo Claude; conviene que una persona que hable cada idioma las revise.
- Precios de membresía tomados de la página actual "Membership Types & Benefits" (confirmados por la ICF el 18/12/2026).

## Propuestas para un sitio más moderno (28/12/2026)

Pablo pidió un par de propuestas para que el sitio se vea más moderno y con más movimiento, sin perder los colores
institucionales ni la seriedad. Se publicaron como **portadas de prueba** (no salen en el menú ni en buscadores; la
portada real no cambió): `/es/preview/a` y `/es/preview/b` (cualquier idioma). Una franja arriba permite compararlas
con la portada actual.

- **A · Inmersiva:** portada a pantalla completa con fotos que cambian despacio (acercamiento lento), cifras en vivo
  (años desde 1987, países con miembros vigentes y miembros vigentes de la Lista de miembros), secciones que aparecen al
  bajar, programas en paneles que se abren al pasar el cursor, franja lima con los países de los miembros deslizándose,
  "2029" grande para el congreso y cierre en verde bosque con brillos lima.
- **B · Editorial:** portada clara con bloques de fotos redondeadas, subrayado lima a mano, buscador de miembros
  directo en la portada, franja lima con las cifras en vivo, programas en bloques de distintos tamaños con botones de
  flecha, congreso en tarjeta verde con foto en diagonal, membresías que se deslizan en celular y una onda hacia el pie.

Las dos usan solo los colores del tema y las mismas tipografías. Todo el movimiento se apaga si la persona pidió
"reducir movimiento" en su sistema. Código: `src/app/[lang]/preview/`, `src/components/preview/` y las animaciones al
final de `src/app/globals.css`. **Pendiente:** que la ICF elija (o mezcle) una; luego se aplica a la portada y a las
páginas interiores, y se borran las portadas de prueba.
