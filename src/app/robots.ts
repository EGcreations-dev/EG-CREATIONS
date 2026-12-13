import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/stripe";

export default function robots(): MetadataRoute.Robots {
  // Une démonstration ne doit pas être référencée.
  if (process.env.DEMO_MODE === "true") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/gestion", "/mon-espace", "/atelier", "/en/mon-espace", "/en/atelier", "/paiement", "/auth", "/api"] },
    sitemap: `${appBaseUrl()}/sitemap.xml`,
  };
}
