import { BienvenuePage, bienvenueMetadata } from "@/components/pages/BienvenuePage";

export const metadata = bienvenueMetadata("fr");

export default function Page() {
  return <BienvenuePage lang="fr" />;
}
