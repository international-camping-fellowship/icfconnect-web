// ¿Este despliegue es el sitio oficial?
// Solo el sitio en producción (icfconnect.net) debe tener SITE_IS_PRODUCTION=true
// en las variables de entorno del hosting. Cualquier otro (staging, vistas previas)
// queda oculto a Google y otros buscadores.
export const isProductionSite = process.env.SITE_IS_PRODUCTION === "true";
