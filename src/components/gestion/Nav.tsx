"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/gestion", label: "Tableau de bord" },
  { href: "/gestion/rendez-vous", label: "Rendez-vous" },
  { href: "/gestion/clients", label: "Clients et mesures" },
  { href: "/gestion/invitations", label: "Invitations" },
  { href: "/gestion/commandes", label: "Commandes" },
  { href: "/gestion/retouches", label: "Retouches" },
  { href: "/gestion/tissus", label: "Catalogue de tissus" },
  { href: "/gestion/styles", label: "Revers et gilets" },
  { href: "/gestion/boutons", label: "Boutons" },
  { href: "/gestion/modeles", label: "Modèles" },
  { href: "/gestion/tarifs", label: "Tarifs" },
];

/** Barre latérale sombre ; sous 768 px, un bandeau horizontal qui défile. */
export function Nav({ demo }: { demo: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Outil de gestion"
      className="flex shrink-0 flex-col gap-1 bg-ink px-4 pt-4 pb-2 text-white md:min-h-screen md:w-[220px] md:py-6"
    >
      <div className="px-3 pb-2 font-serif text-[26px] md:pb-5">
        E-G <span className="text-gold">Création</span>
      </div>
      <ul className="flex gap-1 overflow-x-auto pb-2 md:flex-col md:overflow-visible md:pb-0">
        {ITEMS.map((item) => {
          const active = item.href === "/gestion" ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center px-3 whitespace-nowrap focus-visible:-outline-offset-2 ${
                  active ? "bg-gold font-medium text-ink" : "hover:bg-panel"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0 md:mt-6">
          {demo ? (
            <span className="flex min-h-11 items-center px-3 text-sm whitespace-nowrap text-silver">
              Données de démonstration
            </span>
          ) : (
            <a
              href="/auth/logout"
              className="flex min-h-11 items-center px-3 text-sm whitespace-nowrap text-silver hover:text-white"
            >
              Se déconnecter
            </a>
          )}
        </li>
      </ul>
    </nav>
  );
}
