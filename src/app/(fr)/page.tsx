import { HomePage, homeMetadata, type HomeSearch } from "@/components/pages/HomePage";

export const metadata = homeMetadata("fr");

export default function Page({ searchParams }: { searchParams: Promise<HomeSearch> }) {
  return <HomePage lang="fr" searchParams={searchParams} />;
}
