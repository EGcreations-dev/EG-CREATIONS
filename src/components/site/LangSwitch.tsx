"use client";

import { usePathname } from "next/navigation";
import { href, langOf, stripLang } from "@/lib/i18n";

/**
 * Bascule FR / EN vers la même page dans l'autre langue. Lien simple (et non <Link>) : chaque langue
 * a sa disposition racine, le navigateur recharge donc la page. Les paramètres d'adresse et l'ancre
 * (création ouverte dans l'atelier, #rdv) suivent au clic.
 */
export function LangSwitch({ className = "" }: { className?: string }) {
  const pathname = usePathname() ?? "/";
  const lang = langOf(pathname);
  const other = lang === "fr" ? "en" : "fr";
  const target = href(other, stripLang(pathname));
  return (
    <span className={`inline-flex items-center gap-1 text-[13px] tracking-[0.12em] uppercase ${className}`}>
      <span aria-current="true" className="sr-only">{lang === "fr" ? "Français" : "English"}</span>
      <span aria-hidden="true" className="font-medium">{lang.toUpperCase()}</span>
      <span aria-hidden="true" className="opacity-50">/</span>
      <a
        href={target}
        hrefLang={other}
        lang={other}
        aria-label={other === "en" ? "English version" : "Version française"}
        className="-my-3 inline-flex min-h-11 min-w-8 items-center justify-center opacity-70 hover:opacity-100 hover:underline"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          window.location.assign(target + window.location.search + window.location.hash);
        }}
      >
        {other.toUpperCase()}
      </a>
    </span>
  );
}
