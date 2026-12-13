// Fige un modèle animé (squelette) dans une pose d'essayage : bras baissés le long du corps au lieu
// de la pose en T des avatars. Les maillages deviennent statiques (sans squelette), comme ceux que
// Suit3D sait déformer, et seules les pièces demandées sont gardées (le vêtement, pas l'avatar).
// Usage : node scripts/poser-modele.mjs entree.glb sortie.glb --garder=outfit [--bras=70]
// Puis : node scripts/preparer-costume.mjs sortie.glb ... --unite=1 --sans-gilet
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";

const [input, output, ...flags] = process.argv.slice(2);
const opt = (name, fallback) => flags.find((f) => f.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const GARDER = opt("garder", "").split(",").filter(Boolean);
const ANGLE = (Number(opt("bras", 70)) * Math.PI) / 180;
if (!input || !output || !GARDER.length) {
  console.error("Usage : node scripts/poser-modele.mjs entree.glb sortie.glb --garder=materiauA,materiauB [--bras=70]");
  process.exit(1);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();

// Matrices 4x4 en colonnes, comme glTF.
const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
const apply = (m, [x, y, z], w = 1) => [
  m[0] * x + m[4] * y + m[8] * z + m[12] * w,
  m[1] * x + m[5] * y + m[9] * z + m[13] * w,
  m[2] * x + m[6] * y + m[10] * z + m[14] * w,
];
/** Rotation d'angle `a` autour de l'axe Z passant par le point p. */
const rotZAround = (a, [px, py, pz]) => {
  const c = Math.cos(a), s = Math.sin(a);
  const r = [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const t = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, px, py, pz, 1];
  const ti = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -px, -py, -pz, 1];
  return mul(t, mul(r, ti));
};
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// 1. Rotation de chaque os : celle du bras (épaule comprise vers le bas) pour l'os du bras et tous ses enfants.
const skin = root.listSkins()[0];
if (!skin) throw new Error("Ce modèle n'a pas de squelette.");
const joints = skin.listJoints();
const delta = new Map();
const arms = joints.filter((j) => /^(left|right)arm(_\d+)?$/i.test(j.getName()));
if (arms.length !== 2) throw new Error(`Os des bras introuvables (${arms.map((j) => j.getName()).join(", ")}).`);
for (const arm of arms) {
  const p = arm.getWorldTranslation();
  const d = rotZAround(-Math.sign(p[0]) * ANGLE, p);
  const visit = (n) => {
    delta.set(n, d);
    n.listChildren().forEach(visit);
  };
  visit(arm);
}
console.log("Bras baissés de", Math.round((ANGLE * 180) / Math.PI), "degrés :", arms.map((a) => a.getName()).join(", "));

// 2. Peau calculée sur le processeur : position au repos, puis rotation mêlée selon les poids des os.
const ibm = skin.getInverseBindMatrices();
const jointMats = joints.map((j, i) => mul(j.getWorldMatrix(), ibm ? ibm.getElement(i, []) : IDENTITY));
const kept = [];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const keep = mesh.listPrimitives().some((p) => GARDER.includes(p.getMaterial()?.getName() ?? ""));
  if (!keep) {
    node.dispose();
    continue;
  }
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION"), nor = prim.getAttribute("NORMAL");
    const J = prim.getAttribute("JOINTS_0"), Wt = prim.getAttribute("WEIGHTS_0");
    if (!J || !Wt) continue;
    const P = new Float32Array(pos.getCount() * 3), N = nor ? new Float32Array(nor.getCount() * 3) : null;
    const v = [], n = [], j = [], w = [];
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, v); J.getElement(i, j); Wt.getElement(i, w);
      if (N) nor.getElement(i, n);
      const outP = [0, 0, 0], outN = [0, 0, 0];
      for (let k = 0; k < 4; k++) {
        if (!w[k]) continue;
        const joint = joints[j[k]];
        const m = mul(delta.get(joint) ?? IDENTITY, jointMats[j[k]]);
        const pp = apply(m, v);
        for (let c = 0; c < 3; c++) outP[c] += w[k] * pp[c];
        if (N) {
          const nn = apply(m, n, 0);
          for (let c = 0; c < 3; c++) outN[c] += w[k] * nn[c];
        }
      }
      P.set(outP, i * 3);
      if (N) {
        const l = Math.hypot(...outN) || 1;
        N.set(outN.map((x) => x / l), i * 3);
      }
    }
    pos.setArray(P);
    if (N) nor.setArray(N);
    prim.setAttribute("JOINTS_0", null).setAttribute("WEIGHTS_0", null);
  }
  node.setSkin(null);
  kept.push(node);
}

// 3. Maillages posés directement dans la scène, à l'échelle 1 ; le squelette disparaît.
const scene = root.listScenes()[0];
for (const node of kept) {
  node.getParentNode()?.removeChild(node);
  for (const s of root.listScenes()) s.removeChild(node);
  node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
  scene.addChild(node);
}
for (const n of [...scene.listChildren()]) if (!kept.includes(n)) n.dispose();
skin.dispose();
for (const a of root.listAnimations()) a.dispose();
await doc.transform(prune());
await io.write(output, doc);
console.log("Écrit :", output, "|", kept.map((n) => n.getName()).join(", "));
