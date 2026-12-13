import { RootDocument, rootMetadata } from "@/components/site/RootDocument";

// Disposition racine du site en anglais : <html lang="en"> dès le rendu serveur.
export const metadata = rootMetadata("en");

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
