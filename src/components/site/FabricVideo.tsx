"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";

const COPY = {
  fr: {
    label: "De l'eau versée sur plusieurs tissus de costume : elle perle et glisse sans les mouiller",
    pause: "Pause",
    play: "Lire la vidéo",
  },
  en: {
    label: "Water poured over several suit cloths: it beads and runs off without soaking in",
    pause: "Pause",
    play: "Play the video",
  },
};

/** Vidéo muette qui démarre seule et tourne en boucle ; le bouton permet de la mettre en pause. */
export function FabricVideo({
  src = "/videos/tissus-deperlants.mp4",
  poster = "/videos/tissus-deperlants.jpg",
  label,
  aspect = "aspect-[3/4]",
  background = "bg-panel",
  lang = "fr",
}: { src?: string; poster?: string; label?: string; aspect?: string; background?: string; lang?: Lang } = {}) {
  const c = COPY[lang];
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // L'autoplay natif peut commencer avant que React n'écoute l'événement play.
    setPlaying(!video.paused && !video.ended);
    if (video.paused) video.play().catch(() => {});
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  return (
    <div className="relative mx-auto w-full max-w-[480px] pr-3 sm:pr-4">
      <div aria-hidden="true" className="absolute top-3 right-0 bottom-0 left-3 border border-gold sm:top-4 sm:left-4" />
      <video
        ref={ref}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={poster}
        aria-label={label ?? c.label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={`relative ${aspect} w-full ${background} object-cover shadow-[0_30px_80px_rgba(0,0,0,0.55)]`}
      >
        <source src={src} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        className="absolute bottom-3 left-3 min-h-11 bg-ink/85 px-4 text-[13px] font-medium tracking-[0.16em] text-white uppercase hover:bg-ink"
      >
        {playing ? c.pause : c.play}
      </button>
    </div>
  );
}
