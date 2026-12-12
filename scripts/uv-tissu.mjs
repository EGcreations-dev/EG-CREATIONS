// Coordonnées de tissu en mètres (TEXCOORD_1), communes à tous les modèles de l'atelier.
// Les UV d'origine (TEXCOORD_0) servent aux textures du modèle (relief, plis) et n'ont pas d'échelle
// commune d'un modèle à l'autre. On les multiplie par la taille réelle d'une unité d'UV, mesurée en
// comparant la surface des triangles dans l'espace et dans l'atlas : une photo de tissu se répète alors
// au même pas partout (Model3D.repeat = photos par mètre, voir src/components/atelier/models3d.ts).

/**
 * @param doc Document glTF-Transform
 * @param prim Primitive à équiper
 * @param toMetres (position locale) => position en mètres dans la scène
 */
export function addFabricUV(doc, prim, toMetres) {
  const pos = prim.getAttribute("POSITION"), uv = prim.getAttribute("TEXCOORD_0");
  const idx = prim.getIndices()?.getArray();
  if (!pos || !uv || !idx) return null;
  let area3 = 0, area2 = 0;
  const a = [], b = [], c = [], ua = [], ub = [], uc = [];
  for (let t = 0; t < idx.length; t += 3) {
    const A = toMetres(pos.getElement(idx[t], a)), B = toMetres(pos.getElement(idx[t + 1], b)), C = toMetres(pos.getElement(idx[t + 2], c));
    const e1 = B.map((v, i) => v - A[i]), e2 = C.map((v, i) => v - A[i]);
    area3 += Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2;
    uv.getElement(idx[t], ua); uv.getElement(idx[t + 1], ub); uv.getElement(idx[t + 2], uc);
    area2 += Math.abs((ub[0] - ua[0]) * (uc[1] - ua[1]) - (uc[0] - ua[0]) * (ub[1] - ua[1])) / 2;
  }
  if (!area2) return null;
  const metresPerUV = Math.sqrt(area3 / area2);
  const out = new Float32Array(uv.getCount() * 2);
  const e = [];
  for (let i = 0; i < uv.getCount(); i++) {
    uv.getElement(i, e);
    out[i * 2] = e[0] * metresPerUV;
    out[i * 2 + 1] = e[1] * metresPerUV;
  }
  prim.setAttribute("TEXCOORD_1", doc.createAccessor().setType("VEC2").setArray(out).setBuffer(uv.getBuffer()));
  return metresPerUV;
}
