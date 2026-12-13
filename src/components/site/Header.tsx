import Link from "next/link";
import { href, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

const COPY = {
  fr: {
    nav: [
      { href: "/#sur-mesure", label: "Sur-mesure" },
      { href: "/#modeles", label: "Modèles" },
      { href: "/atelier", label: "Créer en 3D", featured: true },
      { href: "/conseil", label: "Trouver mon costume" },
      { href: "/mariage", label: "Mariage" },
      { href: "/retouches", label: "Retouches" },
    ],
    workshop: "Atelier : ",
    home: "Déplacement à domicile sur rendez-vous.",
    homeLabel: "E-G Création, accueil",
    navLabel: "Navigation principale",
    book: "Prendre",
    appointment: "rendez-vous",
  },
  en: {
    nav: [
      { href: "/#sur-mesure", label: "Bespoke" },
      { href: "/#modeles", label: "Models" },
      { href: "/atelier", label: "Design in 3D", featured: true },
      { href: "/conseil", label: "Find my suit" },
      { href: "/mariage", label: "Weddings" },
      { href: "/retouches", label: "Alterations" },
    ],
    workshop: "Workshop: ",
    home: "Home visits by appointment.",
    homeLabel: "E-G Création, home",
    navLabel: "Main navigation",
    book: "Book an",
    appointment: "appointment",
  },
};

export function Header({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <header className="bg-ink text-white">
      <div className="bg-night text-sm text-silver">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-x-6 px-6 py-2.5">
          <span>
            <span className="max-sm:hidden">{c.workshop}</span>
            {site.street}, Paris 8e<span className="max-md:hidden">. {c.home}</span>
          </span>
          <span className="flex items-center gap-x-5">
            <a href={site.phoneHref} className="whitespace-nowrap text-gold hover:text-white">
              {site.phone}
            </a>
            <LangSwitch />
          </span>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-3 gap-y-3 px-6 py-4 sm:gap-x-8">
        <Link href={href(lang, "/")} aria-label={c.homeLabel}>
          <Logo lang={lang} />
        </Link>
        <nav aria-label={c.navLabel} className="order-3 -mx-6 w-[calc(100%+3rem)] overflow-x-auto px-6 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
          <ul className="flex gap-6 whitespace-nowrap sm:gap-7">
            {c.nav.map((n) => (
              <li key={n.href}>
                <Link href={href(lang, n.href)} className={`block py-3 hover:text-gold ${"featured" in n ? "text-gold" : ""}`}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href={href(lang, "/#rdv")} className="btn btn-gold max-sm:min-h-11 max-sm:px-4">
          <span className="max-sm:hidden">{c.book}&nbsp;</span>{c.appointment}
        </Link>
      </div>
    </header>
  );
}
