import { db } from "./db";

/** Désinscrit un contact de l'e-mail, du SMS ou des deux. Renvoie false si le lien ne correspond à personne. */
export async function unsubscribe(token: string, channel: "email" | "sms" | "tout"): Promise<boolean> {
  if (!/^[a-z0-9]{10,40}$/i.test(token)) return false;
  const now = new Date();
  const { count } = await db.contact.updateMany({
    where: { token },
    data: {
      ...(channel !== "sms" ? { optOutEmailAt: now } : {}),
      ...(channel !== "email" ? { optOutSmsAt: now } : {}),
    },
  });
  if (count) {
    // Les envois encore en attente pour ce contact sont abandonnés.
    await db.campaignSend.updateMany({
      where: { contact: { token }, status: "attente", ...(channel === "tout" ? {} : { channel }) },
      data: { status: "ignore", error: "désinscrit" },
    });
  }
  return count > 0;
}
