import { RootDocument, rootMetadata } from "@/components/site/RootDocument";

// Disposition racine du site en français. Le site anglais (/en) et la gestion ont la leur.
export const metadata = rootMetadata("fr");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="fr">{children}</RootDocument>;
}
