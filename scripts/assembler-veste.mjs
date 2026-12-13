// Habille le costume découpé (sortie de preparer-costume.mjs) d'une autre veste : la veste d'origine et
// ses boutons sont retirés, la nouvelle est mise à l'échelle et placée exactement à leur emplacement.
// Sert à la coupe croisée : la chemise, la cravate, le gilet et le pantalon restent ceux du costume.
// Usage : node scripts/assembler-veste.mjs costume-decoupe.glb veste.glb sortie.glb --noms=MatA:veste,MatB:doublure,... [--ampleur=1,1,1.2] [--sans-manches-chemise=0.16]
// Puis : npm run modele:optimiser -- sortie.glb public/models/costume-croise.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { mergeDocuments, prune, unpartition } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { addFabricUV } from "./uv-tissu.mjs";

const [suitPath, jacketPath, output, ...flags] = process.argv.slice(2);
if (!suitPath || !jacketPath || !output) {
  console.error("Usage : node scripts/assembler-veste.mjs costume.glb veste.glb sortie.glb --noms=MatA:veste,MatB:doublure");
  process.exit(1);
}
const names = Object.fromEntries(
  (flags.find((f) => f.startsWith("--noms="))?.slice(7).split(",") ?? []).filter(Boolean).map((pair) => pair.split(":")),
);

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const suit = await io.read(suitPath);
const jacket = await io.read(jacketPath);

const apply = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
/** Boîte englobante dans la scène des primitives retenues par `keep`. */
function bounds(doc, keep) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const el = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      if (!keep(p)) continue;
      const pos = p.getAttribute("POSITION");
      for (let i = 0; i < pos.getCount(); i++) {
        const w = apply(world, pos.getElement(i, el));
        for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], w[c]); max[c] = Math.max(max[c], w[c]); }
      }
    }
  }
  return { min, max, size: max.map((v, i) => v - min[i]) };
}
const matName = (p) => p.getMaterial()?.getName() ?? "";

// 1. Emplacement de la veste d'origine, puis retrait de la veste et de ses boutons (pas ceux du gilet).
const target = bounds(suit, (p) => /^veste\b/.test(matName(p)));
for (const mesh of suit.getRoot().listMeshes()) {
  for (const p of mesh.listPrimitives()) {
    if (/^veste\b/.test(matName(p)) || matName(p) === "boutons") {
      mesh.removePrimitive(p);
      p.dispose();
    }
  }
}

// --sans-manches-chemise=0.16 : retire les manches de chemise (triangles à plus de 0,16 unité de l'axe),
// quand les bras du costume ne tombent pas dans les manches de la nouvelle veste et en ressortent.
const armX = Number(flags.find((f) => f.startsWith("--sans-manches-chemise="))?.split("=")[1]);
if (armX > 0) {
  for (const node of suit.getRoot().listNodes()) {
    const world = node.getWorldMatrix();
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      if (matName(p) !== "chemise") continue;
      const pos = p.getAttribute("POSITION"), idx = p.getIndices().getArray(), el = [];
      const keep = [];
      for (let t = 0; t < idx.length; t += 3) {
        let x = 0;
        for (let k = 0; k < 3; k++) x += apply(world, pos.getElement(idx[t + k], el))[0] / 3;
        if (Math.abs(x) <= armX) keep.push(idx[t], idx[t + 1], idx[t + 2]);
      }
      p.setIndices(suit.createAccessor().setType("SCALAR").setArray(new Uint32Array(keep)).setBuffer(p.getIndices().getBuffer()));
      console.log("Manches de chemise retirées :", (idx.length - keep.length) / 3, "triangles");
    }
  }
}

// 2. Nouvelle veste : matériaux renommés pour Suit3D, puis mesure de son tissu (hors boutons).
for (const m of jacket.getRoot().listMaterials()) {
  if (names[m.getName()]) m.setName(names[m.getName()]);
}
const source = bounds(jacket, (p) => /^(veste|doublure)\b/.test(matName(p)));
// --ampleur=x,y,z : veste un peu plus ample que l'ancienne, autour de son centre (poitrine d'une silhouette femme).
const ampleur = (flags.find((f) => f.startsWith("--ampleur="))?.slice(10).split(",").map(Number)) ?? [1, 1, 1];
const scale = source.size.map((s, i) => (target.size[i] / s) * (ampleur[i] || 1));
const offset = scale.map((s, i) => (target.min[i] + target.max[i]) / 2 - (s * (source.min[i] + source.max[i])) / 2);
console.log("Échelle (x, y, z) :", scale.map((s) => s.toFixed(1)).join(", "));
// Coordonnées de tissu en mètres, mesurées une fois la veste à sa taille finale (unités du costume).
const UNITE = Number(flags.find((f) => f.startsWith("--unite="))?.slice(8) ?? 0.001);
for (const node of jacket.getRoot().listNodes()) {
  const world = node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() ?? []) {
    if (!/^(veste|doublure)\b/.test(matName(p))) continue;
    addFabricUV(jacket, p, (v) => apply(world, v).map((c, i) => c * scale[i] * UNITE));
  }
}

// 3. Fusion : la veste rejoint la scène du costume sous un nœud qui la place.
const map = mergeDocuments(suit, jacket);
const root = suit.getRoot();
const [scene, extra] = root.listScenes();
const holder = suit.createNode("veste-rapportee").setScale(scale).setTranslation(offset);
for (const child of extra.listChildren()) {
  extra.removeChild(child);
  holder.addChild(child);
}
scene.addChild(holder);
extra.dispose();
void map;
await suit.transform(prune({ keepAttributes: true }), unpartition()); // garde TEXCOORD_1
await io.write(output, suit);
console.log("Écrit :", output);
