import { processInvitations } from "@/lib/invitations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Envoi des invitations en attente, par petits lots. Appelée toutes les 10 minutes par Clever Cloud
 * (clevercloud/cron.json) avec « Authorization: Bearer CRON_SECRET ».
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Non autorisé", { status: 401 });
  }
  return Response.json(await processInvitations());
}
