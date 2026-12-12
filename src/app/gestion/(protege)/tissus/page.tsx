import type { Metadata } from "next";
import Link from "next/link";
import { setFabricOnline, setFabricsOnline } from "@/app/gestion/_actions/tissus";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, PageHeader } from "@/components/gestion/ui";
import { labelOf } from "@/components/gestion/util";
import { requireAdmin } from "@/lib/auth0";
import { careLabel, FABRIC_COLORS, FABRIC_PATTERNS, FABRIC_USAGES, fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros } from "@/lib/format";
import { supplierRef } from "@/lib/auth0";

export const metadata: Metadata = { title: "Catalogue de tissus" };

type Search = { usage?: string; livre?: string; gamme?: string; couleur?: string; motif?: string; etat?: string };

export default async function FabricsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const q = await searchParams;
  const filter = { usage: q.usage && q.usage in FABRIC_USAGES ? q.usage : "", livre: q.livre ?? "", gamme: q.gamme ?? "", couleur: q.couleur ?? "", motif: q.motif ?? "" };
  const etat = q.etat === "en-ligne" || q.etat === "masques" ? q.etat : "";

  const [books, gammes, total, online, fabrics] = await Promise.all([
    db.book.findMany({ orderBy: { sortOrder: "asc" } }),
    db.fabric.findMany({ distinct: ["gamme"], select: { gamme: true }, orderBy: { gamme: "asc" } }),
    db.fabric.count(),
    db.fabric.count({ where: { online: true } }),
    db.fabric.findMany({
      where: {
        usage: filter.usage || undefined,
        bookId: filter.livre === "hors-livre" ? null : filter.livre || undefined,
        gamme: filter.gamme || undefined,
        colorName: filter.couleur || undefined,
        pattern: filter.motif || undefined,
        online: etat ? etat === "en-ligne" : undefined,
      },
      include: { book: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);
  const hidden = fabrics.filter((f) => !f.online).length;
  const filtered = Boolean(filter.usage || filter.livre || filter.gamme || filter.couleur || filter.motif || etat);

  const selects: { name: keyof Search; label: string; all: string; options: [string, string][] }[] = [
    { name: "usage", label: "Usage", all: "Costume et chemise", options: Object.entries(FABRIC_USAGES) },
    { name: "livre", label: "Livre", all: "Tous les livres", options: [...books.map((b): [string, string] => [b.id, `${b.name}, ${b.gamme}`]), ["hors-livre", "Hors livre"]] },
    { name: "gamme", label: "Gamme", all: "Toutes les gammes", options: gammes.map((g) => [g.gamme, g.gamme]) },
    { name: "couleur", label: "Couleur", all: "Toutes les couleurs", options: FABRIC_COLORS.map((c) => [c, c]) },
    { name: "motif", label: "Motif", all: "Tous les motifs", options: Object.entries(FABRIC_PATTERNS) },
    { name: "etat", label: "Visibilité", all: "En ligne et masqués", options: [["en-ligne", "En ligne"], ["masques", "Masqués"]] },
  ];

  return (
    <>
      <PageHeader title="Catalogue de tissus" subtitle={`${total} tissu${total > 1 ? "s" : ""}, dont ${online} en ligne`}>
        <Link href="/gestion/tissus/nouveau" className="btn btn-ink">
          Ajouter un tissu
        </Link>
      </PageHeader>

      <Card>
        <p className="text-[15px] text-slate">
          Un tissu en ligne apparaît dans l&apos;atelier de création du site. Les références fournisseur ne sont visibles
          qu&apos;ici : le site n&apos;affiche que le nom du tissu.
        </p>
        <form method="get" className="grid gap-3 border-t border-rule pt-4 sm:grid-cols-3 xl:grid-cols-4">
          {selects.map((s) => (
            <label key={s.name} className="flex flex-col gap-1.5 text-[15px] font-medium">
              {s.label}
              <select name={s.name} defaultValue={s.name === "etat" ? etat : filter[s.name as keyof typeof filter]} className="field">
                <option value="">{s.all}</option>
                {s.options.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <div className="flex items-end gap-3">
            <button type="submit" className="btn btn-ink">
              Filtrer
            </button>
            {filtered ? (
              <Link href="/gestion/tissus" className="link inline-flex min-h-12 items-center text-[15px] whitespace-nowrap">
                Tout voir
              </Link>
            ) : null}
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <p className="font-medium" role="status">
            {fabrics.length} tissu{fabrics.length > 1 ? "s" : ""} affiché{fabrics.length > 1 ? "s" : ""}
            {hidden > 0 ? `, dont ${hidden} masqué${hidden > 1 ? "s" : ""}` : ""}
          </p>
          {hidden > 0 && etat !== "en-ligne" ? (
            <ActionButton action={setFabricsOnline} fields={{ ...filter, online: "true" }} variant="ink">
              Mettre en ligne {hidden > 1 ? `ces ${hidden} tissus` : "ce tissu"}
            </ActionButton>
          ) : null}
          {filtered && fabrics.length > hidden && etat !== "masques" ? (
            <ActionButton action={setFabricsOnline} fields={{ ...filter, online: "false" }}>
              Masquer {fabrics.length - hidden > 1 ? `ces ${fabrics.length - hidden} tissus` : "ce tissu"}
            </ActionButton>
          ) : null}
        </div>

        {fabrics.length === 0 ? (
          <p className="border-t border-rule pt-4 text-slate">
            {filtered ? "Aucun tissu ne correspond à ces filtres." : "Le catalogue est vide : l'atelier de création du site n'a aucun tissu à proposer."}
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {fabrics.map((f) => (
              <li key={f.id} className="flex flex-col border border-rule">
                <div aria-hidden="true" className="h-[88px]" style={fabricSwatchStyle(f.color, f.pattern, f.image)} />
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <div className="font-medium">{f.name}</div>
                  {f.reference ? <div className="text-sm font-medium text-navy">Réf. {supplierRef(f.reference)}</div> : null}
                  <div className="text-sm text-slate">
                    {[labelOf(FABRIC_USAGES, f.usage), f.book?.name, f.gamme, labelOf(FABRIC_PATTERNS, f.pattern).toLowerCase()].filter(Boolean).join(", ")}
                  </div>
                  {f.care ? <div className="text-sm text-slate">Entretien : {careLabel(f.care).toLowerCase()}</div> : null}
                  <div className="text-sm text-slate">
                    {f.suitPriceCents != null ? `Costume dès ${euros(f.suitPriceCents)}` : "Prix non renseigné"}
                  </div>
                  <div className="text-sm text-navy">{f.online ? "En ligne" : "Masqué"}</div>
                  <div className="mt-auto flex flex-col items-start gap-1 pt-2">
                    <ActionButton action={setFabricOnline} fields={{ id: f.id, online: String(!f.online) }}>
                      {f.online ? "Masquer" : "Mettre en ligne"}
                    </ActionButton>
                    <Link
                      href={`/gestion/tissus/${f.id}`}
                      className="link inline-flex min-h-11 items-center text-[15px]"
                      aria-label={`Modifier ${f.name}`}
                    >
                      Modifier
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
