import Image from "next/image";

// Logo oficial (versión a color, generada desde el archivo vectorial de la ICF). El ™ ya viene dentro del archivo.
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className="inline-block">
      <Image
        src="/brand/icf-logo.png"
        alt="ICF – International Camping Fellowship"
        width={1400}
        height={844}
        preload
        className={className}
      />
    </span>
  );
}
