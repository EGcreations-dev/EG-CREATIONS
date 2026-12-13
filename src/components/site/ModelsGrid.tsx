"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useState } from "react";
import { href, type Lang } from "@/lib/i18n";
import type { Model, ModelCategory } from "@/lib/site";
import styles from "./Home.module.css";

const COLLECTIONS: { id: ModelCategory; image: string; position: string }[] = [
  { id: "hommes", image: "/ambiance/10-revers-marine.webp", position: "50% 34%" },
  { id: "ceremonie", image: "/ambiance/11-noeud-papillon-ivoire.webp", position: "50% 34%" },
  { id: "femmes", image: "/ambiance/12-veste-femme-ivoire.webp", position: "50% 32%" },
];

const COPY = {
  fr: {
    labels: { hommes: "Costumes homme", ceremonie: "Mariage", femmes: "Créations féminines" } as Record<ModelCategory, string>,
    kicker: "Nos créations",
    title: "Une collection pour chaque occasion",
    choose: "Choisir une collection",
    close: "Refermer",
    discover: "Découvrir",
    models: "Les modèles",
    wedding: "Préparer ma tenue de mariage →",
    price: "Prix selon tissu",
    ask: "Demander ce modèle",
  },
  en: {
    labels: { hommes: "Men's suits", ceremonie: "Weddings", femmes: "Women's designs" } as Record<ModelCategory, string>,
    kicker: "Our designs",
    title: "A collection for every occasion",
    choose: "Choose a collection",
    close: "Close",
    discover: "Discover",
    models: "The models",
    wedding: "Plan my wedding outfit →",
    price: "Price depends on the cloth",
    ask: "Ask about this model",
  },
};

export function ModelsGrid({ models, lang }: { models: Model[]; lang: Lang }) {
  const c = COPY[lang];
  const [filter, setFilter] = useState<ModelCategory | null>(null);
  const shown = filter ? models.filter((m) => m.categories.includes(filter)) : [];

  return (
    <div>
      <div className="mb-10 text-center">
        <p className={styles.kicker}>{c.kicker}</p>
        <h2 className={`${styles.heading} ${styles.sectionHead} mt-2`}>{c.title}</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:gap-5" role="group" aria-label={c.choose}>
        {COLLECTIONS.map((f) => (
          <Fragment key={f.id}>
            <button
              type="button"
              aria-expanded={filter === f.id}
              aria-controls={`catalogue-${f.id}`}
              onClick={() => setFilter(filter === f.id ? null : f.id)}
              className={styles.collectionCard}
            >
              <Image src={f.image} alt="" fill sizes="(min-width: 640px) 30vw, 91vw" style={{ objectPosition: f.position }} />
              <span className="font-serif text-[clamp(1.45rem,2.4vw,2.35rem)] leading-tight">{c.labels[f.id]}</span>
              <span className="mt-1.5 text-base">{filter === f.id ? c.close : c.discover} <span aria-hidden="true">{filter === f.id ? "−" : "→"}</span></span>
            </button>
            <div id={`catalogue-${f.id}`} hidden={filter !== f.id} className="border-t border-rule py-5 sm:order-1 sm:col-span-3">
              {filter === f.id && (
                <>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-2xl">{c.models} · {c.labels[f.id]}</h3>
                    {f.id === "ceremonie" && <Link href={href(lang, "/mariage")} className="link py-2">{c.wedding}</Link>}
                  </div>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {shown.map((m) => (
                      <li key={m.slug} className="flex flex-col bg-white">
                        <div className="relative aspect-4/3">
                          <Image src={m.image} alt={m.alt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 91vw" className="object-contain" />
                        </div>
                        <div className="flex flex-1 flex-col gap-2 border-t border-rule p-5">
                          <h4 className="font-serif text-[26px] leading-tight">{m.name}</h4>
                          <p className="text-slate">{m.detail}</p>
                          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                            <span className="font-medium">{c.price}</span>
                            <Link href={href(lang, `/?modele=${m.slug}#rdv`)} className="link py-3" aria-label={`${c.ask}${lang === "en" ? ":" : " :"} ${m.name}`}>{c.ask}</Link>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
