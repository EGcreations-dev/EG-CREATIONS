import type { Lang } from "@/lib/i18n";
import { Header } from "./Header";
import { Footer } from "./Footer";

/** Gabarit des pages de contenu : en-tête, bandeau de titre sombre, corps clair, pied de page. */
export function PageShell(props: { lang: Lang; eyebrow: string; title: React.ReactNode; intro?: string; children: React.ReactNode }) {
  return (
    <>
      <Header lang={props.lang} />
      <main>
        <div className="bg-ink text-white">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-6 pt-10 pb-20 lg:pt-14 lg:pb-24">
            <p className="eyebrow text-gold">{props.eyebrow}</p>
            <h1 className="max-w-[820px] text-[40px] leading-[1.08] sm:text-6xl">{props.title}</h1>
            {props.intro && <p className="max-w-[640px] text-lg leading-relaxed text-silver">{props.intro}</p>}
          </div>
        </div>
        {props.children}
      </main>
      <Footer lang={props.lang} />
    </>
  );
}

/** Bloc de texte long (pages légales). */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-5 px-6 py-20 text-[17px] leading-relaxed text-body [&_h2]:mt-8 [&_h2]:text-3xl [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_mark]:bg-gold/40 [&_mark]:px-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
      {children}
    </div>
  );
}
