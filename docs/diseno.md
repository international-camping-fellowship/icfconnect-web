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
- **Encabezado** fijo con logo, menú, selector de idioma (conserva la página al cambiar de idioma) y botón de Área de miembros.
- **Portada**: foto grande, visión de la ICF, programas con fotos, próximo congreso (ICC2029, Querétaro),
  tipos de membresía con precios, últimas noticias y adelanto del Área de miembros.
- **Páginas de sección** con tarjetas y **páginas interiores** con un menú lateral de la sección.
- **Área de miembros**: diseño del acceso con correo + código (todavía no funciona; se conecta en la etapa 5).
- **Ícono del sitio** (pestaña del navegador): la mariposa.

## Imágenes

Logo y fotos tomados de la biblioteca de medios del sitio actual (`public/brand/` y `public/images/`).
**Por confirmar con el comité:** que podemos usar esas fotos en el sitio nuevo y, si existe, conseguir el logo en
formato vectorial (SVG o PDF) para que se vea perfecto en cualquier tamaño.

## Textos

- Los textos de la portada y los nombres de secciones salen del sitio actual, traducidos al español, ruso y chino.
- **Por revisar:** las traducciones al ruso y al chino las hizo Claude; conviene que una persona que hable cada idioma las revise.
- Precios de membresía tomados de la página actual "Membership Types & Benefits": confirmar que siguen vigentes.
