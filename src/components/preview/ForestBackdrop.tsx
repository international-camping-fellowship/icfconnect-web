// Fondo cálido con el contorno de un bosque, como marca de agua (propuesta de Pablo, 28/12/2026).
// Fijo al fondo de la pantalla: se ve detrás de las secciones sin color propio y no estorba la lectura.
export default function ForestBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-sand-50 via-sand-50 to-sun-300/20">
      <div className="absolute inset-x-0 bottom-0 h-[42vh] min-h-56 bg-[url('/images/forest-lines.svg')] bg-[length:auto_100%] bg-bottom bg-repeat-x opacity-[0.11]" />
    </div>
  );
}
