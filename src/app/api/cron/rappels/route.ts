import { addDays } from "@/components/gestion/util";
import { db } from "@/lib/db";
import { isoDay, parisDate } from "@/lib/format";
import { isMailConfigured } from "@/lib/mail";
import { sendReminder } from "@/lib/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Rappels de la veille. Appelée chaque jour par Vercel Cron (vercel.json) ou Clever Cloud (clevercloud/cron.json), qui joint
 * « Authorization: Bearer CRON_SECRET ». Sans ce secret, la route refuse tout le monde.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Non autorisé", { status: 401 });
  }
  if (!isMailConfigured) return Response.json({ sent: 0, reason: "e-mails non configurés" });

  const tomorrow = addDays(isoDay(new Date()), 1);
  const appointments = await db.appointment.findMany({
    where: {
      status: "confirme",
      reminderAt: null,
      email: { not: null },
      startsAt: { gte: parisDate(tomorrow, "00:00"), lt: parisDate(addDays(tomorrow, 1), "00:00") },
    },
  });

  let sent = 0;
  for (const appointment of appointments) {
    if (await sendReminder(appointment)) {
      await db.appointment.update({ where: { id: appointment.id }, data: { reminderAt: new Date() } });
      sent++;
    }
  }
  return Response.json({ sent, due: appointments.length });
}
