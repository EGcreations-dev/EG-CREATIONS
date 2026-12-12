import type { Metadata } from "next";
import Link from "next/link";
import { setStyleOnline } from "@/app/gestion/_actions/styles";
import { CUTS, widthLabel, type CutId } from "@/components/atelier/options";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, Empty, PageHeader, TD, TH } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { STYLE_CATEGORIES, type StyleCategory } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros } from "@/lib/format";
import { supplierRef } from "@/lib/auth0";

export const metadata: Metadata = { title: "Revers et gilets" };

export default async function StylesPage() {
  await requireAdmin();
  const styles = await db.style.findMany({ orderBy: { sortOrder: "asc" } });
  const categories = (Object.keys(STYLE_CATEGORIES) as StyleCategory[]).filter((c) => styles.some((s) => s.category === c));

  return (
    <>
      <PageHeader
        title="Revers et gilets"
        subtitle={`${styles.length} style${styles.length > 1 ? "s" : ""}, dont ${styles.filter((s) => s.online).length} en ligne`}
      />
      {styles.length === 0 ? (
        <Card>
          <Empty>La collection de styles n&apos;est pas encore importée.</Empty>
        </Card>
      ) : null}
      {categories.map((category) => (
        <Card key={category} title={STYLE_CATEGORIES[category]}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-rule">
                  <th className={TH}>Référence</th>
                  <th className={TH}>Nom sur le site</th>
                  <th className={TH}>Largeur</th>
                  <th className={TH}>Coupes</th>
                  <th className={TH}>Supplément</th>
                  <th className={TH}>Site</th>
                  <th className={TH}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {styles
                  .filter((s) => s.category === category)
                  .map((s) => (
                    <tr key={s.id} className="border-b border-rule align-top last:border-0">
                      <td className={`${TD} font-medium whitespace-nowrap text-navy`}>{supplierRef(s.reference)}</td>
                      <td className={TD}>
                        <div className="font-medium">{s.name}</div>
                        {s.description ? <div className="text-sm text-slate">{s.description}</div> : null}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>{widthLabel(s.widthCm) ?? "non précisée"}</td>
                      <td className={TD}>
                        {s.compatible
                          .split(",")
                          .filter(Boolean)
                          .map((cut) => CUTS[cut as CutId]?.short ?? cut)
                          .join(", ") || "Toutes"}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>{s.supplementCents ? euros(s.supplementCents) : "aucun"}</td>
                      <td className={`${TD} whitespace-nowrap`}>{s.online ? "En ligne" : "Masqué"}</td>
                      <td className={TD}>
                        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                          <Link
                            href={`/gestion/styles/${s.id}`}
                            className="link inline-flex min-h-11 items-center"
                            aria-label={`Modifier ${s.name}`}
                          >
                            Modifier
                          </Link>
                          <ActionButton action={setStyleOnline} fields={{ id: s.id, online: String(!s.online) }}>
                            {s.online ? "Masquer" : "Mettre en ligne"}
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </>
  );
}
