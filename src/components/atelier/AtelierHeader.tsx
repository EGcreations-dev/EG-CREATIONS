import Link from "next/link";
import type { Customer } from "@/lib/auth0";
import { Logo } from "@/components/site/Logo";

const link = "py-3 text-gold underline underline-offset-4 hover:text-white";

/** En-tête commun à l'atelier de création et à l'espace client. */
export function AtelierHeader({ customer, current }: { customer: Customer; current: "atelier" | "espace" }) {
  const links = (
    <>
      <span className="max-w-64 truncate py-2 text-silver">{customer.name}</span>
      <Link href={current === "atelier" ? "/mon-espace" : "/atelier"} className={link}>
        {current === "atelier" ? "Mon espace" : "Atelier de création"}
      </Link>
      <Link href="/" className={link}>Retour au site</Link>
      {!customer.demo && <a href="/auth/logout" className={link}>Se déconnecter</a>}
    </>
  );
  return (
    <header className="relative z-30 flex shrink-0 items-center justify-between gap-3 border-b border-line bg-night px-4 py-1 lg:px-6 lg:py-3">
      <Link href="/" aria-label="E-G Création, accueil" className="py-2">
        <Logo className="h-9" />
      </Link>
      <p className="eyebrow hidden text-silver sm:block">
        {current === "atelier" ? "Atelier de création" : "Mon espace"}
      </p>
      <nav aria-label="Espace client" className="hidden items-center gap-x-6 text-base lg:flex">
        {links}
      </nav>
      <details className="lg:hidden">
        <summary className="cursor-pointer py-3 text-sm text-gold">Mon espace</summary>
        <nav aria-label="Espace client" className="absolute top-full right-0 flex min-w-48 flex-col border border-line bg-night px-5 py-2 shadow-lg">
          {links}
        </nav>
      </details>
    </header>
  );
}
