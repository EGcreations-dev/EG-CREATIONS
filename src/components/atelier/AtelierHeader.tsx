import Link from "next/link";
import type { Customer } from "@/lib/auth0";
import { href, type Lang } from "@/lib/i18n";
import { Logo } from "@/components/site/Logo";
import { LangSwitch } from "@/components/site/LangSwitch";

const link = "py-3 text-gold underline underline-offset-4 hover:text-white";

const COPY = {
  fr: {
    creations: "Mes créations",
    atelier: "Atelier de création",
    back: "Retour au site",
    logout: "Se déconnecter",
    space: "Mon espace",
    navLabel: "Espace client",
    homeLabel: "E-G Création, accueil",
  },
  en: {
    creations: "My designs",
    atelier: "Design studio",
    back: "Back to the site",
    logout: "Sign out",
    space: "My account",
    navLabel: "Client account",
    homeLabel: "E-G Création, home",
  },
};

/** En-tête commun à l'atelier de création et à l'espace client. */
export function AtelierHeader({ customer, current, lang }: { customer: Customer; current: "atelier" | "espace"; lang: Lang }) {
  const c = COPY[lang];
  const links = (
    <>
      <span className="max-w-64 truncate py-2 text-silver">{customer.name}</span>
      <Link href={href(lang, current === "atelier" ? "/mon-espace" : "/atelier")} className={link}>
        {current === "atelier" ? c.creations : c.atelier}
      </Link>
      <Link href={href(lang, "/")} className={link}>{c.back}</Link>
      {!customer.demo && <a href="/auth/logout" className={link}>{c.logout}</a>}
      <LangSwitch className="text-silver" />
    </>
  );
  return (
    <header className="relative z-30 flex shrink-0 items-center justify-between gap-3 border-b border-line bg-night px-4 py-1 lg:px-6 lg:py-3">
      <Link href={href(lang, "/")} aria-label={c.homeLabel} className="py-2">
        <Logo className="h-9" lang={lang} />
      </Link>
      <p className="eyebrow hidden text-silver sm:block">
        {current === "atelier" ? c.atelier : c.creations}
      </p>
      <nav aria-label={c.navLabel} className="hidden items-center gap-x-6 text-base lg:flex">
        {links}
      </nav>
      <details className="lg:hidden">
        <summary className="cursor-pointer py-3 text-sm text-gold">{c.space}</summary>
        <nav aria-label={c.navLabel} className="absolute top-full right-0 flex min-w-48 flex-col border border-line bg-night px-5 py-2 shadow-lg">
          {links}
        </nav>
      </details>
    </header>
  );
}
