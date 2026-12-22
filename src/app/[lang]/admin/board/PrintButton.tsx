"use client";

/** Imprimir o guardar como PDF el reporte (para mandarlo al Board). */
export default function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full border border-forest-800/20 px-6 py-3 font-semibold text-forest-800 hover:bg-white">
      {label}
    </button>
  );
}
