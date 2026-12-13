import type { MetadataRoute } from "next";

// Manifeste : nom et icônes quand le site est ajouté à l'écran d'accueil d'un téléphone.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "E-G Création, tailleur à Paris 8e",
    short_name: "E-G Création",
    description: "Costumes et chemises sur mesure, atelier de retouches, rue de Ponthieu à Paris.",
    start_url: "/",
    display: "standalone",
    background_color: "#1a1513",
    theme_color: "#1a1513",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
