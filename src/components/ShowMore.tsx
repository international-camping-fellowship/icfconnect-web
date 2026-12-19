"use client";

import { Children, useState } from "react";

// Muestra los primeros `step` elementos y un botón para ver más (p. ej. la lista de noticias).
export default function ShowMore({ children, step = 24, label, className }: { children: React.ReactNode; step?: number; label: string; className?: string }) {
  const items = Children.toArray(children);
  const [count, setCount] = useState(step);
  return (
    <>
      <div className={className}>{items.slice(0, count)}</div>
      {count < items.length && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setCount((c) => c + step)}
            className="rounded-full border border-forest-800/20 px-6 py-2.5 font-semibold text-forest-800 hover:bg-sand-100"
          >
            {label} ({items.length - count})
          </button>
        </div>
      )}
    </>
  );
}
