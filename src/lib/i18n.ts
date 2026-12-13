// Langues du site public. Le français reste à la racine (/retouches), l'anglais vit sous /en (/en/retouches).
// La gestion, les e-mails et les textes transmis au tailleur restent en français.
import type { Metadata } from "next";

export type Lang = "fr" | "en";
export const LANGS: readonly Lang[] = ["fr", "en"];

/** Locale Intl de chaque langue (dates, nombres, montants). */
export const LOCALE: Record<Lang, string> = { fr: "fr-FR", en: "en-GB" };

/** Langue d'une adresse du site : "/en", "/en/atelier" → en ; tout le reste → fr. */
export function langOf(pathname: string): Lang {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "fr";
}

/** Adresse sans préfixe de langue : "/en/atelier" → "/atelier", "/en" → "/". */
export function stripLang(pathname: string): string {
  if (langOf(pathname) === "fr") return pathname || "/";
  return pathname.slice(3) || "/";
}

/**
 * Lien interne dans la langue voulue. Les ancres de la page courante ("#rdv") ne changent pas.
 *   href("en", "/") → "/en"   href("en", "/#rdv") → "/en#rdv"   href("en", "/atelier?sex=femme") → "/en/atelier?sex=femme"
 */
export function href(lang: Lang, path: string): string {
  if (lang === "fr" || !path.startsWith("/")) return path;
  if (path === "/") return "/en";
  if (path.startsWith("/#") || path.startsWith("/?")) return `/en${path.slice(1)}`;
  return `/en${path}`;
}

/**
 * Adresse canonique et versions linguistiques d'une page publique (balises hreflang).
 * `path` est l'adresse française : "/", "/retouches"…
 */
export function alternates(lang: Lang, path: string): Metadata["alternates"] {
  return {
    canonical: href(lang, path),
    languages: { fr: path, en: href("en", path), "x-default": path },
  };
}
