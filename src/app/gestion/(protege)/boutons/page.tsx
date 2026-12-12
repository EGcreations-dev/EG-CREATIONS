import type { Metadata } from "next";
import Link from "next/link";
import { setButtonOnline, setButtonsOnline } from "@/app/gestion/_actions/boutons";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, PageHeader } from "@/components/gestion/ui";
import { labelOf } from "@/components/gestion/util";
import { requireAdmin, supplierRef } from "@/lib/auth0";
import { BUTTON_CATEGORIES, buttonImage, FABRIC_COLORS } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros } from "@/lib/format";

export const metadata: Metadata = { title: "Boutons" };

type Search = { categorie?: string; couleur?: string; etat?: string };

export default async function ButtonsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const q = await searchParams;
  const filter = {
    categorie: q.categorie && q.categorie in BUTTON_CATEGORIES ? q.categorie : "",
    couleur: q.couleur ?? "",
  };
  const etat = q.etat === "en-ligne" || q.etat === "masques" ? q.etat : "";

  const [total, online, buttons] = await Promise.all([
    db.button.count(),
    db.button.count({ where: { online: true } }),
    db.button.findMany({
      where: {
        category: filter.categorie || undefined,
        colorName: filter.couleur || undefined,
        online: etat ? etat === "en-ligne" : undefined,
      },
      omit: { photo: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);
  const hidden = buttons.filter((b) => !b.online).length;
  const filtered = Boolean(filter.categorie || filter.couleur || etat);

  const selects: { name: keyof Search; label: string; all: string; options: [string, string][] }[] = [
    { name: "categorie", label: "Catégorie", all: "Toutes les catégories", options: Object.entries(BUTTON_CATEGORIES) },
    { name: "couleur", label: "Couleur", all: "Toutes les couleurs", options: FABRIC_COLORS.map((c) => [c, c]) },
    { name: "etat", label: "Visibilité", all: "En ligne et masqués", options: [["en-ligne", "En ligne"], ["masques", "Masqués"]] },
  ];

  return (
    <>
      <PageHeader title="Boutons" subtitle={`${total} bouton${total > 1 ? "s" : ""}, dont ${online} en ligne`} />

      <Card>
        <p className="text-[15px] text-slate">
          Un bouton en ligne peut être proposé dans l&apos;atelier de création du site. Les références fournisseur ne
          sont visibles qu&apos;ici : le site n&apos;affiche que le nom du bouton.
        </p>
        <form method="get" className="grid gap-3 border-t border-rule pt-4 sm:grid-cols-2 xl:grid-cols-4">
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
              <Link href="/gestion/boutons" className="link inline-flex min-h-12 items-center text-[15px] whitespace-nowrap">
                Tout voir
              </Link>
            ) : null}
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
          <p className="font-medium" role="status">
            {buttons.length} bouton{buttons.length > 1 ? "s" : ""} affiché{buttons.length > 1 ? "s" : ""}
            {hidden > 0 ? `, dont ${hidden} masqué${hidden > 1 ? "s" : ""}` : ""}
          </p>
          {hidden > 0 && etat !== "en-ligne" ? (
            <ActionButton action={setButtonsOnline} fields={{ ...filter, online: "true" }} variant="ink">
              Mettre en ligne {hidden > 1 ? `ces ${hidden} boutons` : "ce bouton"}
            </ActionButton>
          ) : null}
          {filtered && buttons.length > hidden && etat !== "masques" ? (
            <ActionButton action={setButtonsOnline} fields={{ ...filter, online: "false" }}>
              Masquer {buttons.length - hidden > 1 ? `ces ${buttons.length - hidden} boutons` : "ce bouton"}
            </ActionButton>
          ) : null}
        </div>

        {buttons.length === 0 ? (
          <p className="border-t border-rule pt-4 text-slate">
            {filtered ? "Aucun bouton ne correspond à ces filtres." : "Aucun bouton : la collection n'est pas encore importée."}
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
            {buttons.map((b) => {
              const image = buttonImage({ ...b, hasPhoto: b.photoType != null });
              return (
                <li key={b.id} className="flex flex-col border border-rule">
                  <div className="grid h-[104px] place-items-center bg-mist">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- petite image déjà au bon format
                      <img src={image} alt="" width={80} height={80} loading="lazy" className="size-20 rounded-full object-cover" />
                    ) : (
                      <span aria-hidden="true" className="size-16 rounded-full border border-field" style={{ backgroundColor: b.color }} />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <div className="font-medium">{b.name}</div>
                    <div className="text-sm font-medium text-navy">Réf. {supplierRef(b.reference)}</div>
                    <div className="text-sm text-slate">
                      {[labelOf(BUTTON_CATEGORIES, b.category), b.colorName?.toLowerCase()].filter(Boolean).join(", ")}
                    </div>
                    <div className="text-sm text-slate">{b.supplementCents ? `Supplément ${euros(b.supplementCents)}` : "Sans supplément"}</div>
                    <div className="text-sm text-navy">{b.online ? "En ligne" : "Masqué"}</div>
                    <div className="mt-auto flex flex-col items-start gap-1 pt-2">
                      <ActionButton action={setButtonOnline} fields={{ id: b.id, online: String(!b.online) }}>
                        {b.online ? "Masquer" : "Mettre en ligne"}
                      </ActionButton>
                      <Link href={`/gestion/boutons/${b.id}`} className="link inline-flex min-h-11 items-center text-[15px]" aria-label={`Modifier ${b.name}`}>
                        Modifier
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
