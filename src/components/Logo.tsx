import Image from "next/image";

// Logo oficial (versión a color, generada desde el archivo vectorial de la ICF) con la marca ™.
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className="relative inline-block">
      <Image
        src="/brand/icf-logo.png"
        alt="ICF – International Camping Fellowship"
        width={1400}
        height={891}
        priority
        className={className}
      />
      <span aria-hidden className="absolute -right-2 top-[64%] text-[8px] font-semibold leading-none text-forest-800">™</span>
    </span>
  );
}
