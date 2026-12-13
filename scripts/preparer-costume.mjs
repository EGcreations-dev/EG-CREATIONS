// Prépare un costume Style3D pour l'atelier : toutes ses pièces partagent une seule texture (atlas),
// on les découpe en vêtements distincts que Suit3D sait habiller (veste, pantalon, chemise, cravate,
// gilet, boutons), d'après la teinte de chaque panneau dans l'atlas.
//   - clair -> chemise ; rayé -> cravate ; descend aux chevilles -> pantalon ;
//   - bleuté (drap et doublure du gilet) -> gilet ; le reste -> veste.
// Chaque panneau = triangles reliés entre eux dans le maillage.
// Les boutons, très détaillés, sont fortement simplifiés.
// Usage : node scripts/preparer-costume.mjs entree.glb sortie.glb [--boutons=matA,matB] [--garder=matC] [--gilet=matD] [--revers=70,71] [--unite=0.001] [--sans-gilet] [--sans-cravate] [--souliers] [--petits-boutons] [--detail]
// Puis : npm run modele:optimiser -- sortie.glb public/models/costume-droit.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { compactPrimitive, prune, simplifyPrimitive } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { addFabricUV } from "./uv-tissu.mjs";

const [input, output, ...flags] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage : node scripts/preparer-costume.mjs entree.glb sortie.glb [--boutons=a,b] [--garder=c] [--gilet=d] [--unite=0.001]");
  process.exit(1);
}
const list = (name) => (flags.find((f) => f.startsWith(`--${name}=`))?.split("=")[1].split(",") ?? []).filter(Boolean);
const BOUTONS = new Set(list("boutons"));
const GARDER = new Set(list("garder"));
const GILET = !flags.includes("--sans-gilet");
const CRAVATE = !flags.includes("--sans-cravate");
// Modèle d'un seul tenant (avatar) : souliers et boutons sont des panneaux de l'atlas, à reconnaître aussi.
const SOULIERS = flags.includes("--souliers");
const PETITS_BOUTONS = flags.includes("--petits-boutons");
const DU_GILET = new Set(list("gilet")); // petites pièces du gilet (boutons...) : cachées avec lui
const REVERS = new Set(list("revers").map(Number)); // panneaux du parement (revers), numéros donnés par --detail
const UNITE = Number(list("unite")[0] ?? 0.001); // taille d'une unité du modèle en mètres (Style3D : millimètres)

await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(input);
const root = doc.getRoot();

// 1. L'atlas : la plus grande texture de couleur, lue en pleine résolution.
const atlasMat = root
  .listMaterials()
  .filter((m) => m.getBaseColorTexture())
  .sort((a, b) => (b.getBaseColorTexture().getSize()?.[0] ?? 0) - (a.getBaseColorTexture().getSize()?.[0] ?? 0))[0];
