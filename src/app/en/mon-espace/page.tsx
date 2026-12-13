import { MonEspacePage, monEspaceMetadata } from "@/components/pages/MonEspacePage";

// Page personnelle : jamais prérendue ni mise en cache.
export const dynamic = "force-dynamic";

export const metadata = monEspaceMetadata("en");

export default function Page() {
  return <MonEspacePage lang="en" />;
}
