import { ConseilPage, conseilMetadata } from "@/components/pages/ConseilPage";

export const metadata = conseilMetadata("en");

export default function Page() {
  return <ConseilPage lang="en" />;
}
