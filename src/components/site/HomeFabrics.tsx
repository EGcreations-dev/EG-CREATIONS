import Image from "next/image";
import Link from "next/link";
import { fabricSwatchStyle } from "@/lib/constants";
import { href, type Lang } from "@/lib/i18n";
import { FabricVideo } from "./FabricVideo";
import styles from "./Home.module.css";

type Swatch = { id: string; color: string; pattern: string; image: string | null };

const COPY = {
  fr: {
    label: "Les tissus et l’atelier de création",
    kicker: "Les tissus",
    title: "Une sélection d’exception",
    text: "Laine, lin, draps de grandes maisons : tout commence par le choix d’une étoffe.",
    explore: "Explorer les tissus",
    overline: "Notre atelier",
    studioTitle: "Créez votre costume en ligne",
    studioText: "Coupe, revers, boutons, doublure : composez chaque détail et retrouvez votre création dans votre espace.",
    studio: "Accéder à l’atelier",
    bookOverline: "Le carnet des étoffes",
    bookTitle: "Une laine qui ne craint pas l’averse",
    bookText:
      "Parmi les laines Super 120, 150 et 180, certaines sont déperlantes. Regardez l’eau perler et glisser sur le drap sans pénétrer la fibre.",
    count: (count: number) => (count > 1 ? `${count} tissus à découvrir en ligne.` : "Deux livres de tissus à découvrir à l’atelier."),
    choose: "Choisir mon tissu",
    see: "Le voir à l’atelier",
  },
  en: {
    label: "The cloths and the design studio",
    kicker: "The cloths",
    title: "An exceptional selection",
    text: "Wool, linen, cloths from the great mills: everything begins with the choice of a cloth.",
    explore: "Explore the cloths",
    overline: "Our studio",
    studioTitle: "Design your suit online",
    studioText: "Cut, lapels, buttons, lining: compose every detail and find your design again in your account.",
    studio: "Open the studio",
    bookOverline: "The cloth book",
    bookTitle: "A wool unafraid of the rain",
    bookText:
      "Among the Super 120s, 150s and 180s wools, some are water-repellent. Watch the water bead and run off the cloth without soaking into the fibre.",
    count: (count: number) => (count > 1 ? `${count} cloths to discover online.` : "Two cloth books to discover at the workshop."),
    choose: "Choose my cloth",
    see: "See it at the workshop",
  },
};

export function HomeFabrics({ samples, count, lang }: { samples: Swatch[]; count: number; lang: Lang }) {
  const c = COPY[lang];
  return (
    <section id="tissus" aria-label={c.label}>
      <div className="grid border-y border-rule md:grid-cols-[1.4fr_1fr]">
        <div className="grid grid-cols-[1.4fr_0.85fr] bg-[#eee5d9] sm:grid-cols-[1.1fr_0.9fr]">
          <div data-reveal className="flex flex-col items-start justify-center gap-4 py-20 pr-4 pl-[7.5vw] md:pl-[4.5vw] lg:py-36">
            <p className={styles.kicker}>{c.kicker}</p>
            <h2 className="text-[clamp(2.1rem,3.4vw,3.5rem)] leading-[1.07]">{c.title}</h2>
            <p className="max-w-80 text-[17px] leading-relaxed text-body">{c.text}</p>
            <a href="#carnet-tissus" className={`${styles.action} ${styles.paper} mt-2`}>
              {c.explore} <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div data-reveal="zoom" className="relative">
            <Image src="/ambiance/04-pile-de-tissus.webp" alt="" fill sizes="(min-width: 768px) 25vw, 40vw" className="object-cover" />
          </div>
        </div>
        <div className="relative isolate flex flex-col items-start justify-center gap-4 overflow-hidden bg-[#241812] px-[7.5vw] py-20 text-paper md:px-[3vw] lg:py-36">
          <Image src="/ambiance/13-cabine-essayage.webp" alt="" fill sizes="(min-width: 768px) 42vw, 100vw" className="-z-20 object-cover object-[60%_45%]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#211610] via-[#211610]/95 via-55% to-[#211610]/35" />
          <p data-reveal className={`${styles.overline} text-[#dfbd8c]`}>{c.overline}</p>
          <h2 data-reveal style={{ "--reveal-delay": "0.1s" } as React.CSSProperties} className="max-w-[14em] text-[clamp(2.1rem,3.4vw,3.5rem)] leading-[1.07]">{c.studioTitle}</h2>
          <p data-reveal style={{ "--reveal-delay": "0.2s" } as React.CSSProperties} className="max-w-[25em] text-[17px] leading-relaxed text-paper">{c.studioText}</p>
          <Link href={href(lang, "/atelier")} className={`${styles.action} ${styles.gold} mt-2`}>{c.studio} <span aria-hidden="true">→</span></Link>
        </div>
      </div>
      {/* La vidéo est toujours visible : repliée derrière un bouton, personne ne la voyait. */}
      <div id="carnet-tissus">
        {(
          <div className="bg-panel text-paper">
            <div className="mx-auto grid max-w-5xl items-center gap-8 px-6 py-20 lg:py-36 md:grid-cols-[0.7fr_1fr] md:gap-16">
              <div data-reveal><FabricVideo lang={lang} /></div>
              <div data-reveal style={{ "--reveal-delay": "0.15s" } as React.CSSProperties}>
                <p className={`${styles.overline} text-gold`}>{c.bookOverline}</p>
                <h3 className="my-4 text-4xl sm:text-5xl">{c.bookTitle}</h3>
                <p className="text-lg leading-relaxed text-silver">{c.bookText}</p>
                {samples.length > 0 && (
                  <div aria-hidden="true" className="mt-5 grid grid-cols-8 gap-1">
                    {samples.map((f) => <span key={f.id} className="aspect-square" style={fabricSwatchStyle(f.color, f.pattern, f.image)} />)}
                  </div>
                )}
                <p className="mt-3 text-sm text-silver">{c.count(count)}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href={href(lang, "/atelier")} className={`${styles.action} ${styles.gold}`}>{c.choose}</Link>
                  <a href="#rdv" className={`${styles.action} ${styles.outline}`}>{c.see}</a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
