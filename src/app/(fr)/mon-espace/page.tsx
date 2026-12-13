import { MonEspacePage, monEspaceMetadata } from "@/components/pages/MonEspacePage";

// Page personnelle : jamais prérendue ni mise en cache.
export const dynamic = "force-dynamic";

export const metadata = monEspaceMetadata("fr");

export default function Page() {
  return <MonEspacePage lang="fr" />;
}
