import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { redirect } from "next/navigation";

export const isAuthConfigured = Boolean(
  process.env.AUTH0_DOMAIN &&
    process.env.AUTH0_CLIENT_ID &&
    process.env.AUTH0_CLIENT_SECRET &&
    process.env.AUTH0_SECRET,
);

/** null tant que les variables Auth0 ne sont pas renseignées. */
export const auth0 = isAuthConfigured ? new Auth0Client() : null;

/** Sans Auth0, l'outil de gestion ne s'ouvre que si DEMO_MODE=true (données fictives). */
export const isDemoMode = !isAuthConfigured && process.env.DEMO_MODE === "true";

/**
 * Référence fournisseur telle qu'affichée dans la gestion. En mode démonstration, la gestion est
 * ouverte sans connexion : les références n'y apparaissent jamais, ni dans le HTML ni dans les props.
 */
export function supplierRef<T extends string | null | undefined>(ref: T): T | string {
  return isDemoMode && ref ? "masquée (démo)" : ref;
}

/** `verified` : l'adresse e-mail a été vérifiée par Auth0. Sans cela, on ne montre aucune donnée de l'atelier. */
export type Customer = { sub: string; name: string; email: string; verified: boolean; demo: boolean };

/** Client connecté, ou null. En mode démonstration, renvoie un client fictif. */
export async function getCustomer(): Promise<Customer | null> {
  if (!auth0) {
    return isDemoMode ? { sub: "demo|client", name: "Client Démo", email: "client@example.com", verified: false, demo: true } : null;
  }
  const session = await auth0.getSession();
  if (!session) return null;
  const email = session.user.email ?? "";
  return { sub: session.user.sub, name: session.user.name ?? email, email, verified: session.user.email_verified === true, demo: false };
}

/**
 * Pages et server actions réservées aux clients inscrits (atelier de création, espace client).
 * Redirige vers l'inscription Auth0 puis revient sur `returnTo`.
 */
export async function requireCustomer(returnTo: string): Promise<Customer> {
  const customer = await getCustomer();
  if (customer) return customer;
  if (!auth0) redirect("/gestion/indisponible");
  redirect(`/auth/login?screen_hint=signup&returnTo=${encodeURIComponent(returnTo)}`);
}

export type Admin ={ name: string; email: string; demo: boolean };

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * À appeler en tête de chaque page et de chaque server action de /gestion.
 * Redirige vers la connexion si besoin ; renvoie l'administrateur connecté.
 */
export async function requireAdmin(): Promise<Admin> {
  if (!auth0) {
    if (isDemoMode) return { name: "Eric", email: "demo@egcreation.fr", demo: true };
    redirect("/gestion/indisponible");
  }
  const session = await auth0.getSession();
  if (!session) redirect("/auth/login?returnTo=/gestion");

  const email = (session.user.email ?? "").toLowerCase();
  const allowed = adminEmails();
  // Liste vide = personne : on n'ouvre jamais les fiches clients à n'importe quel compte Auth0.
  if (!email || !session.user.email_verified || !allowed.includes(email)) {
    redirect("/gestion/indisponible?raison=acces");
  }
  return { name: session.user.given_name ?? session.user.name ?? email, email, demo: false };
}
