"use client";

import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox, useGLTF, useProgress } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { patternKind } from "@/lib/constants";
import type { Lang } from "@/lib/i18n";
import { BUTTONS, LININGS, SHIRTS, SHOES, TIES, hasSatin, type AtelierButton, type AtelierFabric, type AtelierStyle, type Config } from "./options";
import { siblingModels, type Model3D, type Part } from "./models3d";

/** Reconnaissance des pièces au nom du maillage ou du matériau (français ou anglais). L'ordre compte. */
const PART_PATTERNS: [Part, RegExp][] = [
  ["boutons", /bouton|button/],
  ["doublure", /doublure|lining/],
  ["noeud", /noeud|nœud|bow/],
  ["cravate", /cravate|necktie|\btie\b|_tie|tie_/],
  ["souliers", /soulier|chaussure|shoe|boot/],
  ["gilet", /gilet|waistcoat|\bvest\b|_vest|vest_/],
  ["chemise", /chemise|shirt|collar|cuff/],
  ["pantalon", /pantalon|trouser|pant|slack/],
  ["veste", /veste|jacket|blazer|coat|suit|lapel|sleeve/],
  ["corps", /corps|body|skin|head|hand|mannequin|avatar|eye|hair/],
];

function partOf(mesh: THREE.Mesh, manual: Record<string, Part>): Part | null {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const own = [mesh.name, mesh.parent?.name ?? "", mat?.name ?? ""].map((n) => n.toLowerCase());
  const forced = own.find((n) => n && manual[n]);
  if (forced) return manual[forced];
  const names = own.join(" ");
  return PART_PATTERNS.find(([, re]) => re.test(names))?.[0] ?? null;
}

/** Tissu sans photo : couleur et motif dessinés, répétables. */
function drawnFabric(color: string, pattern: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);
  // Grain du drap : fines variations de luminosité.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.05)";
    g.fillRect(Math.random() * 256, Math.random() * 256, 1, 2);
  }
  const kind = patternKind(pattern);
  if (kind === "raye") {
    g.fillStyle = "rgba(255,255,255,.32)";
    for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 1.5, 256);
  } else if (kind === "carreaux") {
    g.fillStyle = "rgba(255,255,255,.22)";
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 1.5, 256);
    g.fillStyle = "rgba(0,0,0,.22)";
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 1.5);
  } else if (kind === "brocart") {
    g.fillStyle = "rgba(201,162,74,.8)";
    for (let x = 16; x < 256; x += 32) for (let y = 16; y < 256; y += 32) g.fillRect(x - 2, y - 2, 4, 4);
  }
  return new THREE.CanvasTexture(c);
}

function stripedShirt(color: string, stripe: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = stripe;
  for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 2, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Photo de tissu rendue raccordable : on recadre au carré puis on retire l'éclairage inégal de la prise
 * de vue (vignettage, reflet) en divisant par une version très floue. Sans cela, la répétition dessine
 * un damier de cases claires et sombres sur le vêtement.
 */
function flattenPhoto(img: HTMLImageElement, canvas: HTMLCanvasElement) {
  const N = 512;
  canvas.width = canvas.height = N;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, N, N);

  const photo = g.getImageData(0, 0, N, N);
  const p = photo.data;
  // Luminosité moyenne de chaque zone (grille G x G), puis interpolée en douceur entre les zones.
  const G = 4;
  const cell = N / G;
  const zone = new Float32Array(G * G);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      zone[Math.floor(y / cell) * G + Math.floor(x / cell)] += p[i] + p[i + 1] + p[i + 2];
    }
  }
  let mean = 0;
  for (let z = 0; z < zone.length; z++) {
    zone[z] /= cell * cell * 3;
    mean += zone[z] / zone.length;
  }
  const at = (zx: number, zy: number) => zone[Math.min(G - 1, Math.max(0, zy)) * G + Math.min(G - 1, Math.max(0, zx))];
  for (let y = 0; y < N; y++) {
    const fy = y / cell - 0.5;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    for (let x = 0; x < N; x++) {
      const fx = x / cell - 0.5;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const low =
        (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
      const k = mean / Math.max(4, low);
      const i = (y * N + x) * 4;
      p[i] = Math.min(255, p[i] * k);
      p[i + 1] = Math.min(255, p[i + 1] * k);
      p[i + 2] = Math.min(255, p[i + 2] * k);
    }
  }
  g.putImageData(photo, 0, 0);
}

/** Sans tissu de chemise choisi : une toile unie, dessinée sans photo à charger. */
const NO_SHIRT_FABRIC: AtelierFabric = {
  id: "",
  name: "",
  color: "#ffffff",
  pattern: "uni",
  image: null,
  colorName: null,
  book: null,
  family: "",
  gamme: "",
  priceCents: null,
  formal: 0,
  light: 0,
  bold: 0,
};

/** Texture du tissu, photo ou dessin, préparée une fois par tissu. */
function useFabricTexture(fabric: AtelierFabric, repeat: number, channel: number, maxAniso: number) {
  const tex = useMemo(() => {
    let t: THREE.Texture;
    if (fabric.image) {
      // En attendant la photo, la couleur du tissu.
      // Même taille que la photo traitée : la texture n'a pas à changer de dimensions en cours de route.
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const g = canvas.getContext("2d")!;
      g.fillStyle = fabric.color;
      g.fillRect(0, 0, 512, 512);
      t = new THREE.CanvasTexture(canvas);
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        flattenPhoto(img, canvas);
        t.needsUpdate = true;
      };
      img.src = fabric.image;
    } else {
      t = drawnFabric(fabric.color, fabric.pattern);
    }
    t.colorSpace = THREE.SRGBColorSpace;
    // En miroir, les bords de la photo se raccordent sans couture visible.
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.anisotropy = maxAniso;
    t.channel = channel;
    return t;
  }, [fabric.image, fabric.color, fabric.pattern, channel, maxAniso]);
  tex.repeat.set(repeat, repeat);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** Drap de laine : mat, avec le léger lustre rasant (sheen) des belles étoffes. */
function wool(map: THREE.Texture, color: string, from?: THREE.Material) {
  const src = from as THREE.MeshStandardMaterial | undefined;
  return new THREE.MeshPhysicalMaterial({
    map,
    normalMap: src?.normalMap ?? null,
    normalScale: src?.normalScale ?? new THREE.Vector2(1, 1),
    aoMap: src?.aoMap ?? null,
    roughness: 0.88,
    // Lustre léger : plus fort, il délavait en gris clair les pans vus de biais (jambes, devant de veste).
    sheen: 0.25,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.35),
    side: THREE.DoubleSide,
  });
}

function plain(color: string, roughness: number, from?: THREE.Material, extra?: Partial<THREE.MeshPhysicalMaterialParameters>) {
  const src = from as THREE.MeshStandardMaterial | undefined;
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    normalMap: src?.normalMap ?? null,
    aoMap: src?.aoMap ?? null,
    side: THREE.DoubleSide,
    ...extra,
  });
}

/** Forme du pantalon : variation de largeur à l'ourlet, appliquée progressivement sous le genou. */
const TROUSER_FLARE: Record<Config["trouser"], number> = { droit: 0, fusele: -0.2, large: 0.24 };

/** Revers de pantalon (mètres) : hauteur de la bande et décollement. */
const CUFF = { height: 0.042, out: 0.008 };

/**
 * Prépare la déformation des jambes : pour chaque pantalon, positions d'origine dans le repère du
 * costume, centre de la jambe (gauche ou droite) et poids (0 au genou, 1 à l'ourlet).
 */
