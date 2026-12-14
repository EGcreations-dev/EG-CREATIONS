import { unsubscribe } from "@/lib/unsubscribe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Désinscription « en un clic » (RFC 8058) : Gmail et Yahoo envoient un POST sur l'adresse de l'en-tête
 * List-Unsubscribe. Un GET (lien ouvert dans un navigateur) mène à la page de désinscription.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  await unsubscribe((await params).token, "email");
  return new Response(null, { status: 204 });
}

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return Response.redirect(new URL(`/desinscription/${(await params).token}`, request.url), 303);
}
