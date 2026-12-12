import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";

// Photo d'un bouton envoyée depuis la gestion, retrouvée par l'identifiant public du bouton (jamais sa
// référence fournisseur). Sans photo, renvoie vers l'image de l'import. L'adresse change avec la photo :
// on peut la garder en cache longtemps. Un bouton masqué n'est montré qu'au tailleur.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; version: string }> }) {
  const { slug } = await params;
  const button = await db.button.findUnique({ where: { slug }, select: { photo: true, photoType: true, image: true, online: true } });
  if (!button) return new Response("Introuvable", { status: 404 });
  if (!button.online) await requireAdmin();
  if (button.photo && button.photoType) {
    return new Response(button.photo, {
      headers: {
        "Content-Type": button.photoType,
        "Cache-Control": button.online ? "public, max-age=31536000, immutable" : "private, no-store",
      },
    });
  }
  if (button.image) return Response.redirect(new URL(button.image, req.url), 307);
  return new Response("Introuvable", { status: 404 });
}