function legShaper(root: THREE.Object3D, trousers: THREE.Mesh[]) {
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const items = trousers.map((mesh) => {
    // Copie de la géométrie (celle du modèle en cache reste intacte), positions en flottants : le fichier
    // compressé les stocke en entiers (quantification), où l'on ne peut pas écrire de positions déformées.
    // La copie n'est posée sur le maillage qu'au moment de déformer : en développement, React calcule
    // ce useMemo deux fois et n'en garde qu'un ; poser la copie ici ferait déformer une géométrie invisible.
    const geometry = mesh.geometry.clone();
    const quantized = geometry.getAttribute("position");
    const floats = new Float32Array(quantized.count * 3);
    for (let i = 0; i < quantized.count; i++) v.fromBufferAttribute(quantized, i).toArray(floats, i * 3);
    const pos = new THREE.BufferAttribute(floats, 3);
    geometry.setAttribute("position", pos);
    const local = new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld);
    const pts = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) v.fromBufferAttribute(pos, i).applyMatrix4(local).toArray(pts, i * 3);
    return { mesh, geometry, pos, local, back: local.clone().invert(), pts, original: Float32Array.from(pos.array as Float32Array) };
  });
  let hem = Infinity, top = -Infinity;
  for (const it of items) for (let i = 1; i < it.pts.length; i += 3) { hem = Math.min(hem, it.pts[i]); top = Math.max(top, it.pts[i]); }
  const knee = hem + 0.4 * (top - hem);
  // Centre de chaque jambe, mesuré à l'ourlet.
  const side = [new THREE.Box3(), new THREE.Box3()];
  for (const it of items) {
    for (let i = 0; i < it.pts.length; i += 3) {
      if (it.pts[i + 1] > hem + 0.04 * (top - hem)) continue;
      side[it.pts[i] < 0 ? 0 : 1].expandByPoint(v.fromArray(it.pts, i));
    }
  }
  const centers = side.map((b) => (b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3())));
  // Revers de pantalon : bande de 4 cm à l'ourlet, décollée de 8 mm, avec une arête franche en haut.
  const metre = 1 / ((root.userData.k as number) || 1);
  const cuffTop = hem + CUFF.height * metre;
  const cuffEdge = 0.004 * metre;
  // Pinces : deux plis marqués sous la ceinture, sur le devant, un peu en dedans du milieu de chaque jambe.
  let zFront = 0;
  let nFront = 0;
  for (const it of items) for (let i = 0; i < it.pts.length; i += 3) if (it.pts[i + 1] > top - 0.12 * metre) (zFront += it.pts[i + 2]), nFront++;
  zFront /= nFront || 1;
  const pleatTop = top - 0.035 * metre;
  const pleatBottom = top - 0.13 * metre;
  return function shape(flare: number, cuffs: boolean, pleats: boolean) {
    for (const it of items) {
      if (it.mesh.geometry !== it.geometry) it.mesh.geometry = it.geometry;
      const arr = it.pos.array as Float32Array;
      if (!flare && !cuffs && !pleats) arr.set(it.original);
      else {
        for (let i = 0; i < it.pos.count; i++) {
          v.fromArray(it.pts, i * 3);
          const t = Math.min(1, Math.max(0, (knee - v.y) / (knee - hem)));
          const c = centers[v.x < 0 ? 0 : 1];
          let f = 1 + flare * t * t;
          if (cuffs && v.y < cuffTop) {
            const r = Math.hypot(v.x - c.x, v.z - c.z) * f || 1;
            const s = Math.min(1, (cuffTop - v.y) / cuffEdge);
            f *= 1 + (CUFF.out * metre * s) / r;
          }
          let z = c.z + (v.z - c.z) * f;
          if (pleats && v.y > pleatBottom && v.y < pleatTop && v.z > zFront) {
            const fade = Math.min(1, (v.y - pleatBottom) / (pleatTop - pleatBottom)) * Math.min(1, (pleatTop - v.y) / (0.01 * metre));
            for (const x of [c.x * 0.8, c.x * 0.62]) z -= 0.004 * metre * fade * Math.exp(-(((v.x - x) / (0.005 * metre)) ** 2));
          }
          v.set(c.x + (v.x - c.x) * f, v.y, z).applyMatrix4(it.back);
          v.toArray(arr, i * 3);
        }
      }
      it.pos.needsUpdate = true;
      it.geometry.computeVertexNormals();
      it.geometry.computeBoundingSphere();
    }
  };
}

/** Largeur par défaut (cm) d'un revers de forme de base, sans style de la collection. */
const LAPEL_DEFAULT_CM: Record<string, number> = { crante: 8.9, pointe: 9.5, chale: 7 };

/** Forme demandée aux revers du modèle : facteur de largeur, pointe (0 à 1), col châle (sans cran, arrondi). */
type LapelShape = { width: number; peak: number; chale?: boolean };

/**
 * Prépare la déformation des revers : chaque revers (pièce d'un seul tenant, à gauche ou à droite ; le col
 * qui passe derrière la nuque est laissé tel quel) est découpé en tranches horizontales. Dans chaque tranche,
 * la ligne de cassure (côté chemise) reste en place et le bord libre s'écarte vers l'épaule.
 * Renvoie aussi la largeur du revers du modèle, en cm, pour convertir la largeur choisie en facteur.
 */
