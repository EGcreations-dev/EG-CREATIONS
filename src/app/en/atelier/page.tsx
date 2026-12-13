import { AtelierPage, atelierMetadata, type AtelierSearch } from "@/components/pages/AtelierPage";

export const metadata = atelierMetadata("en");

export default function Page({ searchParams }: { searchParams: Promise<AtelierSearch> }) {
  return <AtelierPage lang="en" searchParams={searchParams} />;
}
