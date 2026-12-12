// Chausse un costume préparé : prend les souliers d'un autre modèle et les pose sous le bas du pantalon.
// Les souliers sont mis à l'échelle du costume (unités en mètres -> unités du costume), centrés sous les
// jambes, le talon au sol et le haut de la tige caché sous l'ourlet.
// Usage : node scripts/ajouter-souliers.mjs costume.glb source.glb sortie.glb --noeuds=Object_4,Object_6
//         [--unite-source=1] [--unite-costume=0.001] [--recouvrement=0.03]
// Puis : npm run modele:optimiser -- sortie.glb public/models/costume-droit.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { mergeDocuments, prune, unpartition } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";

const [suitPath, shoesPath, output, ...flags] = process.argv.slice(2);
const opt = (name, fallback) => flags.find((f) => f.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const NODES = new Set(opt("noeuds", "").split(",").filter(Boolean));
if (!suitPath || !shoesPath || !output || !NODES.size) {
  console.error("Usage : node scripts/ajouter-souliers.mjs costume.glb source.glb sortie.glb --noeuds=NomA,NomB");
  process.exit(1);
}
const UNIT_SRC = Number(opt("unite-source", 1)); // mètres par unité du modèle source
const UNIT_SUIT = Number(opt("unite-costume", 0.001)); // mètres par unité du costume (Style3D : mm)
const OVERLAP = Number(opt("recouvrement", 0.03)); // hauteur de tige cachée sous l'ourlet, en mètres

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const suit = await io.read(suitPath);
const shoes = await io.read(shoesPath);

const apply = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
function bounds(doc, keepNode, keepPrim = () => true, keepPoint = () => true) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const el = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh || !keepNode(node)) continue;
    const world = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      if (!keepPrim(p)) continue;
      const pos = p.getAttribute("POSITION");
      for (let i = 0; i < pos.getCount(); i++) {
        const w = apply(world, pos.getElement(i, el));
        if (!keepPoint(w)) continue;
        for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], w[c]); max[c] = Math.max(max[c], w[c]); }
      }
    }
  }
  return { min, max };
}

// 1. Bas du pantalon dans le costume : l'ourlet et les 6 cm au-dessus.
const isTrouser = (p) => p.getMaterial()?.getName() === "pantalon";
const hem = bounds(suit, () => true, isTrouser).min[1];
const legs = bounds(suit, () => true, isTrouser, (w) => w[1] < hem + 0.06 / UNIT_SUIT);

// 2. Souliers dans le modèle source : on ne garde que les nœuds demandés.
for (const node of shoes.getRoot().listNodes()) {
  if (node.getMesh() && !NODES.has(node.getName())) node.setMesh(null);
}
for (const m of shoes.getRoot().listMaterials()) m.setName("souliers");
const src = bounds(shoes, (n) => NODES.has(n.getName()));

// 3. Placement : échelle d'unités, centrés sous les jambes, haut de la tige caché sous l'ourlet.
const k = UNIT_SRC / UNIT_SUIT;
const top = src.max[1] * k;
const offset = [
  (legs.min[0] + legs.max[0]) / 2 - ((src.min[0] + src.max[0]) / 2) * k,
  hem + OVERLAP / UNIT_SUIT - top,
  // talon sous l'arrière de l'ourlet, pointe qui dépasse devant
  legs.min[2] - src.min[2] * k - 0.01 / UNIT_SUIT,
];
console.log("Souliers : échelle", k, "décalage", offset.map(Math.round).join(", "));

mergeDocuments(suit, shoes);
const [scene, extra] = suit.getRoot().listScenes();
const holder = suit.createNode("souliers").setScale([k, k, k]).setTranslation(offset);
for (const child of extra.listChildren()) {
  extra.removeChild(child);
  holder.addChild(child);
}
scene.addChild(holder);
extra.dispose();
await suit.transform(prune({ keepAttributes: true }), unpartition());
await io.write(output, suit);
console.log("Écrit :", output);