function lapelShaper(root: THREE.Object3D, lapels: THREE.Mesh[], buttons: THREE.Mesh[]) {
  root.updateMatrixWorld(true);
  const metre = 1 / ((root.userData.k as number) || 1);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const SLICE = 0.012 * metre;

  const items = lapels.map((mesh) => {
    // Même précaution que pour les jambes : copie en flottants, posée sur le maillage au moment de déformer.
    const geometry = mesh.geometry.clone();
    const quantized = geometry.getAttribute("position");
    const n = quantized.count;
    const floats = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) v.fromBufferAttribute(quantized, i).toArray(floats, i * 3);
    const pos = new THREE.BufferAttribute(floats, 3);
    geometry.setAttribute("position", pos);
    const local = new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld);
    const pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) v.fromBufferAttribute(pos, i).applyMatrix4(local).toArray(pts, i * 3);

    // Pièces d'un seul tenant : sommets reliés par un triangle, ou confondus (coutures d'UV).
    const parent = Int32Array.from({ length: n }, (_, i) => i);
    const find = (a: number) => {
      while (parent[a] !== a) a = parent[a] = parent[parent[a]];
      return a;
    };
    const unite = (a: number, b: number) => {
      a = find(a);
      b = find(b);
      if (a !== b) parent[a] = b;
    };
    const same = new Map<string, number>();
    const grid = 0.0005 * metre;
    for (let i = 0; i < n; i++) {
      const key = `${Math.round(pts[i * 3] / grid)},${Math.round(pts[i * 3 + 1] / grid)},${Math.round(pts[i * 3 + 2] / grid)}`;
      const other = same.get(key);
      if (other === undefined) same.set(key, i);
      else unite(i, other);
    }
    const index = geometry.getIndex();
    if (index) {
      for (let t = 0; t < index.count; t += 3) {
        unite(index.getX(t), index.getX(t + 1));
        unite(index.getX(t + 1), index.getX(t + 2));
      }
    }
    const groups = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      const list = groups.get(r);
      if (list) list.push(i);
      else groups.set(r, [i]);
    }
    // Côté de chaque pièce ; petites pièces et col centré (derrière la nuque) laissés tels quels.
    const comps = [...groups.values()].flatMap((verts) => {
      let cx = 0;
      for (const i of verts) cx += pts[i * 3] / verts.length;
      return verts.length < 30 || Math.abs(cx) < 0.03 * metre ? [] : [{ verts, side: Math.sign(cx) as 1 | -1 }];
    });
    return { mesh, geometry, pos, back: local.clone().invert(), pts, comps, original: Float32Array.from(floats) };
  });

  // Point de cassure : juste au-dessus du bouton qui ferme la veste (le plus haut sur une veste droite, la
  // rangée du milieu sur une croisée). Les boutons de manche, loin du milieu, ne comptent pas.
  const rows: number[] = [];
  for (const b of buttons) {
    const local = new THREE.Matrix4().multiplyMatrices(toRoot, b.matrixWorld);
    const p = b.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(local);
      if (Math.abs(v.x) < 0.15 * metre) rows.push(v.y);
    }
  }
  rows.sort((x, y) => y - x);
  const tops: number[] = [];
  for (const y of rows) if (!tops.length || tops[tops.length - 1] - y > 0.02 * metre) tops.push(y);
  const fastening = tops.length >= 3 ? tops[1] : tops[0];
  const buttonBreak = fastening === undefined ? null : fastening + 0.015 * metre;

  // Tranches par côté, sur toutes les épaisseurs du revers (dessus et parementure) : elles bougent ensemble.
  const sides = new Map<number, { ymin: number; ymax: number; inner: Float32Array; outer: Float32Array; zIn: Float32Array; zOut: Float32Array; yTip: number; yBreak: number; roll: { a: number; y: number; da: number; dy: number } }>();
  let widest = 0;
  for (const side of [-1, 1]) {
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const it of items) for (const c of it.comps) if (c.side === side) for (const i of c.verts) {
      ymin = Math.min(ymin, it.pts[i * 3 + 1]);
      ymax = Math.max(ymax, it.pts[i * 3 + 1]);
    }
    if (ymin === Infinity) continue;
    const count = Math.ceil((ymax - ymin) / SLICE) + 1;
    const inner = new Float32Array(count).fill(Infinity);
    const outer = new Float32Array(count).fill(-Infinity);
    const zIn = new Float32Array(count);
    const zOut = new Float32Array(count);
    for (const it of items) for (const c of it.comps) if (c.side === side) for (const i of c.verts) {
      const s = Math.floor((it.pts[i * 3 + 1] - ymin) / SLICE);
      const a = side * it.pts[i * 3];
      if (a < inner[s]) (inner[s] = a), (zIn[s] = it.pts[i * 3 + 2]);
      if (a > outer[s]) (outer[s] = a), (zOut[s] = it.pts[i * 3 + 2]);
    }
    // Tranches vides : celles du dessous.
    for (let s = 1; s < count; s++) {
      if (inner[s] === Infinity) (inner[s] = inner[s - 1]), (outer[s] = outer[s - 1]), (zIn[s] = zIn[s - 1]), (zOut[s] = zOut[s - 1]);
    }
    // Pointe du cran : la tranche la plus large de la moitié haute.
    let tip = Math.floor(count / 2);
    for (let s = tip; s < count; s++) {
      if (outer[s] - inner[s] > outer[tip] - inner[tip]) tip = s;
    }
    widest = Math.max(widest, outer[tip] - inner[tip]);
    // Point de cassure : la tranche la plus étroite entre le quart bas et le cran (le bas de veste, arrondi,
    // est large aussi). En dessous, le bord de veste ne bouge pas.
    let brk = Math.floor(tip / 4);
    for (let s = brk; s < tip; s++) if (outer[s] - inner[s] < outer[brk] - inner[brk]) brk = s;
    if (buttonBreak !== null) brk = Math.min(tip - 1, Math.max(0, Math.floor((buttonBreak - ymin) / SLICE)));
    // Ligne de cassure : droite du point de cassure au bord intérieur, à hauteur du cran.
    const yBreak = ymin + (brk + 0.5) * SLICE;
    const yTip = ymin + (tip + 0.5) * SLICE;
    const len = Math.hypot(inner[tip] - inner[brk], yTip - yBreak) || 1;
    const roll = { a: inner[brk], y: yBreak, da: (inner[tip] - inner[brk]) / len, dy: (yTip - yBreak) / len };
    sides.set(side, { ymin, ymax, inner, outer, zIn, zOut, yTip, yBreak, roll });
  }

  // Largeur mesurée à l'horizontale ; le revers monte en biais, sa largeur vraie est un peu moindre.
  const baseCm = (widest / metre) * 100 * 0.92;
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  // Col châle : contour exact de chaque revers (pas de 2 mm, intersection des triangles avec l'horizontale),
  // puis bord cible arrondi qui passe au-dessus du cran. Le revers n'est qu'élargi jusqu'à ce bord : pas de
  // drap dessous, l'affiner laisserait un vide. Le cran se referme, la pointe s'arrondit.
  const FINE = 0.002 * metre;
  const shawl = new Map<number, { ymin: number; inn: Float32Array; out: Float32Array; target: Float32Array }>();
  for (const [side, p] of sides) {
    const count = Math.ceil((p.ymax - p.ymin) / FINE) + 1;
    const out = new Float32Array(count).fill(-Infinity);
    const inn = new Float32Array(count).fill(Infinity);
    for (const it of items) {
      const index = it.geometry.getIndex();
      if (!index) continue;
      const mine = new Uint8Array(it.pts.length / 3);
      for (const c of it.comps) if (c.side === side) for (const i of c.verts) mine[i] = 1;
      for (let t = 0; t < index.count; t += 3) {
        const tri = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
        if (!mine[tri[0]] || !mine[tri[1]] || !mine[tri[2]]) continue;
        const xs = tri.map((k) => side * it.pts[k * 3]);
        const ys = tri.map((k) => it.pts[k * 3 + 1]);
        const s0 = Math.max(0, Math.ceil((Math.min(...ys) - p.ymin) / FINE));
        const s1 = Math.min(count - 1, Math.floor((Math.max(...ys) - p.ymin) / FINE));
        for (let s = s0; s <= s1; s++) {
          const y = p.ymin + s * FINE;
          for (let e = 0; e < 3; e++) {
            const [ya, yb, xa, xb] = [ys[e], ys[(e + 1) % 3], xs[e], xs[(e + 1) % 3]];
            if ((y < ya && y < yb) || (y > ya && y > yb) || ya === yb) continue;
            const x = xa + ((xb - xa) * (y - ya)) / (yb - ya);
            if (x > out[s]) out[s] = x;
            if (x < inn[s]) inn[s] = x;
          }
        }
      }
    }
    for (let s = 1; s < count; s++) if (out[s] === -Infinity) (out[s] = out[s - 1]), (inn[s] = inn[s - 1]);
    for (let s = count - 2; s >= 0; s--) if (out[s] === -Infinity) (out[s] = out[s + 1]), (inn[s] = inn[s + 1]);
    // Enveloppe convexe du bord, de la cassure au haut du revers : comble le cran par une droite.
    const sb = Math.max(0, Math.min(count - 1, Math.round((p.yBreak - p.ymin) / FINE)));
    const hull: number[] = [];
    const cross = (o: number, a: number, b: number) => (a - o) * (out[b] - out[o]) - (out[a] - out[o]) * (b - o);
    for (let s = sb; s < count; s++) {
      while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], s) >= 0) hull.pop();
      hull.push(s);
    }
    const env = Float32Array.from(out);
    for (let h = 0; h + 1 < hull.length; h++) {
      const [a, b] = [hull[h], hull[h + 1]];
      for (let s = a; s <= b; s++) env[s] = out[a] + ((out[b] - out[a]) * (s - a)) / (b - a);
    }
    // Arrondi : enveloppe dilatée par une parabole de 6 cm de rayon (toujours au-dessus du bord d'origine).
    const R = 0.06 * metre;
    const reach = Math.ceil(R / FINE);
    const target = Float32Array.from(out);
    for (let s = sb; s < count; s++) {
      let best = env[s];
      for (let q = Math.max(sb, s - reach); q <= Math.min(count - 1, s + reach); q++) {
        const dy = (s - q) * FINE;
        best = Math.max(best, env[q] - (dy * dy) / (2 * R));
      }
      // Tout en haut, le revers rejoint le col (dans le drap de la veste) : il retrouve son bord d'origine.
      const y = p.ymin + s * FINE;
      target[s] = out[s] + (Math.max(best, out[s]) - out[s]) * (1 - smooth(p.ymax - 0.015 * metre, p.ymax, y));
    }
    shawl.set(side, { ymin: p.ymin, inn, out, target });
  }

  function shape({ width, peak, chale }: LapelShape) {
    for (const it of items) {
      if (it.mesh.geometry !== it.geometry) it.mesh.geometry = it.geometry;
      const arr = it.pos.array as Float32Array;
      arr.set(it.original);
      if (width !== 1 || peak || chale) {
        for (const c of it.comps) {
          const p = sides.get(c.side);
          const sh = shawl.get(c.side);
          if (!p || !sh) continue;
          const last = p.inner.length - 1;
          for (const i of c.verts) {
            v.fromArray(it.pts, i * 3);
            const sf = Math.min(last, Math.max(0, (v.y - p.ymin) / SLICE - 0.5));
            const s0 = Math.floor(sf);
            const s1 = Math.min(last, s0 + 1);
            const f = sf - s0;
            const inner = p.inner[s0] + (p.inner[s1] - p.inner[s0]) * f;
            const outer = p.outer[s0] + (p.outer[s1] - p.outer[s0]) * f;
            const span = Math.max(outer - inner, 1e-6);
            const a = c.side * v.x;
            const t = Math.min(1, Math.max(0, (a - inner) / span));
            // Largeur : étirement perpendiculaire à la ligne de cassure, côté épaule. Transformation continue :
            // aucune facette ne se retourne. Rien ne bouge sous la cassure ; l'effet s'installe sur 6 cm.
            const w = smooth(p.yBreak, p.yBreak + 0.06 * metre, v.y);
            const { roll } = p;
            const dist = (a - roll.a) * roll.dy - (v.y - roll.y) * roll.da;
            const push = dist > 0 ? dist * (width - 1) * w : 0;
            let na = a + push / Math.max(roll.dy, 0.5);
            let y = v.y;
            if (chale) {
              // Chaque point garde sa place relative entre le bord intérieur et le bord extérieur ; le bord
              // extérieur passe sur la courbe arrondie, élargie selon la largeur choisie.
              const ff = Math.min(sh.out.length - 1, Math.max(0, (v.y - sh.ymin) / FINE));
              const f0 = Math.floor(ff);
              const f1 = Math.min(sh.out.length - 1, f0 + 1);
              const lerp = (arr: Float32Array) => arr[f0] + (arr[f1] - arr[f0]) * (ff - f0);
              const [edgeIn, edgeOut, goal] = [lerp(sh.inn), lerp(sh.out), lerp(sh.target)];
              const wanted = edgeIn + (goal - edgeIn) * width;
              const rel = Math.min(1, Math.max(0, (a - edgeIn) / Math.max(edgeOut - edgeIn, 1e-6)));
              // Écart au carré : le bord intérieur (ligne de cassure) ne bouge pas, sinon la chemise apparaît.
              na = a + rel * rel * Math.max(0, wanted - edgeOut) * w;
            }
            // Pointe : le coin du cran remonte un peu et s'écarte vers l'épaule.
            if (peak) {
              const near = Math.exp(-(((v.y - p.yTip) / (0.035 * metre)) ** 2));
              const lift = peak * 0.018 * metre * t ** 4 * near;
              y += lift;
              na += lift * 0.15;
            }
            // Profondeur inchangée : reculer le bord le ferait passer sous la parementure.
            const z = v.z;
            v.set(c.side * na, y, z).applyMatrix4(it.back);
            v.toArray(arr, i * 3);
          }
        }
      }
      // Normales du modèle conservées : recalculées, certaines pièces se retournent.
      it.pos.needsUpdate = true;
      it.geometry.computeBoundingSphere();
    }
  }
  return { shape, baseCm };
}

/** Pochette (mètres, par rapport au bas de la veste) : dépasse de la poche poitrine, côté cœur. */
const POCHETTE = { x: 0.098, up: 0.547 };

/** Contour d'une pochette pliée en deux pointes, vue de face (mètres). */
function pochetteShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.026, 0);
  s.lineTo(-0.019, 0.022);
  s.lineTo(-0.006, 0.013);
  s.lineTo(0.007, 0.03);
  s.lineTo(0.026, 0.009);
  s.lineTo(0.026, 0);
  s.closePath();
  return s;
}

function Pochette({ root, targets, color, deps }: { root: THREE.Object3D; targets: THREE.Mesh[]; color: string; deps: unknown[] }) {
  const spot = useMemo(() => {
    if (!targets.length) return null;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const t of targets) box.expandByObject(t);
    const ray = new THREE.Raycaster(new THREE.Vector3(POCHETTE.x, box.min.y + POCHETTE.up, box.max.z + 1), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObjects(targets, false)[0];
    if (!hit?.face) return null;
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    if (normal.z < 0) normal.negate();
    // Posée à plat sur le drap, légèrement inclinée vers l'épaule.
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.12));
    return { position: hit.point.clone().addScaledVector(normal, 0.003), quaternion: q };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, targets, ...deps]);
  const geometry = useMemo(
    () => new THREE.ExtrudeGeometry(pochetteShape(), { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.001, bevelSegments: 2 }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  if (!spot) return null;
  return (
    <mesh geometry={geometry} position={spot.position} quaternion={spot.quaternion} castShadow>
      <meshPhysicalMaterial color={color} roughness={0.45} sheen={1} sheenColor={new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4)} />
    </mesh>
  );
}

