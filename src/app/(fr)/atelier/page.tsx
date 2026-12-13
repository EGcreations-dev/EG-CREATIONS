import { AtelierPage, atelierMetadata, type AtelierSearch } from "@/components/pages/AtelierPage";

export const metadata = atelierMetadata("fr");

export default function Page({ searchParams }: { searchParams: Promise<AtelierSearch> }) {
  return <AtelierPage lang="fr" searchParams={searchParams} />;
}
