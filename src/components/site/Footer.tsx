import Link from "next/link";
import { href, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

const COPY = {
  fr: {
    about: "Tailleur et retoucheur. Costumes, smokings et chemises sur mesure pour hommes et femmes.",
    hours: site.hours,
    workshop: "L'atelier",
    siteTitle: "Le site",
    siteLabel: "Pied de page",
    links: [
      ["/#sur-mesure", "Le sur-mesure"],
      ["/conseil", "Questionnaire conseil"],
      ["/atelier", "Atelier de création"],
      ["/mariage", "Mariage"],
      ["/retouches", "Retouches et tarifs"],
      ["/mon-espace", "Mon espace"],
    ],
    follow: "Suivre l'atelier",
    poweredBy: "Propulsé par",
    legal: [
      ["/mentions-legales", "Mentions légales"],
      ["/cgv", "Conditions de vente"],
      ["/confidentialite", "Confidentialité"],
    ],
  },
  en: {
    about: "Tailor and alterations. Bespoke suits, dinner suits and shirts for men and women.",
    hours: "Monday to Friday, 8am to 7pm",
    workshop: "The workshop",
    siteTitle: "The site",
    siteLabel: "Footer",
    links: [
      ["/#sur-mesure", "Bespoke tailoring"],
      ["/conseil", "Style questionnaire"],
      ["/atelier", "Design studio"],
      ["/mariage", "Weddings"],
      ["/retouches", "Alterations and prices"],
      ["/mon-espace", "My account"],
    ],
    follow: "Follow the workshop",
    poweredBy: "Powered by",
    legal: [
      ["/mentions-legales", "Legal notice"],
      ["/cgv", "Terms of sale"],
      ["/confidentialite", "Privacy"],
    ],
  },
};

export function Footer({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <footer className="bg-night text-[15px] text-silver">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <Logo className="h-14 self-start" lang={lang} />
          <p>{c.about}</p>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="font-sans text-sm font-medium tracking-[0.16em] text-white uppercase">{c.workshop}</h2>
          <address className="leading-7 not-italic">
            {site.street}
            <br />
            {site.postalCode} {site.city}
            <br />
            {c.hours}
            <br />
            <a href={site.phoneHref} className="hover:text-white">{site.phone}</a>
            <br />
            <a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a>
          </address>
        </div>
        <nav aria-label={c.siteLabel} className="flex flex-col gap-2">
          <h2 className="font-sans text-sm font-medium tracking-[0.16em] text-white uppercase">{c.siteTitle}</h2>
          {c.links.map(([path, label]) => (
            <Link key={path} href={href(lang, path)} className="hover:text-white">{label}</Link>
          ))}
        </nav>
        <div className="flex flex-col gap-2">
          <h2 className="font-sans text-sm font-medium tracking-[0.16em] text-white uppercase">{c.follow}</h2>
          <a href={site.instagram} rel="noopener" className="hover:text-white">Instagram</a>
          <a href={site.facebook} rel="noopener" className="hover:text-white">Facebook</a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-x-10 gap-y-2 px-6 py-5 text-sm">
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            © {new Date().getFullYear()} {site.name}. {c.poweredBy}
            <a
              href="https://magar-developpement.fr"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-2 text-gold hover:text-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel, rien à optimiser */}
              <img src="/images/magar-developpement.svg" alt="" width={30} height={21} className="h-[21px] w-auto" />
              Magar Développement
            </a>
          </span>
          <span className="flex flex-wrap gap-x-6 gap-y-1">
            {c.legal.map(([path, label]) => (
              <Link key={path} href={href(lang, path)} className="hover:text-white">{label}</Link>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