/** Boutons du gilet, posés sur le drap selon le modèle choisi : une rangée (droit) ou deux (croisé). */
function VestButtons({ root, targets, shape, color, deps }: { root: THREE.Object3D; targets: THREE.Mesh[]; shape: string; color: string; deps: unknown[] }) {
  const spots = useMemo(() => {
    if (!targets.length) return [];
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const t of targets) box.expandByObject(t);
    const ray = new THREE.Raycaster();
    const front = new THREE.Vector3(0, 0, -1);
    // Devant seulement : à travers l'encolure, le rayon atteindrait le dos du gilet.
    const zMid = (box.min.z + box.max.z) / 2;
    const hitAt = (x: number, y: number) => {
      ray.set(new THREE.Vector3(x, y, box.max.z + 1), front);
      return ray.intersectObjects(targets, false).find((h) => h.point.z > zMid);
    };
    const [close, , n, variant] = shape.split("-");
    const croise = close === "croise";
    const total = Number(n) || 5;
    const rows = croise ? Math.ceil(total / 2) : total;
    // Fond de l'encolure, cherché au milieu du devant ; le premier bouton se pose 2,5 cm plus bas.
    let top = box.max.y;
    while (top > box.min.y && !hitAt(0, top)) top -= 0.005;
    const first = top - 0.025;
    const last = box.min.y + 0.075;
    // Fermeture décalée : les deux rangées glissent vers un côté.
    const columns = variant === "asym" ? [0.035, 0.09] : croise ? [-0.03, 0.03] : [0];
    const out: { position: THREE.Vector3; normal: THREE.Vector3 }[] = [];
    for (let r = 0; r < rows; r++) {
      const y = rows === 1 ? first : first + ((last - first) * r) / (rows - 1);
      for (const x of columns) {
        const hit = hitAt(x, y);
        if (!hit?.face) continue;
        const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if (normal.z < 0) normal.negate();
        out.push({ position: hit.point.clone().addScaledVector(normal, 0.002), normal });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, targets, shape, ...deps]);
  const geometry = useMemo(() => new THREE.CylinderGeometry(0.0072, 0.0072, 0.0028, 24).rotateX(Math.PI / 2), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const up = new THREE.Vector3(0, 0, 1);
  return (
    <>
      {spots.map((s, i) => (
        <mesh key={i} geometry={geometry} position={s.position} quaternion={new THREE.Quaternion().setFromUnitVectors(up, s.normal)} castShadow>
          <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} clearcoatRoughness={0.2} />
        </mesh>
      ))}
    </>
  );
}

/**
 * Boutons de chemise, posés sur le drap : patte de boutonnage au milieu du devant, tous les 8,5 cm sous le col
 * (ceux que couvrent la cravate ou la veste restent cachés derrière). Col boutonné : un petit bouton à chaque
 * pointe du col, de part et d'autre du nœud.
 */
function ShirtButtons({ root, targets, covers, knot, buttonDown, color, deps }: { root: THREE.Object3D; targets: THREE.Mesh[]; covers: THREE.Mesh[]; knot: THREE.Vector3 | null; buttonDown: boolean; color: string; deps: unknown[] }) {
  const spots = useMemo(() => {
    if (!targets.length) return [];
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const t of targets) box.expandByObject(t);
    const ray = new THREE.Raycaster();
    const front = new THREE.Vector3(0, 0, -1);
    const zMid = (box.min.z + box.max.z) / 2;
    const hitAt = (x: number, y: number) => {
      ray.set(new THREE.Vector3(x, y, box.max.z + 1), front);
      return ray.intersectObjects(targets, false).find((h) => h.point.z > zMid);
    };
    const place = (hit: THREE.Intersection | undefined, size: number) => {
      if (!hit?.face) return null;
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (normal.z < 0) normal.negate();
      return { position: hit.point.clone().addScaledVector(normal, 0.0015), normal, size };
    };
    const out: { position: THREE.Vector3; normal: THREE.Vector3; size: number }[] = [];
    // Haut du devant : sous le nœud quand il y en a un, sinon le premier point de drap sous l'encolure.
    let top = knot ? knot.y - 0.03 : box.max.y;
    if (!knot) while (top > box.min.y && !hitAt(0, top)) top -= 0.005;
    // La cravate frôle la chemise : un bouton derrière elle la traverserait, il n'est pas posé.
    const covered = (y: number) => {
      if (!covers.length) return false;
      ray.set(new THREE.Vector3(0, y, box.max.z + 1), front);
      return ray.intersectObjects(covers, false).length > 0;
    };
    for (let y = top; y > box.min.y + 0.06; y -= 0.085) {
      if (covered(y)) continue;
      const spot = place(hitAt(0, y), 1);
      if (spot) out.push(spot);
    }
    if (buttonDown && knot) {
      for (const side of [-1, 1]) {
        const spot = place(hitAt(knot.x + side * 0.042, knot.y - 0.052), 0.7);
        if (spot) out.push(spot);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, targets, covers, knot, buttonDown, ...deps]);
  const geometry = useMemo(() => new THREE.CylinderGeometry(0.0052, 0.0052, 0.0018, 20).rotateX(Math.PI / 2), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const up = new THREE.Vector3(0, 0, 1);
  return (
    <>
      {spots.map((s, i) => (
        <mesh key={i} geometry={geometry} position={s.position} scale={s.size} quaternion={new THREE.Quaternion().setFromUnitVectors(up, s.normal)}>
          <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.25} sheen={0.4} />
        </mesh>
      ))}
    </>
  );
}

/**
 * Col de chemise. Le modèle porte un col classique à pointes ; les autres s'obtiennent en déformant sa partie
 * rabattue, le pied de col ne bouge pas. Col italien : les pointes s'écartent vers les épaules. Col cassé : elles
 * se replient en deux petites ailes au ras du pied de col.
 *
 * Le col est la pièce de chemise courte et haute. Ses UV séparent pied et partie rabattue : la pliure est la
 * ligne des sommets les plus hauts, la partie rabattue est du côté de la pointe (le sommet le plus bas). Les
 * pointes tournent dans le plan du col déroulé autour du cou (angle autour de l'axe du cou × rayon), elles
 * restent ainsi plaquées sur le pied de col et la chemise. Calculé en mètres de la scène, posé dans le
 * repère de la pièce.
 */
function collarShaper(shirt: THREE.Mesh[]) {
  const boxes = shirt.map((m) => new THREE.Box3().setFromObject(m));
  const top = Math.max(...boxes.map((b) => b.max.y));
  const meshes = shirt.filter((m, i) => boxes[i].max.y > top - 0.01 && boxes[i].max.y - boxes[i].min.y < 0.16 && m.geometry.getAttribute("uv"));
  const items = meshes.map((mesh) => {
    const geometry = mesh.geometry.clone();
    const q = geometry.getAttribute("position");
    const floats = new Float32Array(q.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) v.fromBufferAttribute(q, i).toArray(floats, i * 3);
    const pos = new THREE.BufferAttribute(floats, 3);
    geometry.setAttribute("position", pos);
    return { mesh, geometry, pos, original: Float32Array.from(floats), uv: geometry.getAttribute("uv") };
  });
  const smooth = (t: number) => {
    const c = Math.min(1, Math.max(0, t));
    return c * c * (3 - 2 * c);
  };
  function shape(kind: Config["collar"]) {
    for (const it of items) {
      if (it.mesh.geometry !== it.geometry) it.mesh.geometry = it.geometry;
      (it.pos.array as Float32Array).set(it.original);
    }
    if (kind === "italien" || kind === "casse") {
      const v = new THREE.Vector3();
      for (const it of items) {
        it.mesh.updateWorldMatrix(true, false);
        const world = it.mesh.matrixWorld;
        const back = world.clone().invert();
        const n = it.pos.count;
        const p = new Float32Array(n * 3);
        const box = new THREE.Box3();
        for (let i = 0; i < n; i++) {
          v.fromArray(it.original, i * 3).applyMatrix4(world).toArray(p, i * 3);
          box.expandByPoint(v);
        }
        // Pliure (sommet le plus haut) et pointe (le plus bas), repérées dans les UV.
        let hi = 0;
        let lo = 0;
        for (let i = 1; i < n; i++) {
          if (p[i * 3 + 1] > p[hi * 3 + 1]) hi = i;
          if (p[i * 3 + 1] < p[lo * 3 + 1]) lo = i;
        }
        const fold = it.uv.getY(hi);
        const span = it.uv.getY(lo) - fold;
        if (Math.abs(span) < 1e-4) continue;
        // Axe du cou : milieu du col, vu de dessus.
        const xc = (box.min.x + box.max.x) / 2;
        const zc = (box.min.z + box.max.z) / 2;
        const depth = box.max.z - zc;
        const fall = (i: number) => smooth((it.uv.getY(i) - fold) / span / 0.25);
        // Pivot de chaque côté : sur la pliure, le point de devant le plus proche du milieu (haut du bord des pointes).
        const pivot: Record<number, { phi: number; y: number } | undefined> = {};
        for (let i = 0; i < n; i++) {
          const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
          if (z < zc + depth * 0.5 || Math.abs((it.uv.getY(i) - fold) / span) > 0.15) continue;
          const side = x < xc ? -1 : 1;
          const phi = Math.atan2(x - xc, z - zc);
          const cur = pivot[side];
          if (!cur || Math.abs(phi) < Math.abs(cur.phi)) pivot[side] = { phi, y };
        }
        // Hauteur de la pliure tout autour du cou (par tranche d'angle) : le col cassé y remonte sa partie rabattue.
        const BINS = 48;
        const sum = new Float32Array(BINS);
        const sumR = new Float32Array(BINS);
        const cnt = new Uint16Array(BINS);
        const bin = (phi: number) => Math.min(BINS - 1, Math.floor(((phi + Math.PI) / (2 * Math.PI)) * BINS));
        for (let i = 0; i < n; i++) {
          if (Math.abs((it.uv.getY(i) - fold) / span) > 0.08) continue;
          const b = bin(Math.atan2(p[i * 3] - xc, p[i * 3 + 2] - zc));
          sum[b] += p[i * 3 + 1];
          sumR[b] += Math.hypot(p[i * 3] - xc, p[i * 3 + 2] - zc);
          cnt[b]++;
        }
        const filled = (acc: Float32Array) => {
          const out = Array.from(acc, (s, b) => (cnt[b] ? s / cnt[b] : NaN));
          for (let b = 0; b < BINS; b++) {
            for (let d = 1; Number.isNaN(out[b]) && d < BINS; d++) {
              const near = [out[(b + d) % BINS], out[(b - d + BINS) % BINS]].find((y) => !Number.isNaN(y));
              if (near !== undefined) out[b] = near;
            }
          }
          return out;
        };
        const foldY = filled(sum);
        const foldR = filled(sumR);
        const arr = it.pos.array as Float32Array;
        for (let i = 0; i < n; i++) {
          const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
          const side = x < xc ? -1 : 1;
          const piv = pivot[side];
          const f = fall(i);
          if (!piv || f <= 0) continue;
          // Devant, sous le haut des pointes : seules les pointes tournent. Sur les côtés du cou et derrière, seul
          // le col cassé bouge.
          const front = smooth((z - zc - depth * 0.3) / (depth * 0.4)) * smooth((piv.y + 0.005 - y) / 0.015);
          let rho = Math.hypot(x - xc, z - zc);
          const phi0 = Math.atan2(x - xc, z - zc);
          let yy = y;
          let a = side * 0.52 * f * front;
          if (kind === "casse") {
            // Partie rabattue remontée contre la pliure : le pied de col se dresse. Devant, il en reste deux petites
            // ailes, tournées vers l'extérieur.
            // La partie rabattue s'évase en descendant : elle se rapproche aussi du cou, sinon elle ferait un rebord.
            const k = 1 - (0.96 - 0.5 * front) * f;
            const yf = foldY[bin(phi0)];
            const rf = foldR[bin(phi0)] + 0.0015;
            yy = yf + (y - yf) * k;
            if (rho > rf) rho = rf + (rho - rf) * k;
            a = 0;
          }
          if (a === 0 && yy === y && rho === Math.hypot(x - xc, z - zc)) continue;
          const ds = (phi0 - piv.phi) * rho;
          const dy = yy - piv.y;
          // Ailes du col cassé : écartées de 6 mm vers l'extérieur.
          const ns = ds * Math.cos(a) - dy * Math.sin(a) + (kind === "casse" ? side * 0.006 * f * front : 0);
          const ny = ds * Math.sin(a) + dy * Math.cos(a);
          const phi = piv.phi + ns / rho;
          v.set(xc + rho * Math.sin(phi), piv.y + ny, zc + rho * Math.cos(phi)).applyMatrix4(back);
          v.toArray(arr, i * 3);
        }
      }
    }
    for (const it of items) {
      it.pos.needsUpdate = true;
      it.geometry.computeBoundingSphere();
      it.geometry.computeBoundingBox();
    }
  }
  return { shape };
}

/**
 * Bord de l'encolure du gilet, mesuré sur ses sommets (scène, mètres) : pour chaque tranche de 5 mm, l'écart au
 * milieu du devant du premier point de drap, de chaque côté. Sert à l'encolure en U et aux revers du gilet.
 */
function vestOpening(meshes: THREE.Mesh[]) {
  const v = new THREE.Vector3();
  const pts: number[] = [];
  for (const m of meshes) {
    m.updateMatrixWorld(true);
    const pos = m.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      pts.push(v.x, v.y, v.z);
    }
  }
  if (!pts.length) return null;
  let [zMin, zMax, yMin, yMax] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < pts.length; i += 3) {
    zMin = Math.min(zMin, pts[i + 2]);
    zMax = Math.max(zMax, pts[i + 2]);
    yMin = Math.min(yMin, pts[i + 1]);
    yMax = Math.max(yMax, pts[i + 1]);
  }
  const zMid = (zMin + zMax) / 2;
  const STEP = 0.005;
  const count = Math.ceil((yMax - yMin) / STEP) + 1;
  const edge = { [-1]: new Float32Array(count).fill(Infinity), [1]: new Float32Array(count).fill(Infinity) } as Record<number, Float32Array>;
  for (let i = 0; i < pts.length; i += 3) {
    if (pts[i + 2] < zMid) continue;
    const s = Math.floor((pts[i + 1] - yMin) / STEP);
    const side = pts[i] < 0 ? -1 : 1;
    edge[side][s] = Math.min(edge[side][s], Math.abs(pts[i]));
  }
  for (const side of [-1, 1]) for (let s = 1; s < count; s++) if (edge[side][s] === Infinity) edge[side][s] = edge[side][s - 1];
  // Sommets épars : une tranche sans sommet près du bord paraît plus large. Enveloppe basse sur 2 cm, puis moyenne
  // glissante : un bord continu, sans dents de scie.
  for (const side of [-1, 1]) {
    const raw = edge[side];
    const low = raw.map((_, s) => Math.min(...raw.slice(Math.max(0, s - 2), s + 3)));
    edge[side] = low.map((_, s) => {
      const win = low.slice(Math.max(0, s - 2), s + 3).filter(Number.isFinite);
      return win.length ? win.reduce((t, x) => t + x, 0) / win.length : Infinity;
    });
  }
  // Fond du V : la plus haute tranche où le drap passe encore au milieu du devant (des deux côtés à moins de 1,2 cm).
  let bottom = 0;
  for (let s = 0; s < count; s++) if (Math.min(edge[-1][s], edge[1][s]) < 0.012) bottom = s;
  const at = (side: number, y: number) => {
    const s = Math.min(count - 1, Math.max(0, Math.floor((y - yMin) / STEP)));
    return edge[side][s];
  };
  return { zMid, yMin, yMax, yBottom: yMin + (bottom + 1) * STEP, at };
}

