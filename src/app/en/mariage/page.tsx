import { MariagePage, mariageMetadata } from "@/components/pages/MariagePage";

export const metadata = mariageMetadata("en");

export default function Page() {
  return <MariagePage lang="en" />;
}
