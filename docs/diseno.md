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

## Diseño "Bosque" (elegido por Pablo el 28/12/2026)

Pablo pidió un sitio más moderno y con más movimiento, sin perder los colores institucionales ni la seriedad. Se
probaron dos estilos (inmersivo y editorial) y luego dos opciones inmersivas (Bosque y Atardecer). **Pablo eligió
Bosque y las fotos en columnas que se mueven**; las pruebas ya se borraron.

- **Portada** (`src/app/[lang]/page.tsx`, piezas en `src/components/home/`): fotos a pantalla completa que cambian
  despacio, cifras en vivo, franja lima con los países, visión, programas en paneles que se abren, fotos en columnas que
  se mueven (`PhotoColumns`), banda "Nuestros miembros", "2029" grande para el congreso, membresías, noticias y biblioteca.
- **Páginas interiores:** encabezado con foto de la sección (`PageHero`, foto según la sección); el texto va en una
  tarjeta blanca y el menú de la sección en otra que se queda fija al bajar. Las páginas sin foto (panel, Mi
  información) llevan el encabezado verde.
- **Fondo de bosque tupido (idea de Pablo):** como si se hiciera zoom a un bosque, solo contornos de árboles de varias formas (pinos,
  abetos angostos, árboles de copa redonda y álamos; pedido de Pablo el 28/12/2026), siempre al
  fondo de todo el sitio: **verde** sobre fondos claros y **beige muy leve** sobre fondos verdes (encabezados, banda de
  programas, banda de miembros, pie). El dibujo es `public/images/forest-pattern.svg` (se repite sin cortes), hecho con
  `scripts/design/forest-pattern.py`; el color e intensidad están en `src/app/globals.css` (`body::before` y
  `.forest-bg-dark`). Si se quiere más o menos visible, se cambia la transparencia ahí (hoy 13,5 % verde y 8,5 % beige, un poco más suave que la primera versión, a pedido de Pablo).
  Las tarjetas blancas lo tapan, así no estorba la lectura.

**Mensaje (Pablo, 28/12/2026):** hablar de la industria de campamentos en el mundo, no solo de nuestros miembros. Las
cifras son "años uniendo al mundo de los campamentos", "100+ países con campamentos" (miembros o no) y los miembros
vigentes. La franja "Campamentos en todo el mundo" lista los 114 países de toda la red de la ICF (miembros vigentes y
pasados, Affiliates y contactos). Los miembros tienen su propio espacio ("Nuestros miembros", con cifras en vivo).

Todo el movimiento se apaga si la persona pidió "reducir movimiento" en su sistema (animaciones al final de
`src/app/globals.css`).