/**
 * Encolure en U : le bord du V s'arrondit et s'écarte (fond rond, plus creux de 5 cm). Seule une bande
 * de 7 cm le long du bord se resserre ; derrière, la chemise comble l'ouverture. Calculé en mètres de la scène,
 * posé dans le repère de chaque pièce.
 */
function vestNeckShaper(meshes: THREE.Mesh[]) {
  const items = meshes.map((mesh) => {
    const geometry = mesh.geometry.clone();
    const q = geometry.getAttribute("position");
    const floats = new Float32Array(q.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) v.fromBufferAttribute(q, i).toArray(floats, i * 3);
    const pos = new THREE.BufferAttribute(floats, 3);
    geometry.setAttribute("position", pos);
    return { mesh, geometry, pos, original: Float32Array.from(floats) };
  });
  function shape(u: boolean) {
    // Encolure d'origine remise en place avant de la mesurer.
    for (const it of items) {
      if (it.mesh.geometry !== it.geometry) it.mesh.geometry = it.geometry;
      (it.pos.array as Float32Array).set(it.original);
    }
    const open = u ? vestOpening(items.map((it) => it.mesh)) : null;
    const v = new THREE.Vector3();
    for (const it of items) {
      const arr = it.pos.array as Float32Array;
      if (open) {
        const world = it.mesh.matrixWorld;
        const back = world.clone().invert();
        const top = open.yMax - 0.02;
        const deep = open.yBottom - 0.05;
        for (let i = 0; i < it.pos.count; i++) {
          v.fromArray(it.original, i * 3).applyMatrix4(world);
          if (v.z < open.zMid || v.y < deep || v.y > open.yMax) continue;
          const side = v.x < 0 ? -1 : 1;
          const inner = v.y > open.yBottom ? open.at(side, v.y) : 0;
          const reach = open.at(side, top);
          const t = Math.min(1, Math.max(0, (v.y - deep) / (top - deep)));
          // Fond arrondi, flancs presque droits, ouverture un peu plus large que le V à mi-hauteur.
          const goal = reach * t ** 0.38 * (1 + 0.12 * Math.sin(Math.PI * t));
          // Raccord en douceur sous l'épaule : rien ne bouge sur les 2 derniers centimètres.
          const fade = 1 - Math.min(1, Math.max(0, (v.y - top) / 0.02));
          const lim = inner + 0.07;
          const a = Math.abs(v.x);
          if (goal <= inner || a >= lim) continue;
          const na = goal + (Math.max(a, inner) - inner) * ((lim - goal) / (lim - inner));
          v.x = side * (a + (na - a) * fade);
          v.applyMatrix4(back);
          v.toArray(arr, i * 3);
        }
      }
      it.pos.needsUpdate = true;
      it.geometry.computeBoundingSphere();
      it.geometry.computeBoundingBox();
    }
  }
  return { shape };
}

/**
 * Revers du gilet (cranté ou en pointe) : une bande de drap posée le long du bord du V, qui s'élargit vers le haut ;
 * le cranté s'interrompt par un cran, la pointe remonte vers l'épaule. Grille projetée sur le drap du gilet.
 */
