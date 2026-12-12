import type { Metadata } from "next";
import Link from "next/link";
import { markCreationHandled } from "@/app/gestion/_actions/creations";
import { setAppointmentStatus } from "@/app/gestion/_actions/rendez-vous";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, CardLink, Chip, Empty, PageHeader, Pill, TD, TH } from "@/components/gestion/ui";
import {
  addDays,
  capitalize,
  dayStart,
  fittingLabel,
  labelOf,
  ORDER_TONE,
  paymentLabel,
  PLACE_SHORT,
  weekStart,
  when,
} from "@/components/gestion/util";
import { requireAdmin, supplierRef } from "@/lib/auth0";
import { fabricSwatchStyle, NEEDS, ORDER_STEPS } from "@/lib/constants";
import { creationSupplies, supplyLines } from "@/lib/creation-supplies";
import { db } from "@/lib/db";
import { hour, isoDay, longDate } from "@/lib/format";

export const metadata: Metadata = { title: "Tableau de bord" };

function Counter({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="flex-[1_1_180px] border border-rule bg-white p-5">
      <div className="text-[15px] text-slate">{label}</div>
      <div className="font-serif text-[44px] leading-tight">{value}</div>
      <div className="text-sm text-slate">{detail}</div>
    </div>
  );
}

export default async function DashboardPage() {
  const admin = await requireAdmin();

  const now = new Date();
  const today = isoDay(now);
  const todayStart = dayStart(today);
  const tomorrowStart = dayStart(addDays(today, 1));
  const afterTomorrowStart = dayStart(addDays(today, 2));
  const monday = weekStart(today);
  const inToday = { gte: todayStart, lt: tomorrowStart };

  const [appointments, requests, orders, fittingsThisWeek, alterationsDue, alterationsTomorrow, creations] =
    await Promise.all([
      db.appointment.findMany({
        where: { startsAt: inToday, status: { not: "annule" } },
        orderBy: { startsAt: "asc" },
      }),
      db.appointment.findMany({ where: { status: "demande" }, orderBy: { startsAt: "asc" }, take: 20 }),
      db.order.findMany({
        where: { step: { not: "livre" } },
        include: { client: true, fabric: true },
        orderBy: { createdAt: "desc" },
      }),
      db.order.count({
        where: { step: { not: "livre" }, fittingAt: { gte: dayStart(monday), lt: dayStart(addDays(monday, 7)) } },
      }),
      db.alteration.count({ where: { status: { not: "rendu" } } }),
      db.alteration.count({
        where: { status: { not: "rendu" }, dueAt: { gte: tomorrowStart, lt: afterTomorrowStart } },
      }),
      db.creation.findMany({ where: { sentAt: { not: null }, handledAt: null }, orderBy: { sentAt: "asc" } }),
    ]);

  const atHome = appointments.filter((a) => a.place === "domicile").length;
  // Références fournisseur des tissus et boutons choisis, pour passer commande sans rouvrir la création.
  const supplies = await creationSupplies(creations.map((c) => c.config));

  // L'agenda réunit les rendez-vous et les essayages de commande prévus aujourd'hui.
  const agenda = [
    ...appointments.map((a) => ({
      key: a.id,
      at: a.startsAt,
      who: a.name,
      what: labelOf(NEEDS, a.need) + (a.status === "demande" ? " (à confirmer)" : ""),
      where: labelOf(PLACE_SHORT, a.place),
    })),
    ...orders
      .filter((o) => o.fittingAt && o.fittingAt >= todayStart && o.fittingAt < tomorrowStart)
      .map((o) => ({
        key: o.id,
        at: o.fittingAt as Date,
        who: `${o.client.firstName} ${o.client.lastName}`,
        what: `Essayage, ${o.piece.toLowerCase()}`,
        where: "Atelier",
      })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  return (
    <>
      <PageHeader title={`Bonjour ${admin.name}`} subtitle={capitalize(longDate(now))}>
        <Link href="/gestion/retouches/nouveau" className="btn btn-outline">
          Nouvelle retouche
        </Link>
        <Link href="/gestion/rendez-vous/nouveau" className="btn btn-ink">
          Nouveau rendez-vous
        </Link>
      </PageHeader>

      {admin.demo ? (
        <p className="border-l-2 border-gold bg-mist px-3 py-2 text-[15px] text-body">
          Données de démonstration : rien de ce qui s'affiche ici ne concerne de vrais clients.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-4">
        <Counter
          label="Rendez-vous aujourd'hui"
          value={appointments.length}
          detail={atHome > 0 ? `dont ${atHome} à domicile` : "aucun à domicile"}
        />
        <Counter
          label="Costumes en fabrication"
          value={orders.length}
          detail={`${fittingsThisWeek} essayage${fittingsThisWeek > 1 ? "s" : ""} cette semaine`}
        />
        <Counter
          label="Retouches à rendre"
          value={alterationsDue}
          detail={alterationsTomorrow > 0 ? `dont ${alterationsTomorrow} pour demain` : "aucune pour demain"}
        />
        <Counter label="Créations reçues du site" value={creations.length} detail="à rappeler" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Agenda du jour" aside={<CardLink href="/gestion/rendez-vous">Tous les rendez-vous</CardLink>}>
          {agenda.length === 0 ? (
            <Empty>Aucun rendez-vous ni essayage aujourd'hui.</Empty>
          ) : (
            <ul>
              {agenda.map((a) => (
                <li key={a.key} className="flex gap-4 border-t border-rule py-3.5">
                  <div className="w-14 shrink-0 font-medium">{hour(a.at)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{a.who}</div>
                    <div className="text-[15px] text-slate">{a.what}</div>
                  </div>
                  <div className="text-sm whitespace-nowrap text-navy">{a.where}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Demandes à confirmer">
          {requests.length === 0 ? (
            <Empty>Aucune demande en attente. Les demandes faites sur le site arrivent ici.</Empty>
          ) : (
            <ul>
              {requests.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 border-t border-rule py-3.5">
                  <div>
                    <div className="font-medium">
                      {r.name}, {when(r.startsAt, now)}
                    </div>
                    <div className="text-[15px] text-slate">
                      {labelOf(NEEDS, r.need)}, {labelOf(PLACE_SHORT, r.place).toLowerCase()}
                      {r.address ? ` (${r.address})` : ""}. <a href={`tel:${r.phone}`} className="link">{r.phone}</a>
                    </div>
                    {r.creation ? <div className="mt-1 text-[15px]">Création jointe : {r.creation}</div> : null}
                    {r.message ? <div className="mt-1 text-[15px] text-body">« {r.message} »</div> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <ActionButton action={setAppointmentStatus} fields={{ id: r.id, status: "confirme" }} variant="ink">
                      Confirmer
                    </ActionButton>
                    <ActionButton action={setAppointmentStatus} fields={{ id: r.id, status: "annule" }}>
                      Refuser
                    </ActionButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Commandes en cours" aside={<CardLink href="/gestion/commandes">Toutes les commandes</CardLink>}>
        {orders.length === 0 ? (
          <Empty>
            Aucune commande en cours.{" "}
            <Link href="/gestion/commandes/nouveau" className="link">
              Créer une commande
            </Link>
          </Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
              <thead>
                <tr>
                  {["Client", "Pièce", "Tissu", "Étape", "Essayage", "Règlement"].map((h) => (
                    <th key={h} scope="col" className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-rule">
                    <th scope="row" className={`${TD} text-left font-medium`}>
                      <Link href={`/gestion/commandes/${o.id}`} className="link">
                        {o.client.firstName} {o.client.lastName}
                      </Link>
                    </th>
                    <td className={TD}>{o.piece}</td>
                    <td className={TD}>
                      {o.fabric ? <Chip style={fabricSwatchStyle(o.fabric.color, o.fabric.pattern, o.fabric.image)} /> : null}
                      {o.fabricLabel}
                    </td>
                    <td className={TD}>
                      <Pill tone={ORDER_TONE[o.step]}>{labelOf(ORDER_STEPS, o.step)}</Pill>
                    </td>
                    <td className={TD}>{capitalize(fittingLabel(o, now))}</td>
                    <td className={TD}>{paymentLabel(o)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Créations reçues du site">
        {creations.length === 0 ? (
          <Empty>Aucune création à traiter. Celles que les clients envoient depuis l'atelier de création arrivent ici.</Empty>
        ) : (
          <ul>
            {creations.map((c, i) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 border-t border-rule py-3.5">
                <div className="min-w-0 flex-[1_1_320px]">
                  <div className="font-medium">
                    {c.name}, {c.title}
                  </div>
                  <div className="text-[15px] text-body">{c.summary}</div>
                  {supplyLines(supplies[i]).length > 0 ? (
                    <ul className="mt-1 text-[15px]">
                      {supplyLines(supplies[i]).map((line) => (
                        <li key={line.label}>
                          {line.label} : <strong className="text-navy">{supplierRef(line.reference) ?? "sans référence"}</strong>, {line.name}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="mt-1 text-[15px] text-slate">
                    <a href={`mailto:${c.email}`} className="link">
                      {c.email}
                    </a>
                    {c.sentAt ? `, envoyée ${longDate(c.sentAt)}` : ""}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <Link href={`/gestion/commandes/nouveau?creation=${c.id}`} className="link inline-flex min-h-11 items-center">
                    Créer la commande
                  </Link>
                  <ActionButton action={markCreationHandled} fields={{ id: c.id }}>
                    Marquer comme traitée
                  </ActionButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
