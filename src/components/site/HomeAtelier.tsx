import Image from "next/image";
import Link from "next/link";
import { FabricVideo } from "./FabricVideo";
import styles from "./Home.module.css";

/** Mise en avant de l'atelier de création en ligne, juste sous l'ouverture de l'accueil. */
export function HomeAtelier({ count }: { count: number }) {
  const steps = [
    { title: "Le tissu", text: count > 1 ? `${count} draps photographiés, de la flanelle au prince-de-galles.` : "Les draps de nos livres, photographiés." },
    { title: "La coupe", text: "Droit, croisé, smoking ou blazer ; revers, gilet, pantalon, doublure." },
    { title: "La chemise et les boutons", text: "Popelines, oxfords, boutons de corne ou de nacre." },
    { title: "L'envoi au tailleur", text: "Eric reçoit votre création et prépare votre rendez-vous." },
  ];
  return (
    <section id="atelier-3d" aria-labelledby="titre-atelier" className="border-b border-gold/40 bg-[#1d1410] text-paper">
      <div className="mx-auto grid w-[91%] max-w-360 items-center gap-12 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-32">
        <div data-reveal="zoom">
          <FabricVideo
            src="/videos/atelier-3d.mp4"
            poster="/videos/atelier-3d.jpg"
            aspect="aspect-[4/5]"
            background="bg-[#f3eee6]"
            label="Démonstration de l'atelier en ligne : un costume en 3D tourne sur lui-même pendant que le tissu change, puis la silhouette femme"
          />
        </div>
        <div className="flex flex-col items-start gap-6">
          <p data-reveal className={`${styles.overline} text-[#dfbd8c]`}>L&apos;atelier de création</p>
          <h2 id="titre-atelier" data-reveal className={styles.heading}>
            Composez votre costume, et voyez-le en 3D
          </h2>
          <p data-reveal className="max-w-[34em] text-lg leading-relaxed text-[#eee6dc]">
            Choisissez chaque détail depuis chez vous : le costume se transforme sous vos yeux et tourne à 360 degrés.
            Votre création est enregistrée dans votre espace, prête pour le rendez-vous.
          </p>
          <ol className="grid w-full gap-x-8 gap-y-5 sm:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.title} data-reveal style={{ "--reveal-delay": `${0.1 * i}s` } as React.CSSProperties} className="flex gap-4">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold text-sm text-gold">
                  {i + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-serif text-xl leading-tight text-white">{s.title}</span>
                  <span className="text-[15px] leading-relaxed text-silver">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div data-reveal className="flex gap-3" role="group" aria-label="Commencer par une silhouette">
            {(
              [
                ["homme", "Homme", "Costume homme en 3D"],
                ["femme", "Femme", "Tailleur pantalon femme en 3D"],
              ] as const
            ).map(([sex, label, alt]) => (
              <Link
                key={sex}
                href={`/atelier?sex=${sex}`}
                className="group flex w-28 flex-col border border-gold/50 bg-[#f3eee6] text-ink transition-colors hover:border-gold sm:w-32"
              >
                <span className="relative block aspect-[4/5] overflow-hidden">
                  <Image src={`/images/atelier/costume-${sex}.webp`} alt={alt} fill sizes="128px" className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
                </span>
                <span className="px-2 py-1.5 text-center text-sm">{label}</span>
              </Link>
            ))}
          </div>
          <div data-reveal className="flex flex-wrap gap-3">
            <Link href="/atelier" className={`${styles.action} ${styles.gold}`}>
              Créer mon costume <span aria-hidden="true">→</span>
            </Link>
            <Link href="/conseil" className={`${styles.action} ${styles.outline}`}>
              Être guidé en 20 questions
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