if (!atlasMat) throw new Error("Aucune texture de couleur dans ce modèle.");
const { data: px, info } = await sharp(Buffer.from(atlasMat.getBaseColorTexture().getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const sample = (u, v) => {
  const i = (Math.min(H - 1, Math.max(0, Math.floor(v * H))) * W + Math.min(W - 1, Math.max(0, Math.floor(u * W)))) * 3;
  return [px[i], px[i + 1], px[i + 2]];
};

// 2. Panneaux : triangles reliés par leurs sommets. Pour chacun, couleur moyenne dans l'atlas
//    (et dispersion, pour reconnaître la cravate rayée) et boîte englobante dans la scène.
const worldOf = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
const panels = [];
const jobs = [];
let minY = Infinity, maxY = -Infinity;
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMaterial() !== atlasMat) continue;
    const pos = prim.getAttribute("POSITION"), uv = prim.getAttribute("TEXCOORD_0");
    const idx = prim.getIndices().getArray();
    const parent = Int32Array.from({ length: pos.getCount() }, (_, i) => i);
    const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    for (let t = 0; t < idx.length; t += 3) {
      const r = find(idx[t]);
      parent[find(idx[t + 1])] = r;
      parent[find(idx[t + 2])] = r;
    }
    const byRoot = new Map();
    const triPanel = new Int32Array(idx.length / 3);
    const a = [], b = [];
    for (let t = 0; t < triPanel.length; t++) {
      const r = find(idx[t * 3]);
      let p = byRoot.get(r);
      if (!p) {
        p = { id: panels.length, tris: 0, n: 0, r: 0, g: 0, b: 0, l: 0, l2: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], uv0: [Infinity, Infinity], uv1: [-Infinity, -Infinity] };
        panels.push(p);
        byRoot.set(r, p);
      }
      triPanel[t] = p.id;
      p.tris++;
      let u = 0, v = 0;
      for (let k = 0; k < 3; k++) {
        uv.getElement(idx[t * 3 + k], a);
        u += a[0] / 3; v += a[1] / 3;
        for (let c = 0; c < 2; c++) { p.uv0[c] = Math.min(p.uv0[c], a[c]); p.uv1[c] = Math.max(p.uv1[c], a[c]); }
        const w = worldOf(world, pos.getElement(idx[t * 3 + k], b));
        for (let c = 0; c < 3; c++) { p.min[c] = Math.min(p.min[c], w[c]); p.max[c] = Math.max(p.max[c], w[c]); }
        minY = Math.min(minY, w[1]); maxY = Math.max(maxY, w[1]);
      }
      const [R, G, B] = sample(u, v);
      const L = 0.299 * R + 0.587 * G + 0.114 * B;
      if (L < 6) continue; // bord noir de l'atlas
      p.n++; p.r += R; p.g += G; p.b += B; p.l += L; p.l2 += L * L;
    }
    jobs.push({ mesh, prim, idx, triPanel, world });
  }
}

// 3. Classement des panneaux, d'après leur teinte dans l'atlas puis leur hauteur.
//    Dans le costume Style3D, le gilet est coupé dans un drap un peu plus bleuté que la veste
//    (bleu - rouge entre 7 et 16) et doublé d'un satin franchement bleu (au-delà de 16).
//    La veste n'a pas de doublure modélisée : la doublure trouvée est celle du gilet.
const span = maxY - minY;
const ankle = minY + 0.25 * span; // le pantalon descend jusqu'ici, pas la veste
const partOf = (p) => {
  // Souliers : tout en bas, sous l'ourlet. Boutons : petites pièces sombres et compactes (moins de 2 % de la hauteur).
  if (SOULIERS && p.min[1] < minY + 0.017 * span && p.max[1] < minY + 0.085 * span) return "souliers";
  if (!p.n) return "veste";
  const r = p.r / p.n, b = p.b / p.n, l = p.l / p.n;
  const sd = Math.sqrt(Math.max(0, p.l2 / p.n - l * l));
  if (l > 140) return "chemise";
  if (PETITS_BOUTONS && p.tris <= 120 && Math.max(...p.max.map((v, i) => v - p.min[i])) < 0.02 * span) return "boutons";
  if (CRAVATE && sd > 18 && p.max[1] - p.min[1] < 0.35 * span) return "cravate";
  if (p.min[1] < ankle) return "pantalon";
  if (GILET && b - r > 7) return "gilet";
  return "veste";
};
const counts = {};
for (const p of panels) {
  p.part = REVERS.has(p.id) ? "veste revers" : partOf(p);
  counts[p.part] = (counts[p.part] ?? 0) + p.tris;
}
console.log("Triangles par vêtement :", counts);
if (flags.includes("--detail")) {
  const f = (v) => v.map((x) => (UNITE === 1 ? x.toFixed(3) : Math.round(x))).join(",");
  for (const p of [...panels].sort((a, b) => b.tris - a.tris)) {
    if (p.tris < 50) continue;
    const c = (k) => Math.round(p[k] / Math.max(1, p.n));
    console.log(`panneau ${p.id} ${p.part} | ${p.tris} tri | rgb ${c("r")},${c("g")},${c("b")} | min ${f(p.min)} max ${f(p.max)} | uv ${p.uv0.map((x) => x.toFixed(3))} → ${p.uv1.map((x) => x.toFixed(3))}`);
  }
}

