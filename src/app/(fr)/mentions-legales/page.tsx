import { MentionsLegalesPage, mentionsLegalesMetadata } from "@/components/pages/MentionsLegalesPage";

export const metadata = mentionsLegalesMetadata("fr");

export default function Page() {
  return <MentionsLegalesPage lang="fr" />;
}
