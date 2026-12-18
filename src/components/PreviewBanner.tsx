import { isProductionSite } from "@/site";

// Franja visible solo fuera de producción, para que nadie confunda el staging con el sitio oficial.
export default function PreviewBanner({ text }: { text: string }) {
  if (isProductionSite) return null;
  return (
    <div className="bg-sun-300 px-4 py-1.5 text-center text-xs font-medium text-forest-900">{text}</div>
  );
}
