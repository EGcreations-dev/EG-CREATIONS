import { HomePage, homeMetadata, type HomeSearch } from "@/components/pages/HomePage";

export const metadata = homeMetadata("en");

export default function Page({ searchParams }: { searchParams: Promise<HomeSearch> }) {
  return <HomePage lang="en" searchParams={searchParams} />;
}
