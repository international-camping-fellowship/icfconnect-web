import Image from "next/image";

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/brand/icf-logo.png"
      alt="ICF – International Camping Fellowship"
      width={1152}
      height={739}
      priority
      className={className}
    />
  );
}
