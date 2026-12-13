"use client";

import Link from "next/link";
import { useRef } from "react";
import { Logo } from "./Logo";
import styles from "./Home.module.css";

const links = [
  ["#accueil", "Accueil"],
  ["#sur-mesure", "Sur-mesure"],
  ["#modeles", "Modèles"],
  ["/mariage", "Mariage"],
  ["/retouches", "Retouches"],
  ["/atelier", "Créer en 3D"],
  ["#tarifs", "Tarifs"],
  ["#contact", "Contact"],
] as const;

export function HomeHeader() {
  const menu = useRef<HTMLDetailsElement>(null);
  const items = links.map(([href, label]) => (
    <li key={href}>
      <Link href={href} aria-current={href === "#accueil" ? "page" : undefined}
        className={href === "/atelier" ? "text-[#e3c08a]" : undefined}
        onClick={() => { if (menu.current) menu.current.open = false; }}>
        {label}
      </Link>
    </li>
  ));
  return (
    <header className={styles.header}>
      <a className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:bg-night focus:p-3" href="#contenu">Aller au contenu</a>
      <div className={styles.headerRow}>
        <Link href="/" aria-label="E-G Création, accueil"><Logo className="h-8 sm:h-10 xl:h-12" /></Link>
        <nav className={styles.desktopNav} aria-label="Navigation principale"><ul>{items}</ul></nav>
        <a href="#rdv" className={styles.headerCta}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="1" /><path d="M7 2v6m10-6v6M3 11h18" />
          </svg>
          <span><span className="max-lg:hidden">Prendre </span>rendez-vous</span>
        </a>
        <details ref={menu} className={styles.mobileMenu} onKeyDown={(event) => {
          if (event.key === "Escape" && menu.current?.open) {
            menu.current.open = false;
            menu.current.querySelector("summary")?.focus();
          }
        }}>
          <summary aria-label="Menu de navigation"><span aria-hidden="true">☰</span></summary>
          <nav aria-label="Navigation principale"><ul>{items}</ul></nav>
        </details>
      </div>
    </header>
  );
}
