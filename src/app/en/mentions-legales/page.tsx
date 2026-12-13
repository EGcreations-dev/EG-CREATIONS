import { MentionsLegalesPage, mentionsLegalesMetadata } from "@/components/pages/MentionsLegalesPage";

export const metadata = mentionsLegalesMetadata("en");

export default function Page() {
  return <MentionsLegalesPage lang="en" />;
}
