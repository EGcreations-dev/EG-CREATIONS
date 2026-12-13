import type { MetadataRoute } from "next";
import { href } from "@/lib/i18n";
import { appBaseUrl } from "@/lib/stripe";

// Chaque page publique existe en français (racine) et en anglais (/en), liées entre elles par hreflang.
const PAGES = ["/", "/conseil", "/mariage", "/retouches", "/mentions-legales", "/cgv", "/confidentialite"];

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => appBaseUrl() + (path === "/" ? "" : path);
  return PAGES.flatMap((path) => {
    const languages = { fr: url(path), en: url(href("en", path)) };
    return (["fr", "en"] as const).map((lang) => ({
      url: languages[lang],
      changeFrequency: "monthly" as const,
      priority: path === "/" ? 1 : 0.7,
      alternates: { languages },
    }));
  });
}
