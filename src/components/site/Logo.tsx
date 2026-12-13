import Image from "next/image";
import type { Lang } from "@/lib/i18n";

const ALT = { fr: "E-G Création — Tailleur à Paris", en: "E-G Création, tailor in Paris" };

export function Logo({ className = "h-9 sm:h-12", lang = "fr" }: { className?: string; lang?: Lang }) {
  return (
    <Image
      src="/images/logo-eg-creation.svg"
      alt={ALT[lang]}
      width={298}
      height={76}
      unoptimized
      className={`${className} w-auto`}
    />
  );
}