function VestLapels({ targets, kind, map, color, width }: { targets: THREE.Mesh[]; kind: "crante" | "pointe"; map: THREE.Texture; color: string; width: number }) {
  const geometries = useMemo(() => {
    const open = vestOpening(targets);
    if (!open) return [];
    const ray = new THREE.Raycaster();
    const front = new THREE.Vector3(0, 0, -1);
    const surface = (x: number, y: number) => {
      ray.set(new THREE.Vector3(x, y, open.zMid + 2), front);
      return ray.intersectObjects(targets, false).find((h) => h.point.z > open.zMid)?.point.z;
    };
    const y0 = open.yBottom + 0.008;
    // Le revers s'arrête avant que la bretelle du gilet ne se rétrécisse vers l'épaule.
    const y1 = open.yMax - 0.08;
    const ROWS = 28;
    const COLS = 6;
    const W = 0.036;
    const widthAt = (u: number) => {
      let w = W * Math.min(1, u / 0.45) ** 0.8;
      if (kind === "crante") {
        if (u > 0.8 && u <= 0.88) w *= 0.45;
        else if (u > 0.88) w *= 0.7;
      } else if (u > 0.82) {
        w *= 1 + (u - 0.82) * 1.4;
      }
      return w;
    };
    const liftOf = (u: number, c: number) => (kind === "pointe" && u > 0.85 ? 0.016 * ((u - 0.85) / 0.15) * c ** 2 : 0);
    return [-1, 1].flatMap((side) => {
      // Part de la largeur qui reste sur le drap, rangée par rangée, puis lissée : pas de dents de scie.
      const rawReach = Array.from({ length: ROWS + 1 }, (_, j) => {
        const u = j / ROWS;
        const y = y0 + (y1 - y0) * u;
        const edge = open.at(side, y);
        let r = 1;
        while (r > 0.1 && surface(side * (edge + r * widthAt(u)), y + liftOf(u, r)) === undefined) r -= 0.05;
        return r;
      });
      const reachAt = rawReach.map((_, j) => Math.min(...rawReach.slice(Math.max(0, j - 2), j + 3)));
      const pos: number[] = [];
      const uv: number[] = [];
      const uv1: number[] = [];
      let along = 0;
      let prev: [number, number] | null = null;
      // Une colonne de plus : l'épaisseur du bord, qui retombe sur le drap et dessine une ombre.
      const STRIDE = COLS + 2;
      for (let j = 0; j <= ROWS; j++) {
        const u = j / ROWS;
        const y = y0 + (y1 - y0) * u;
        const edge = open.at(side, y);
        if (prev) along += Math.hypot(edge - prev[0], y - prev[1]);
        prev = [edge, y];
        // Largeur : nulle au fond du V, pleine aux deux tiers ; cran (creux puis col) ou pointe en haut ; jamais
        // au-delà du drap.
        const w = widthAt(u) * reachAt[j];
        const liftAt = (c: number) => liftOf(u, c);
        // Hauteur du drap sous chaque colonne, mesurée 3 mm à l'intérieur du bord (pile sur le bord, le rayon
        // passe à côté) ; une mesure manquée reprend celle de la voisine.
        const zs = Array.from({ length: COLS + 1 }, (_, i) => surface(side * (edge + Math.max(0.003, (i / COLS) * w)), y + liftAt(i / COLS)));
        const known = zs.find((v) => v !== undefined) ?? open.zMid;
        for (let i = 0; i <= COLS; i++) zs[i] ??= i > 0 && zs[i - 1] !== undefined ? zs[i - 1] : known;
        for (let i = 0; i <= COLS + 1; i++) {
          const c = Math.min(1, i / COLS);
          const lift = liftAt(c);
          const x = side * (edge + c * w);
          const z = zs[Math.min(i, COLS)]!;
          const wall = i === COLS + 1;
          // Bord roulé : le revers se décolle un peu plus côté encolure ; la dernière colonne retombe sur le drap.
          const off = wall ? 0.0006 : 0.0045 + 0.0025 * (1 - c);
          pos.push(x + (wall ? side * 0.0012 : 0), y + lift, z + off);
          uv.push(c, u);
          // Fil du revers parallèle à son bord : les rayures y courent en biais, à l'inverse du devant.
          uv1.push(c * w, along);
        }
      }
      const index: number[] = [];
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i <= COLS; i++) {
          const a = j * STRIDE + i;
          if (side > 0) index.push(a, a + 1, a + STRIDE, a + 1, a + STRIDE + 1, a + STRIDE);
          else index.push(a, a + STRIDE, a + 1, a + 1, a + STRIDE, a + STRIDE + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      return [g];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets, kind, width]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const material = useMemo(() => wool(map, color), [map, color]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={material} castShadow receiveShadow />
      ))}
    </>
  );
}

/** Satin des revers (smoking, ou finition satin choisie). */
const SATIN = "#141518";

/** Carrure (fine, standard, athlétique) : le costume s'affine ou s'élargit, sans changer de hauteur. */
const BUILD_WIDTH = [0.9, 1, 1.12];

/**
 * Poches plaquées du blazer (mètres, par rapport au bas de la veste) : deux poches de hanche, une poitrine
 * côté cœur. Le modèle n'en a pas : chaque poche est une grille projetée sur le drap de la veste.
 */
const PATCH_POCKETS = [
  { x: -0.135, up: 0.15, w: 0.15, h: 0.17 },
  { x: 0.135, up: 0.15, w: 0.15, h: 0.17 },
  { x: 0.095, up: 0.49, w: 0.1, h: 0.115 },
];

function PatchPockets({ root, targets, map, color, width }: { root: THREE.Object3D; targets: THREE.Mesh[]; map: THREE.Texture; color: string; width: number }) {
  const geometries = useMemo(() => {
    if (!targets.length) return [];
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const t of targets) box.expandByObject(t);
    const ray = new THREE.Raycaster();
    const front = new THREE.Vector3(0, 0, -1);
    const N = 14;
    // Premier point du drap devant soi ; on écarte ce qui est vu à travers l'ouverture de la veste (dos, doublure).
    const surface = (x: number, y: number, near?: number) => {
      ray.set(new THREE.Vector3(x, y, box.max.z + 1), front);
      return ray.intersectObjects(targets, false).find((h) => near === undefined || Math.abs(h.point.z - near) < 0.035);
    };
    return PATCH_POCKETS.flatMap((p) => {
      const center = surface(p.x, box.min.y + p.up);
      if (!center) return [];
      const pos: number[] = [];
      const uv: number[] = [];
      const uv1: number[] = [];
      for (let j = 0; j <= N; j++) {
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const v = j / N;
          const x = p.x + (u - 0.5) * p.w;
          const y = box.min.y + p.up + (v - 0.5) * p.h;
          const hit = surface(x, y, center.point.z);
          if (!hit) return [];
          // Bombé de 5 mm au centre, ramené au drap sur le pourtour : le bord de la poche se dessine.
          const edge = Math.min(u, 1 - u, v, 1 - v) * N;
          const lift = 0.0015 + 0.0038 * Math.min(1, edge / 2);
          pos.push(hit.point.x, hit.point.y, hit.point.z + lift);
          uv.push(u, v);
          uv1.push(u * p.w, v * p.h);
        }
      }
      const index: number[] = [];
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const a = j * (N + 1) + i;
          index.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      return [g];
    });
  }, [root, targets, width]); // `width` : la carrure élargit la veste, les poches suivent
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const material = useMemo(() => wool(map, color), [map, color]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={material} castShadow receiveShadow />
      ))}
    </>
  );
}

/** Contour d'un nœud papillon vu de face (mètres) : deux ailes évasées autour du nœud central. */
function bowShape() {
  const s = new THREE.Shape();
  s.moveTo(0.008, 0.011);
  s.lineTo(0.05, 0.027);
  s.quadraticCurveTo(0.063, 0, 0.05, -0.027);
  s.lineTo(0.008, -0.011);
  s.lineTo(-0.008, -0.011);
  s.lineTo(-0.05, -0.027);
  s.quadraticCurveTo(-0.063, 0, -0.05, 0.027);
  s.lineTo(-0.008, 0.011);
  s.closePath();
  return s;
}

/** Nœud papillon dessiné en 3D : les modèles n'en ont pas, on le pose à la place du nœud de cravate. */
function BowTie({ position, color }: { position: THREE.Vector3; color: string }) {
  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(bowShape(), {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 3,
      curveSegments: 14,
    });
    g.center();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const silk = <meshPhysicalMaterial color={color} roughness={0.5} sheen={0.35} sheenColor={new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.2)} />;
  return (
    <group position={position}>
      <mesh geometry={geometry} castShadow>
        {silk}
      </mesh>
      <RoundedBox args={[0.02, 0.026, 0.022]} radius={0.006} position={[0, 0, 0.004]} castShadow>
        {silk}
      </RoundedBox>
    </group>
  );
}

