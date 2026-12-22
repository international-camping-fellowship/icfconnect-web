# icfconnect-web

Nuevo sitio web de la **International Camping Fellowship (ICF)**, que reemplazará al WordPress actual de [icfconnect.net](https://icfconnect.net).

> **Estado:** etapa 3, diseño y estructura. Staging con la propuesta de diseño en 4 idiomas: https://icfconnect-web.vercel.app. Miembros (etapa 5, fase 1): acceso con correo + código, "Mi información" y panel de membresías (agregar, renovar, editar; certificado, factura, logos y guía por correo; reportes en Excel, reporte trimestral para el Board, aniversarios en vivo), con una copia de prueba de la hoja de membresías. El sitio actual y la hoja de Google Sheets siguen funcionando sin cambios.

## Qué va a tener el sitio nuevo

- Todo el contenido del sitio actual, migrado sin perder información.
- **4 idiomas:** inglés (por defecto), español, ruso y chino.
- Un panel sencillo para que el equipo editorial publique sin saber programar.
- **Área para miembros:** se entra con el correo registrado y un código que llega por email; se ve más o menos contenido según el tipo de membresía.
- Secciones que se actualizan solas a partir de la base de miembros.

## Documentación

| Documento | Para qué sirve |
|---|---|
| [docs/plan.md](docs/plan.md) | Las etapas del proyecto y en qué vamos |
| [docs/arquitectura.md](docs/arquitectura.md) | Cómo está construido y por qué |
| [docs/mapa-del-sitio.md](docs/mapa-del-sitio.md) | Secciones y páginas del sitio nuevo |
| [docs/diseno.md](docs/diseno.md) | Colores, tipografía y elementos del diseño |
| [docs/cms.md](docs/cms.md) | El panel editorial (Sanity): qué se edita ahí y cómo conectarlo |
| [docs/inventario.md](docs/inventario.md) | Qué hay hoy en icfconnect.net: páginas, entradas, archivos y formularios |
| [docs/migracion.md](docs/migracion.md) | Cómo se pasa el contenido de WordPress al panel, con traducción |
| [docs/cuentas.md](docs/cuentas.md) | Qué cuentas y servicios usa el sitio y quién los administra (sin contraseñas) |
| [CLAUDE.md](CLAUDE.md) | Instrucciones para Claude al trabajar en este repositorio |

## Trabajar en el sitio con Claude

Abre una sesión de Claude Code con este repositorio seleccionado y pide el cambio en lenguaje normal. Claude lee la documentación de este repositorio para saber el contexto.

## Para desarrolladores

Requiere Node.js 22 o más reciente.

```bash
npm install
npm run dev      # sitio local en http://localhost:3000
npm run build    # compilación de producción
npm run lint     # revisión de código
```
