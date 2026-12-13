import { ConseilPage, conseilMetadata } from "@/components/pages/ConseilPage";

export const metadata = conseilMetadata("fr");

export default function Page() {
  return <ConseilPage lang="fr" />;
}