function Suit({ model, config, fabric, trouserFabric, hasVest, lapel, lapelMinCm, vest: vestStyle, shirtFabric, button, shirtButton, hideJacket = false }: SuitProps) {
  const { scene } = useGLTF(model.file);
  const gl = useThree((s) => s.gl);
  const aniso = gl.capabilities.getMaxAnisotropy();

  // Une fois ce costume affiché, les autres coupes de la même silhouette se chargent en fond, quand le
  // navigateur est libre : changer de coupe sera immédiat. Rien d'avance en mode économie de données ou sur un
  // réseau lent ; l'autre silhouette ne se charge que si on la choisit.
  useEffect(() => {
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (net?.saveData || /(^|-)2g|3g/.test(net?.effectiveType ?? "")) return;
    const run = () => siblingModels(model).forEach((m) => useGLTF.preload(m.file));
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(run, { timeout: 8000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(run, 3000);
    return () => clearTimeout(id);
  }, [model]);

  // Copie propre au composant, mise à l'échelle (1,80 m), pieds au sol, centrée.
  const { root, meshes } = useMemo(() => {
    const root = scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const k = 1.8 / (size.y || 1);
    root.scale.setScalar(k);
    const center = box.getCenter(new THREE.Vector3());
    root.position.set(-center.x * k, -box.min.y * k, -center.z * k);
    root.userData.k = k;
    const meshes: { mesh: THREE.Mesh; part: Part | null; original: THREE.Material; vest: boolean; lapel: boolean; inner?: THREE.Mesh }[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      const original = Array.isArray(m.material) ? m.material[0] : m.material;
      const part = partOf(m, model.parts ?? {}) ?? model.defaultPart ?? null;
      // Petites pièces du gilet (boutons, fils) : reconnues comme boutons, mais cachées avec le gilet.
      const vest = part === "gilet" || /gilet|waistcoat/.test(`${m.name} ${original?.name ?? ""}`.toLowerCase());
      // Veste sans doublure modélisée : sa face intérieure reçoit la couleur de doublure choisie.
      let inner: THREE.Mesh | undefined;
      if (part === "veste" && model.liningInside) {
        inner = new THREE.Mesh(m.geometry);
        inner.name = `${m.name} doublure`;
        inner.position.copy(m.position);
        inner.quaternion.copy(m.quaternion);
        inner.scale.copy(m.scale);
        inner.receiveShadow = true;
      }
      // Revers (parement) : en satin pour le smoking ou sur demande.
      const lapel = part === "veste" && /revers|lapel/.test(`${m.name} ${original?.name ?? ""}`.toLowerCase());
      meshes.push({ mesh: m, part, original, vest, lapel, inner });
    });
    for (const { mesh, inner } of meshes) if (inner) mesh.parent?.add(inner);
    return { root, meshes };
  }, [scene, model.parts, model.defaultPart, model.liningInside]);

  // Forme des jambes (droit, fuselé, ample), revers de pantalon et pinces.
  const shapeLegs = useMemo(
    () => legShaper(root, meshes.filter((m) => m.part === "pantalon").map((m) => m.mesh)),
    [root, meshes],
  );
  useEffect(
    () => shapeLegs(TROUSER_FLARE[config.trouser] ?? 0, config.cuffs, config.pleats),
    [shapeLegs, config.trouser, config.cuffs, config.pleats],
  );

  // Carrure : largeur et profondeur seulement.
  const width = BUILD_WIDTH[config.build] ?? 1;
  const k = root.userData.k as number;
  root.scale.set(k * width, k, k * width);

  // Revers : forme (cranté, pointe, châle) et largeur choisies, obtenues en déformant ceux du modèle.
  const lapels = useMemo(
    () => lapelShaper(root, meshes.filter((m) => m.lapel).map((m) => m.mesh), meshes.filter((m) => m.part === "boutons" && !m.vest).map((m) => m.mesh)),
    [root, meshes],
  );
  const lapelShape = lapel?.shape ?? config.lapel;
  const lapelCm = lapel?.widthCm ?? LAPEL_DEFAULT_CM[lapelShape] ?? 8.9;
  useEffect(() => {
    const native = model.lapel ?? "crante";
    // Le modèle n'a pas de drap sous ses revers : on peut les élargir, pas les affiner (un vide apparaîtrait).
    // Un revers modélisé plus large que l'option la plus étroite de la coupe (veste croisée) représente
    // cette option ; les autres l'élargissent d'autant de centimètres. Sinon toutes se ressembleraient.
    const ref = Math.min(lapels.baseCm, lapelMinCm ?? lapels.baseCm);
    // Sur un revers déjà large, l'élargissement est modéré : au-delà, sa pointe dépassait de l'épaule.
    const gain = ref < lapels.baseCm ? 0.5 : 1;
    const width = lapels.baseCm > 0 ? Math.min(1.7, Math.max(1, 1 + (gain * (lapelCm - ref)) / lapels.baseCm)) : 1;
    lapels.shape({ width, peak: lapelShape === "pointe" && native !== "pointe" ? 1 : 0, chale: lapelShape === "chale" });
    // L'envers (doublure peinte) suit la même forme.
    for (const m of meshes) if (m.lapel && m.inner) m.inner.geometry = m.mesh.geometry;
  }, [lapels, lapelShape, lapelCm, lapelMinCm, model.lapel, meshes]);

  // Gilet : boutons posés selon le modèle choisi (fermeture droite ou croisée, nombre de boutons).
  const vestCloth = useMemo(() => meshes.filter((m) => m.part === "gilet").map((m) => m.mesh), [meshes]);
  const vestShape = hasVest ? (vestStyle?.shape ?? "") : "";
  const [, vestNeck, , vestVariant] = vestShape.split("-");
  const vestNeckShape = useMemo(() => vestNeckShaper(vestCloth), [vestCloth]);
  // Posée pendant le rendu : les boutons du gilet, placés juste après, cherchent le fond de la nouvelle encolure.
  const vestNeckVersion = useMemo(() => {
    vestNeckShape.shape(vestNeck === "u");
    return {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vestNeckShape, vestNeck, width]);
  const buttonColor = button?.color ?? BUTTONS[config.btn].color ?? fabric.color;

  // Drap de la chemise : support de ses boutons.
  const shirtCloth = useMemo(() => meshes.filter((m) => m.part === "chemise").map((m) => m.mesh), [meshes]);
  const shirtButtonColor = shirtButton?.color ?? "#f3efe6";
  const tieCloth = useMemo(() => meshes.filter((m) => m.part === "cravate").map((m) => m.mesh), [meshes]);
  const NONE = useMemo<THREE.Mesh[]>(() => [], []);

  // Col de chemise (classique, italien, cassé), obtenu en déformant celui du modèle.
  const collar = useMemo(() => {
    root.updateMatrixWorld(true);
    return collarShaper(shirtCloth);
  }, [root, shirtCloth]);
  useEffect(() => collar.shape(config.collar), [collar, config.collar, width]);

  // Drap de la veste (sans les revers) : support des poches plaquées du blazer.
  const jacketTargets = useMemo(() => meshes.filter((m) => m.part === "veste" && !m.lapel).map((m) => m.mesh), [meshes]);

  // Place du nœud de cravate, dans la scène : haut de la cravate, au centre, côté poitrine.
  const knot = useMemo(() => {
    root.updateMatrixWorld(true);
    const tie = meshes.filter((m) => m.part === "cravate").map((m) => m.mesh);
    if (!tie.length) return null;
    const top = new THREE.Box3();
    for (const m of tie) top.expandByObject(m);
    const v = new THREE.Vector3();
    const near = new THREE.Box3();
    for (const m of tie) {
      const pos = m.geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        if (v.y > top.max.y - 0.03) near.expandByPoint(v);
      }
    }
    const c = near.getCenter(new THREE.Vector3());
    return new THREE.Vector3(c.x, top.max.y - 0.018, near.max.z + 0.004);
  }, [root, meshes, width]); // `width` : la carrure déplace le nœud

  // Coordonnées de tissu en mètres (second jeu d'UV) quand le modèle en a : même pas de répétition partout.
  const channel = model.metres ? 1 : 0;
  const jacketTex = useFabricTexture(fabric, model.repeat, channel, aniso);
  const trouserTex = useFabricTexture(trouserFabric ?? fabric, model.repeat, channel, aniso);
  // Popeline plus fine que le drap : le motif de la chemise se répète deux fois plus.
  const shirtTex = useFabricTexture(shirtFabric ?? NO_SHIRT_FABRIC, model.repeat * 2, channel, aniso);

  useEffect(() => {
    const shirt = SHIRTS[config.shirt];
    const shirtMap = !shirtFabric && shirt.stripe ? stripedShirt(shirt.color, shirt.stripe) : null;
    if (shirtMap) {
      shirtMap.colorSpace = THREE.SRGBColorSpace;
      shirtMap.wrapS = shirtMap.wrapT = THREE.RepeatWrapping;
      shirtMap.channel = channel;
      shirtMap.repeat.set(model.repeat * 2, model.repeat * 2);
    }
    const tie = TIES[config.tie].color;
    const made: THREE.Material[] = [];

    const lining = LININGS[config.lining].color;
    const satin = hasSatin(config);
    for (const { mesh, part, original, vest, lapel, inner } of meshes) {
      let mat: THREE.Material | null = null;
      let visible = !vest || hasVest;
      switch (part) {
        case "veste":
          mat =
            lapel && satin
              ? plain(SATIN, 0.28, original, { sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color("#8a8f99"), clearcoat: 0.3, clearcoatRoughness: 0.35 })
              : wool(jacketTex, fabric.color, original);
          if (inner) {
            // Endroit en drap, envers en doublure satinée.
            mat.side = THREE.FrontSide;
            const satin = plain(lining, 0.35, undefined, { side: THREE.BackSide, sheen: 1, sheenColor: new THREE.Color(lining).lerp(new THREE.Color("#ffffff"), 0.5) });
            inner.material = satin;
            made.push(satin);
          }
          break;
        case "pantalon":
          mat = wool(trouserTex, (trouserFabric ?? fabric).color, original);
          break;
        case "gilet":
          // Boutonnières et fils du gilet d'origine (pièce NKNK) : ils suivent ses boutons, remplacés par ceux du gilet choisi.
          if (vestShape && /nknk|button|bouton/i.test(`${mesh.name} ${original?.name ?? ""}`)) visible = false;
          mat = wool(jacketTex, fabric.color, original);
          break;
        case "doublure":
          mat = plain(lining, 0.35, original, { sheen: 1, sheenColor: new THREE.Color(lining).lerp(new THREE.Color("#ffffff"), 0.5) });
          break;
        case "boutons":
          // Boutons du gilet du modèle : remplacés par ceux du gilet choisi.
          if (vest && vestShape) visible = false;
          mat = plain(buttonColor, 0.25, original, { clearcoat: 1, clearcoatRoughness: 0.2 });
          break;
        case "chemise":
          mat = shirtFabric
            ? plain(shirtFabric.image ? "#ffffff" : shirtFabric.color, 0.6, original, shirtFabric.image ? { map: shirtTex } : {})
            : plain(shirt.color, 0.6, original, shirtMap ? { map: shirtMap, color: "#ffffff" } : {});
          break;
        // Soie : lustre de la teinte elle-même ; un lustre blanc la délave (bordeaux qui tourne au rose).
        case "cravate":
          visible &&= config.neck === "cravate";
          mat = plain(tie, 0.5, original, { sheen: 0.35, sheenColor: new THREE.Color(tie).lerp(new THREE.Color("#ffffff"), 0.2) });
          break;
        case "noeud":
          visible &&= config.neck === "noeud";
          mat = plain(tie, 0.5, original, { sheen: 0.35, sheenColor: new THREE.Color(tie).lerp(new THREE.Color("#ffffff"), 0.2) });
          break;
        case "souliers":
          mat = plain(SHOES[config.shoes].color, 0.32, original, { clearcoat: 0.8, clearcoatRoughness: 0.25 });
          break;
        case "corps":
          visible = false;
          break;
        default:
          // Pièce non reconnue : on garde le matériau d'origine du modèle.
          break;
      }
      // Aperçu du gilet seul : la veste, sa doublure et ses boutons s'effacent.
      if (hideJacket && (part === "veste" || part === "doublure" || (part === "boutons" && !vest))) visible = false;
      mesh.visible = visible;
      if (inner) inner.visible = visible;
      if (mat) {
        made.push(mat);
        mesh.material = mat;
      }
    }
    return () => {
      made.forEach((m) => m.dispose());
      shirtMap?.dispose();
    };
  }, [meshes, model, channel, config, fabric, trouserFabric, hasVest, vestShape, jacketTex, trouserTex, shirtFabric, shirtTex, buttonColor, hideJacket]);

  return (
    <>
      <primitive object={root} />
      {vestShape && <VestButtons root={root} targets={vestCloth} shape={vestShape} color={buttonColor} deps={[width, vestNeckVersion]} />}
      {(vestVariant === "crante" || vestVariant === "pointe") && (
        <VestLapels targets={vestCloth} kind={vestVariant} map={jacketTex} color={fabric.color} width={width} />
      )}
      {!hideJacket && <Pochette root={root} targets={jacketTargets} color={LININGS[config.lining].color} deps={[width]} />}
      {!hideJacket && config.cut === "blazer" && <PatchPockets root={root} targets={jacketTargets} map={jacketTex} color={fabric.color} width={width} />}
      <ShirtButtons root={root} targets={shirtCloth} covers={config.neck === "cravate" ? tieCloth : NONE} knot={knot} buttonDown={config.collar === "boutonne"} color={shirtButtonColor} deps={[width]} />
      {knot && config.neck === "noeud" && <BowTie position={knot} color={TIES[config.tie].color} />}
    </>
  );
}

type Focus = "ensemble" | "haut" | "revers" | "bas";
const FOCUS: Record<Focus, { y: number; dist: number }> = {
  ensemble: { y: 0.95, dist: 4.1 },
  haut: { y: 1.45, dist: 1.9 },
  // Plus près sur les revers : leur forme et leur largeur se lisent mieux.
  revers: { y: 1.5, dist: 1.35 },
  bas: { y: 0.55, dist: 2.8 },
};

/** Recadre la caméra en douceur quand l'onglet ou le zoom change, sans perdre l'angle choisi. */
function Framing({ focus, zoom }: { focus: Focus; zoom: number }) {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const camera = useThree((s) => s.camera);
  const goal = useRef({ y: FOCUS[focus].y, dist: FOCUS[focus].dist / zoom });
  goal.current = { y: FOCUS[focus].y, dist: FOCUS[focus].dist / zoom };
  const moving = useRef(true);
  useEffect(() => {
    moving.current = true;
  }, [focus, zoom]);

  useFrame((_, dt) => {
    if (!controls || !moving.current) return;
    const k = 1 - Math.exp(-dt * 6);
    const t = controls.target;
    t.y += (goal.current.y - t.y) * k;
    const dir = camera.position.clone().sub(t);
    const len = dir.length();
    dir.setLength(len + (goal.current.dist - len) * k);
    camera.position.copy(t).add(dir);
    controls.update();
    if (Math.abs(goal.current.y - t.y) < 0.002 && Math.abs(goal.current.dist - len) < 0.002) moving.current = false;
  });
  return null;
}

type SuitProps = {
  model: Model3D;
  config: Config;
  fabric: AtelierFabric;
  trouserFabric?: AtelierFabric | null;
  hasVest: boolean;
  /** Revers choisi dans la collection (forme et largeur), ou null : forme de base de la création. */
  lapel?: Pick<AtelierStyle, "shape" | "widthCm"> | null;
  /** Largeur du revers le plus étroit proposé pour cette coupe, en cm. */
  lapelMinCm?: number;
  /** Gilet choisi (« croise-u-6 » : fermeture, encolure, boutons), ou null. */
  vest?: Pick<AtelierStyle, "shape"> | null;
  /** Tissu de chemise et boutons choisis dans la collection. */
  shirtFabric?: AtelierFabric | null;
  button?: AtelierButton | null;
  shirtButton?: AtelierButton | null;
  /** Montre le gilet seul, sans la veste (aperçu uniquement). */
  hideJacket?: boolean;
};

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Costume en 3D : le client le fait tourner à la souris ou au doigt.
 * Si le modèle ne se charge pas ou que WebGL manque, on affiche `fallback` (l'aperçu dessiné).
 */
const COPY = {
  fr: { loading: "Préparation du costume en 3D…", hint: "Faites glisser pour tourner autour du costume", credits: "Modèles 3D :", initials: "Brodées dans la doublure" },
  en: { loading: "Preparing the 3D suit…", hint: "Drag to turn the suit around", credits: "3D models:", initials: "Embroidered in the lining" },
} as const;

/**
 * Initiales : brodées à l'intérieur de la veste, donc cachées sur le costume fermé. Une vignette les montre sur
 * un carré de la doublure choisie, en fil doré (fil bleu nuit sur une doublure claire).
 */
function Monogram({ initials, lining, caption }: { initials: string; lining: string; caption: string }) {
  const light = new THREE.Color(lining).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6;
  const thread = light ? "#24314a" : "#d9bb84";
  const sheen = `#${new THREE.Color(lining).lerp(new THREE.Color("#ffffff"), 0.22).getHexString()}`;
  return (
    <div className="pointer-events-none absolute right-2 bottom-8 flex items-center gap-2 sm:bottom-2 rounded-sm bg-[#f7f3ec]/85 p-1 pr-2">
      <span
        aria-hidden="true"
        className="grid h-11 min-w-11 place-items-center rounded-[2px] px-1.5 font-serif text-[20px] italic tracking-[0.06em]"
        style={{
          background: `linear-gradient(135deg, ${lining} 0%, ${sheen} 48%, ${lining} 100%)`,
          color: thread,
          textShadow: `0 1px 0 rgba(0,0,0,${light ? 0.15 : 0.45}), 0 0 1px ${thread}`,
        }}
      >
        {initials}
      </span>
      <span className="max-w-24 text-[11px] leading-tight text-slate">{caption}</span>
    </div>
  );
}

export function Suit3D({
  focus,
  zoom,
  label,
  fallback,
  className,
  lang = "fr",
  ...suit
}: SuitProps & { focus: Focus; zoom: number; label: string; fallback: ReactNode; className?: string; lang?: Lang }) {
  const t = COPY[lang];
  const { active } = useProgress();
  const [turned, setTurned] = useState(false);
  return (
    <Fallback fallback={fallback}>
      <div role="img" aria-label={label} className={`relative ${className ?? ""}`}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0.9, 1.2, 4.5], fov: 30, near: 0.05, far: 50 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        >
          <ambientLight intensity={0.25} />
          <directionalLight
            position={[2.5, 4, 3]}
            intensity={2.2}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-3, 2.5, -2]} intensity={0.8} color="#f3e6d2" />
          {/* Studio sans fichier externe : boîtes à lumière virtuelles pour les reflets. */}
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={2.5} position={[3, 3, 3]} scale={[4, 3, 1]} />
            <Lightformer form="rect" intensity={1.2} position={[-4, 2, 1]} scale={[3, 4, 1]} color="#f6ead8" />
            <Lightformer form="rect" intensity={0.8} position={[0, 5, -4]} scale={[6, 2, 1]} />
          </Environment>
          <Suspense fallback={null}>
            <Suit {...suit} />
          </Suspense>
          <ContactShadows position={[0, 0.001, 0]} opacity={0.45} scale={3} blur={2.4} far={1.2} />
          <OrbitControls
            makeDefault
            target={[0, FOCUS.ensemble.y, 0]}
            enablePan={false}
            enableZoom={false}
            enableDamping
            minPolarAngle={Math.PI * 0.3}
            maxPolarAngle={Math.PI * 0.56}
            onStart={() => setTurned(true)}
          />
          <Framing focus={focus} zoom={zoom} />
        </Canvas>
        {active ? (
          <p role="status" className="pointer-events-none absolute inset-0 grid place-items-center text-[15px] text-slate">
            {t.loading}
          </p>
        ) : !turned ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[12px] tracking-wide text-slate">
            {t.hint}
          </p>
        ) : null}
        {suit.config.initials ? <Monogram initials={suit.config.initials} lining={LININGS[suit.config.lining].color} caption={t.initials} /> : null}
        {suit.model.credits?.length ? (
          <p className="absolute top-1 right-2 max-w-[45%] rounded-sm text-right bg-[#f7f3ec]/80 px-1 text-[10px] text-slate/80">
            {t.credits}{" "}
            {suit.model.credits.map((c, i) => (
              <span key={c.href}>
                {i > 0 && ", "}
                <a href={c.href} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                  {c.author}
                </a>
              </span>
            ))}{" "}
            (CC BY 4.0)
          </p>
        ) : null}
      </div>
    </Fallback>
  );
}

export type { Focus };
