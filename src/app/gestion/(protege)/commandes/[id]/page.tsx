import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { advanceOrderStep, createDepositLink } from "@/app/gestion/_actions/commandes";
import { ActionButton } from "@/components/gestion/ActionButton";
import { CopyButton } from "@/components/gestion/CopyButton";
import { FittingForm, PaymentForm } from "@/components/gestion/OrderForms";
import { Card, CardLink, Chip, PageHeader, Pill } from "@/components/gestion/ui";
import { capitalize, fittingLabel, isoTime, labelOf, ORDER_TONE, paymentLabel, remaining } from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { fabricSwatchStyle, MEASUREMENTS, ORDER_STEPS } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros, isoDay, shortDate } from "@/lib/format";
import { supplierRef } from "@/lib/auth0";

export const metadata: Metadata = { title: "Commande" };

const STEPS = Object.keys(ORDER_STEPS);

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-rule py-2.5">
      <dt className="text-slate">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

/** « Encolure 40 », « Poitrine 102 »… dans l'ordre de la fiche de mesures. */
function measurementLines(json: string | null): string[] {
  let raw: Record<string, unknown> = {};
  try {
    raw = json ? JSON.parse(json) : {};
  } catch {
    // fiche de mesures illisible : on fait comme si elle était vide
  }
  return Object.entries(MEASUREMENTS)
    .filter(([key]) => typeof raw[key] === "number")
    .map(([key, label]) => `${label} ${String(raw[key]).replace(".", ",")}`);
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: {
      client: true,
      fabric: true,
      lapelStyle: true,
      vestStyle: true,
      shirtFabric: true,
      button: { omit: { photo: true } },
      shirtButton: { omit: { photo: true } },
    },
  });
  if (!order) notFound();

  // Texte prêt à envoyer au fournisseur : références du tissu et des styles, puis les mesures du client.
  const supplier = [
    ["Tissu", supplierRef(order.fabric?.reference), order.fabricLabel],
    ["Revers", supplierRef(order.lapelStyle?.reference), order.lapelStyle?.name],
    ["Gilet", supplierRef(order.vestStyle?.reference), order.vestStyle?.name],
    ["Tissu chemise", supplierRef(order.shirtFabric?.reference), order.shirtFabric?.name],
    ["Boutons", supplierRef(order.button?.reference), order.button?.name],
    ["Boutons chemise", supplierRef(order.shirtButton?.reference), order.shirtButton?.name],
  ].filter((line): line is [string, string, string] => Boolean(line[1]));
  const measures = measurementLines(order.client.measurements);
  const supplierText = [
    ...supplier.map(([label, reference]) => `${label} ${reference}`),
    `Mesures : ${measures.length ? measures.join(", ") : "à prendre"}`,
  ].join(" | ");

  const next = STEPS[STEPS.indexOf(order.step) + 1];
  const rest = remaining(order);
  const depositDue = order.depositCents ? Math.max(0, order.depositCents - order.paidCents) : 0;

  return (
    <>
      <PageHeader
        title={`${order.piece}, ${order.client.firstName} ${order.client.lastName}`}
        subtitle={`Commande du ${shortDate(order.createdAt)}`}
      >
        <CardLink href="/gestion/commandes">Retour aux commandes</CardLink>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="La commande" aside={<CardLink href={`/gestion/clients/${order.clientId}`}>Fiche et mesures</CardLink>}>
          <dl>
            <Line label="Tissu">
              {order.fabric ? <Chip style={fabricSwatchStyle(order.fabric.color, order.fabric.pattern, order.fabric.image)} /> : null}
              {order.fabricLabel}
            </Line>
            {order.shirtFabric ? (
              <Line label="Chemise">
                <Chip style={fabricSwatchStyle(order.shirtFabric.color, order.shirtFabric.pattern, order.shirtFabric.image)} />
                {order.shirtFabric.name}
              </Line>
            ) : null}
            {order.button ? <Line label="Boutons">{order.button.name}</Line> : null}
            {order.shirtButton ? <Line label="Boutons de chemise">{order.shirtButton.name}</Line> : null}
            <Line label="Étape">
              <Pill tone={ORDER_TONE[order.step]}>{labelOf(ORDER_STEPS, order.step)}</Pill>
            </Line>
            <Line label="Essayage">{capitalize(fittingLabel(order))}</Line>
          </dl>
          {order.details ? <p className="border-t border-rule pt-3 text-[15px] text-body">{order.details}</p> : null}
          {next ? (
            <div>
              <ActionButton action={advanceOrderStep} fields={{ id: order.id, from: order.step }} variant="ink">
                Passer à : {labelOf(ORDER_STEPS, next)}
              </ActionButton>
            </div>
          ) : null}
        </Card>

        <Card title="Règlement">
          <dl>
            <Line label="Prix">{euros(order.priceCents)}</Line>
            <Line label="Acompte convenu">{order.depositCents ? euros(order.depositCents) : "aucun"}</Line>
            <Line label="Déjà réglé">{euros(order.paidCents)}</Line>
            <Line label="Reste dû">{rest == null ? "à définir" : euros(rest)}</Line>
            <Line label="État">{paymentLabel(order)}</Line>
          </dl>
        </Card>

        <Card title="Planifier l'essayage">
          <FittingForm
            orderId={order.id}
            day={order.fittingAt ? isoDay(order.fittingAt) : ""}
            time={order.fittingAt ? isoTime(order.fittingAt) : ""}
          />
        </Card>

        <Card title="Règlement reçu à l'atelier">
          {rest === 0 ? (
            <p className="text-slate">Cette commande est soldée.</p>
          ) : (
            <PaymentForm orderId={order.id} />
          )}
        </Card>
      </div>

      <Card title="Pour le fournisseur">
        <p className="text-[15px] text-slate">
          Ces références ne sont visibles que dans l&apos;outil de gestion. Le client, lui, ne voit que le nom du tissu
          et des styles.
        </p>
        {supplier.length === 0 ? (
          <p className="text-slate">Le tissu de cette commande n&apos;a pas de référence fournisseur.</p>
        ) : (
          <dl>
            {supplier.map(([label, reference, name]) => (
              <Line key={label} label={label}>
                <strong>{reference}</strong>, {name}
              </Line>
            ))}
          </dl>
        )}
        <p className="w-full border border-rule bg-paper px-3 py-2 text-sm break-words select-all">{supplierText}</p>
        <CopyButton text={supplierText} label="Copier pour le fournisseur" done="Texte copié." />
      </Card>

      <Card title="Acompte en ligne">
        <p className="max-w-3xl text-[15px] text-body">
          Le client règle son acompte par carte sur une page sécurisée Stripe. L'acompte l'engage fermement : un
          vêtement sur mesure n'ouvre pas de droit de rétractation, et la page de paiement le lui rappelle. Le montant
          est porté au règlement dès que Stripe confirme le paiement.
        </p>
        <p className="max-w-3xl border-l-2 border-gold bg-mist px-3 py-2 text-[15px] font-medium">
          Commande prise au domicile du client : attendre 7 jours avant d'envoyer ce lien.
        </p>

        {!order.depositCents ? (
          <p className="text-slate">Aucun acompte n'est défini pour cette commande.</p>
        ) : depositDue === 0 ? (
          <p className="text-slate">L'acompte de {euros(order.depositCents)} est réglé.</p>
        ) : (
          <>
            {order.stripeUrl ? (
              <div className="flex flex-col items-start gap-3 border-t border-rule pt-4">
                <p className="text-[15px] text-slate">
                  Lien à envoyer au client pour un acompte de {euros(depositDue)}. Il reste valable 24 heures.
                </p>
                <p className="w-full border border-rule bg-paper px-3 py-2 text-sm break-all select-all">{order.stripeUrl}</p>
                <CopyButton text={order.stripeUrl} />
              </div>
            ) : null}
            <div>
              <ActionButton action={createDepositLink} fields={{ id: order.id }} variant={order.stripeUrl ? "outline" : "ink"}>
                {order.stripeUrl ? "Créer un nouveau lien" : "Créer le lien d'acompte"}
              </ActionButton>
            </div>
          </>
        )}
      </Card>

    </>
  );
}
