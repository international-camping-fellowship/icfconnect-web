// Una "i" que muestra una explicación breve al pasar el ratón por encima o al tocarla (en el celular toma el foco).
export function InfoTip({ text, label = "i" }: { text: string; label?: string }) {
  return (
    <span className="group relative ml-1 inline-flex align-middle">
      <button
        type="button"
        aria-label={text}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-forest-600 text-[10px] font-bold italic leading-none text-forest-600 hover:bg-forest-600 hover:text-white focus:bg-forest-600 focus:text-white focus:outline-none"
      >
        {label}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2 w-64 -translate-x-1/2 rounded-lg bg-forest-900 px-3 py-2 text-xs font-normal normal-case leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}