// 5. Découpe : un primitive par vêtement, avec un matériau qui porte le nom du vêtement.
const mats = {};
// Teinte de base décalée d'un millième par vêtement : sinon `optimize` (dedup) refusionne ces matériaux
// identiques en un seul et les noms se perdent. Suit3D remplace de toute façon la couleur.
const matFor = (part) =>
  (mats[part] ??= atlasMat
    .clone()
    .setName(part)
    .setBaseColorFactor(atlasMat.getBaseColorFactor().map((c, i) => (i === 2 ? c - 0.001 * (Object.keys(mats).length + 1) : c))));
for (const { mesh, prim, idx, triPanel, world } of jobs) {
  const byPart = {};
  for (let t = 0; t < triPanel.length; t++) {
    const part = panels[triPanel[t]].part;
    (byPart[part] ??= []).push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]);
  }
  for (const [part, ids] of Object.entries(byPart)) {
    const p = prim.clone();
    const acc = doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(ids)).setBuffer(prim.getIndices().getBuffer());
    p.setIndices(acc).setMaterial(matFor(part));
    compactPrimitive(p);
    addFabricUV(doc, p, (v) => worldOf(world, v).map((c) => c * UNITE));
    mesh.addPrimitive(p);
  }
  mesh.removePrimitive(prim);
  prim.dispose();
}

// 6. Petites pièces : boutons de veste reconnus, le reste garde son matériau d'origine.
for (const m of root.listMaterials()) {
  const name = m.getName();
  const suffix = DU_GILET.has(name) ? " gilet" : "";
  if (BOUTONS.has(name)) m.setName("boutons" + suffix);
  else if (GARDER.has(name)) m.setName(`garder ${name.replace(/button/gi, "")}${suffix}`);
}
for (const mesh of root.listMeshes()) {
  for (const p of mesh.listPrimitives()) {
    const name = p.getMaterial()?.getName() ?? "";
    if (!name.startsWith("boutons") && !name.startsWith("garder")) continue;
    if ((p.getIndices()?.getCount() ?? 0) / 3 > 2000) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0.04, error: 0.01 });
  }
}
// Normales lissées recalculées d'après l'orientation des triangles : certaines pièces (rabats de poche)
// avaient des normales tournées vers l'intérieur et sortaient noires et brillantes.
for (const mesh of root.listMeshes()) {
  for (const p of mesh.listPrimitives()) {
    const pos = p.getAttribute("POSITION"), idx = p.getIndices()?.getArray();
    if (!idx) continue;
    const n = new Float32Array(pos.getCount() * 3);
    const A = [], B = [], C = [];
    for (let t = 0; t < idx.length; t += 3) {
      pos.getElement(idx[t], A); pos.getElement(idx[t + 1], B); pos.getElement(idx[t + 2], C);
      const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const f = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      for (const v of [idx[t], idx[t + 1], idx[t + 2]]) for (let c = 0; c < 3; c++) n[v * 3 + c] += f[c];
    }
    for (let v = 0; v < n.length; v += 3) {
      const l = Math.hypot(n[v], n[v + 1], n[v + 2]) || 1;
      n[v] /= l; n[v + 1] /= l; n[v + 2] /= l;
    }
    const old = p.getAttribute("NORMAL");
    const acc = doc.createAccessor().setType("VEC3").setArray(n).setBuffer(pos.getBuffer());
    p.setAttribute("NORMAL", acc);
    if (old && !old.listParents().some((x) => x !== root)) old.dispose();
  }
}
await doc.transform(prune({ keepAttributes: true })); // garde TEXCOORD_1 (tissu en mètres), lu par Suit3D
await io.write(output, doc);
console.log("Écrit :", output);
