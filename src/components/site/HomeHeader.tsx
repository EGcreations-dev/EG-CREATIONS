"use client";

import Link from "next/link";
import { useRef } from "react";
import { href, type Lang } from "@/lib/i18n";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";
import styles from "./Home.module.css";

const COPY = {
  fr: {
    links: [
      ["#accueil", "Accueil"],
      ["#sur-mesure", "Sur-mesure"],
      ["#modeles", "Modèles"],
      ["/mariage", "Mariage"],
      ["/retouches", "Retouches"],
      ["/atelier", "Créer en 3D"],
      ["#tarifs", "Tarifs"],
      ["#contact", "Contact"],
    ],
    skip: "Aller au contenu",
    homeLabel: "E-G Création, accueil",
    navLabel: "Navigation principale",
    menu: "Menu de navigation",
    book: "Prendre ",
    appointment: "rendez-vous",
    account: "Mon espace",
  },
  en: {
    links: [
      ["#accueil", "Home"],
      ["#sur-mesure", "Bespoke"],
      ["#modeles", "Models"],
      ["/mariage", "Weddings"],
      ["/retouches", "Alterations"],
      ["/atelier", "Design in 3D"],
      ["#tarifs", "Prices"],
      ["#contact", "Contact"],
    ],
    skip: "Skip to content",
    homeLabel: "E-G Création, home",
    navLabel: "Main navigation",
    menu: "Navigation menu",
    book: "Book an ",
    appointment: "appointment",
    account: "My account",
  },
};

export function HomeHeader({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const menu = useRef<HTMLDetailsElement>(null);
  const items = c.links.map(([path, label]) => (
    <li key={path}>
      <Link href={href(lang, path)} aria-current={path === "#accueil" ? "page" : undefined}
        className={path === "/atelier" ? "text-[#e3c08a]" : undefined}
        onClick={() => { if (menu.current) menu.current.open = false; }}>
        {label}
      </Link>
    </li>
  ));
  return (
    <header className={styles.header}>
      <a className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:bg-night focus:p-3" href="#contenu">{c.skip}</a>
      <div className={styles.headerRow}>
        <Link href={href(lang, "/")} aria-label={c.homeLabel}><Logo className="h-8 sm:h-10 xl:h-12" lang={lang} /></Link>
        <nav className={styles.desktopNav} aria-label={c.navLabel}><ul>{items}</ul></nav>
        <div className="flex items-center gap-5 max-lg:ml-auto">
          <LangSwitch className="text-[#eee6dc] max-sm:hidden" />
          <Link href={href(lang, "/mon-espace")} aria-label={c.account} className="inline-flex min-h-11 items-center gap-2 text-[#eee6dc] hover:text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></svg>
            <span className="max-xl:hidden">{c.account}</span>
          </Link>
          <a href="#rdv" className={styles.headerCta}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="1" /><path d="M7 2v6m10-6v6M3 11h18" />
            </svg>
            <span><span className="max-lg:hidden">{c.book}</span>{c.appointment}</span>
          </a>
        </div>
        <details ref={menu} className={styles.mobileMenu} onKeyDown={(event) => {
          if (event.key === "Escape" && menu.current?.open) {
            menu.current.open = false;
            menu.current.querySelector("summary")?.focus();
          }
        }}>
          <summary aria-label={c.menu}><span aria-hidden="true">☰</span></summary>
          <nav aria-label={c.navLabel}>
            <ul>
              {items}
              <li><Link href={href(lang, "/mon-espace")}>{c.account}</Link></li>
            </ul>
            <LangSwitch className="mt-2 text-[#eee6dc]" />
          </nav>
        </details>
      </div>
    </header>
  );
}
