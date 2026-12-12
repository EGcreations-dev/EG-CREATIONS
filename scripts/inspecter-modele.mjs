// Liste les pièces d'un modèle 3D (.glb) : nom, matériau, triangles, étendue des UV et position réelle
// (boîte englobante dans la scène, en unités du modèle). Liste aussi les matériaux et leurs textures.
// Sert à remplir `parts` et `repeat` dans src/components/atelier/models3d.ts.
// Usage : node scripts/inspecter-modele.mjs public/models/costume-droit.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();

const apply = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
const f = (v) => v.map((n) => n.toFixed(2)).join(",");
let total = 0;
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION");
    const uv = prim.getAttribute("TEXCOORD_0");
    const idx = prim.getIndices();
    const tris = ((idx ? idx.getCount() : pos.getCount()) / 3) | 0;
    total += tris;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    const el = [];
    for (let i = 0; i < pos.getCount(); i += 7) {
      const p = apply(world, pos.getElement(i, el));
      for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
    }
    const uvr = uv ? `${f(uv.getMin([]))} → ${f(uv.getMax([]))}` : "aucun";
    console.log(`${node.getName() || "(sans nom)"} | ${prim.getMaterial()?.getName() ?? "-"} | ${tris} tri | UV ${uvr} | monde ${f(min)} → ${f(max)}`);
  }
}
console.log(`\nTotal : ${total} triangles`);
console.log("\nMatériaux :");
for (const m of root.listMaterials()) {
  const tex = [["couleur", m.getBaseColorTexture()], ["normal", m.getNormalTexture()], ["rugosité", m.getMetallicRoughnessTexture()], ["occlusion", m.getOcclusionTexture()]]
    .filter(([, t]) => t)
    .map(([k, t]) => `${k} ${t.getName() || t.getURI() || ""} ${t.getSize()?.join("x") ?? ""}`);
  console.log(`- ${m.getName()} | couleur ${f(m.getBaseColorFactor())} | ${tex.join(" ; ") || "sans texture"}`);
}
