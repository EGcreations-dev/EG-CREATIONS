// Envoi de SMS par l'API d'OVHcloud (offre SMS), sans dépendance : appels HTTP signés.
// Variables : OVH_APP_KEY, OVH_APP_SECRET, OVH_CONSUMER_KEY, OVH_SMS_SERVICE (ex. sms-ab12345-1)
// et, si un expéditeur a été validé chez OVH, OVH_SMS_SENDER (ex. EGCreation).
import { createHash } from "node:crypto";

const API = "https://eu.api.ovh.com/1.0";

export const isSmsConfigured = Boolean(
  process.env.OVH_APP_KEY && process.env.OVH_APP_SECRET && process.env.OVH_CONSUMER_KEY && process.env.OVH_SMS_SERVICE,
);

let clockOffset: number | null = null;

/** Décalage entre notre horloge et celle d'OVH, qui refuse les signatures mal datées. */
async function ovhTime(): Promise<number> {
  if (clockOffset === null) {
    const server = Number(await (await fetch(`${API}/auth/time`)).text());
    clockOffset = server - Math.floor(Date.now() / 1000);
  }
  return Math.floor(Date.now() / 1000) + clockOffset;
}

async function ovh(method: "GET" | "POST", path: string, body?: unknown): Promise<{ ok: boolean; status: number; data: unknown }> {
  const url = `${API}${path}`;
  const payload = body === undefined ? "" : JSON.stringify(body);
  const ts = await ovhTime();
  const sig = createHash("sha1")
    .update([process.env.OVH_APP_SECRET, process.env.OVH_CONSUMER_KEY, method, url, payload, ts].join("+"))
    .digest("hex");
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Ovh-Application": process.env.OVH_APP_KEY!,
      "X-Ovh-Consumer": process.env.OVH_CONSUMER_KEY!,
      "X-Ovh-Timestamp": String(ts),
      "X-Ovh-Signature": `$1$${sig}`,
    },
    body: payload || undefined,
  });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) };
}

/**
 * Envoie un SMS commercial. OVH ajoute lui-même la mention « STOP au … » (noStopClause: false),
 * obligatoire pour la prospection, et inscrit d'office sur liste noire ceux qui répondent STOP.
 */
export async function sendSms(to: string, message: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSmsConfigured) return { ok: false, error: "SMS non configurés" };
  try {
    const sender = process.env.OVH_SMS_SENDER;
    const r = await ovh("POST", `/sms/${process.env.OVH_SMS_SERVICE}/jobs`, {
      message,
      receivers: [to],
      charset: "UTF-8",
      coding: "7bit",
      priority: "high",
      noStopClause: false,
      ...(sender ? { sender } : { senderForResponse: true }),
    });
    if (r.ok) {
      const invalid = (r.data as { invalidReceivers?: string[] } | null)?.invalidReceivers ?? [];
      return invalid.length ? { ok: false, error: "Numéro refusé par OVH" } : { ok: true };
    }
    const msg = (r.data as { message?: string } | null)?.message ?? `HTTP ${r.status}`;
    return { ok: false, error: msg.slice(0, 200) };
  } catch (error) {
    return { ok: false, error: String(error).slice(0, 200) };
  }
}

/** Crédits SMS restants sur le compte OVH, pour l'afficher dans la gestion. */
export async function smsCredits(): Promise<number | null> {
  if (!isSmsConfigured) return null;
  try {
    const r = await ovh("GET", `/sms/${process.env.OVH_SMS_SERVICE}`);
    return r.ok ? Number((r.data as { creditsLeft?: number }).creditsLeft ?? 0) : null;
  } catch {
    return null;
  }
}
