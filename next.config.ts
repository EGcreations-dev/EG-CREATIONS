import type { NextConfig } from "next";

/**
 * Adresses de l'ancien site (WordPress et boutique WooCommerce, avec ou sans « index.php ») encore connues de
 * Google : redirection permanente vers la page équivalente du nouveau site. Google remplace ainsi l'ancien
 * résultat, et un visiteur qui clique sur un vieux lien arrive au bon endroit au lieu d'une page introuvable.
 */
const OLD_SITE: [string, string][] = [
  ["/produit/:slug*", "/#modeles"],
  ["/categorie-produit/:path*", "/#modeles"],
  ["/femmes/:path*", "/#modeles"],
  ["/hommes/:path*", "/#modeles"],
  ["/shop-2/:path*", "/#modeles"],
  ["/boutique/:path*", "/#modeles"],
  ["/promotions/:path*", "/#modeles"],
  ["/souhaits/:path*", "/#modeles"],
  ["/cart/:path*", "/#modeles"],
  ["/panier/:path*", "/#modeles"],
  ["/checkout/:path*", "/#rdv"],
  ["/commande/:path*", "/#rdv"],
  ["/my-account/:path*", "/mon-espace"],
  ["/mon-compte/:path*", "/mon-espace"],
  ["/contact/:path*", "/#contact"],
  ["/experience/:path*", "/#maison"],
  ["/a-propos/:path*", "/#maison"],
  ["/retouches-egcreation/:path*", "/retouches"],
];

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  // Photos des modèles envoyées depuis la gestion (réduites dans le navigateur, 1,5 Mo au plus)
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async redirects() {
    return [
      ...OLD_SITE.flatMap(([source, destination]) => [
        { source, destination, permanent: true },
        { source: `/index.php${source}`, destination, permanent: true },
      ]),
      // Toute autre ancienne page en « index.php », et les accès d'administration de WordPress : l'accueil.
      { source: "/index.php/:path*", destination: "/", permanent: true },
      { source: "/index.php", destination: "/", permanent: true },
      { source: "/wp-login.php", destination: "/", permanent: true },
      { source: "/wp-admin/:path*", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
