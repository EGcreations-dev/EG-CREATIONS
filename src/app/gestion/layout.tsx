import { RootDocument, rootMetadata } from "@/components/site/RootDocument";

// Disposition racine de l'outil de gestion, en français, à part du site public : elle garde
// les métadonnées d'avant le site anglais.
export const metadata = rootMetadata("fr");

export default function GestionRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="fr">{children}</RootDocument>;
}
