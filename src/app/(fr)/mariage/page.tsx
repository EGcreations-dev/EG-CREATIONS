import { MariagePage, mariageMetadata } from "@/components/pages/MariagePage";

export const metadata = mariageMetadata("fr");

export default function Page() {
  return <MariagePage lang="fr" />;
}
