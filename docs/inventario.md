# Inventario del sitio actual (icfconnect.net)

Generado el 18 de diciembre de 2026 a partir de la API pública del WordPress, con `scripts/inventario-wordpress.py`.
Se puede volver a generar en cualquier momento (por ejemplo, justo antes de la migración final).

## Resumen

| Qué | Cantidad | Notas |
|---|---|---|
| Páginas | 106 | 87 para migrar, 10 de prueba, 4 de archivo, 5 casi vacías a revisar |
| Entradas (noticias / artículos) | 244 | De 2015 a 2026; unas 30–50 por año, 52 en 2026 |
| Categorías de entradas | 17 | La más usada: "Newsletter article" (157) |
| Etiquetas | 149 | Muchas; conviene simplificarlas |
| Archivos (imágenes, PDFs, videos) | ~4,800 | Se leyeron 4,516; el resto se tomará de la copia completa del WordPress |
| Videos de YouTube / Vimeo incrustados | 118 / 3 | Se conservan como enlaces incrustados |
| PDFs enlazados en el contenido | 85 | Reportes, formularios, documentos |

## Archivos de detalle (se abren en Excel o Google Sheets)

- [`inventario/contenido.csv`](inventario/contenido.csv): **cada página y entrada**, con su dirección actual, fecha,
  número de palabras, formularios o pagos que contiene y una **propuesta** automática:
  - **migrar**: pasa al sitio nuevo.
  - **archivar**: se conserva en una sección de archivo (por ejemplo, el contenido sobre COVID-19 de 2020–2021).
  - **eliminar (página de prueba)**: páginas como `/test/` o `/form-1-test/` que nunca fueron contenido real.
  - **revisar (casi vacía)**: páginas que casi no tienen texto; puede que solo muestren un formulario externo.
  
  👉 **Para el comité:** la propuesta es una sugerencia. Conviene que alguien la revise y cambie lo que haga falta.
- [`inventario/medios.csv`](inventario/medios.csv): cantidad de archivos por año y tipo (jpg, png, pdf, mp4…).

Todas las direcciones de `contenido.csv` servirán también para las **redirecciones**: cada URL vieja debe llevar a su nueva ubicación.

## Estructura actual del menú (según las páginas)

- **About ICF**: historia, gobierno y consejo, voluntarios, informe anual
- **ICF Programs**: Awards, ICF Academy (temporadas), Congresos (ICC), ICDC (curso de directores),
  Camp Study Tours, Bowker Scholarship Fund, Research, Youth Achievement Award
- **Membership**: tipos y beneficios, Association Network, Business Affiliates, Premium Supporter
- **News**: noticias, boletín (e-newsletter), "Your Stories"
- **Media**: fotos (congresos, ICDC, ICF en el mundo) y videos
- **Otras**: Contact Us, Parents, Press Room, Privacy Statement, Terms of Use

## Formularios y pagos que existen hoy

Esto es clave para las funciones nuevas: hoy los formularios están repartidos en tres herramientas distintas.

| Herramienta | Dónde se usa |
|---|---|
| **Contact Form 7** (plugin de WordPress) | Contacto, nominaciones a premios, nominación a puestos del consejo, voluntarios, becas Bowker, boletín, "Your Stories" |
| **Forminator** (plugin de WordPress) | Solicitud de Premium Supporter y páginas de prueba |
| **Google Forms** (26 enlaces) | Varios registros y solicitudes, que alimentan Google Sheets |
| **PayPal / Stripe** (3 enlaces) | Pagos de membresía y otros |

Al migrar, cada formulario se rehará en el sitio nuevo y se decidirá a dónde van sus respuestas
(base de datos, Google Sheets, correo).

## Idiomas

El sitio actual es casi todo en inglés. Solo "ICF Camp Study Tours" tiene versiones en chino, ruso y español
(páginas separadas). En el sitio nuevo, cada página tendrá sus 4 versiones de forma ordenada.

## Detalles técnicos encontrados

- WordPress con Jetpack, Contact Form 7, Forminator y un conector de WPMU DEV.
- Las entradas viven en la raíz del sitio (`icfconnect.net/titulo-de-la-entrada/`) y las páginas son jerárquicas
  (`/icf-programs/awards/...`). Esto define las redirecciones.
- Unos ~290 archivos multimedia no se pudieron leer por la API (el servidor devuelve errores en algunos lotes).
  No se pierden: se tomarán de la carpeta `wp-content/uploads` de la copia completa.
