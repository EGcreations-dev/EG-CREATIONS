// Import du catalogue du fournisseur :
//   - tissus (catalogue-tissus.csv + photos) et styles (catalogue-styles.csv) ;
//   - complément (EG-Creation-Complement-catalogue.zip) : tissus du livre LT (costume) et du livre SS
//     (chemise) d'après catalogue-tissus-complement.csv, et boutons d'après catalogue-boutons.csv.
//
//   npm run import:catalogue
//
// Chaque partie ne s'exécute que si sa source est présente à la racine du projet ; sinon elle est sautée.
//
// Relançable sans risque : chaque ligne est retrouvée par sa référence fournisseur. Ce que le tailleur a pu
// corriger dans l'outil de gestion (nom, prix, supplément, mise en ligne, couleur, motif, usage, entretien,
// notes, ordre des boutons) n'est jamais réécrit. Tout ce qui est importé reste masqué : c'est le tailleur
// qui le met en ligne.
//
// Les références fournisseur ne quittent pas la base : les images sont renommées avec l'identifiant public,
// et les fichiers d'origine (CSV, photos, zip) restent hors du dépôt.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { BUTTON_CATEGORIES, CARE_OPTIONS, FABRIC_COLORS, FABRIC_PATTERNS, VEST_SHAPES, patternKind } from "../src/lib/constants";
import { slugify } from "../src/lib/format";

const db = new PrismaClient();
const ROOT = process.cwd();
const ZIP = path.join(ROOT, "Textures-tissus-EG-Creation.zip");
const LOOSE = path.join(ROOT, "photos-cliente", "tissus");
const OUT = path.join(ROOT, "public", "images", "tissus");
const COMPLEMENT_ZIP = path.join(ROOT, "EG-Creation-Complement-catalogue.zip");
const BUTTONS_OUT = path.join(ROOT, "public", "images", "boutons");

/** Dossiers temporaires d'extraction, supprimés à la fin. */
const temporary: string[] = [];

/** tar de Windows (bsdtar) sait lire les zip ; celui de Git Bash, placé avant dans le PATH, ne le sait pas. */
function tarCommand(): string {
  if (process.platform !== "win32") return "tar";
  const system = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
  return existsSync(system) ? system : "tar";
}

function extract(zip: string, prefix: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  temporary.push(dir);
  execFileSync(tarCommand(), ["-xf", zip, "-C", dir]);
  return dir;
}

/** Lit un CSV simple (virgules, guillemets doubles) en lignes d'objets. Chemin relatif à la racine, ou absolu. */
function readCsv(file: string): Record<string, string>[] {
  const text = readFileSync(path.resolve(ROOT, file), "utf8").replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(cell), (cell = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [header, ...lines] = rows;
  return lines.map((line) => Object.fromEntries(header.map((key, i) => [key.trim(), (line[i] ?? "").trim()])));
}

/** Clé de constants.ts pour un libellé du CSV (« Uni texturé » → "uni_texture"). */
function patternKey(label: string): string {
  const found = Object.entries(FABRIC_PATTERNS).find(([, l]) => l.toLowerCase() === label.toLowerCase());
  return found?.[0] ?? "autre";
}

/** Couleurs du complément absentes de FABRIC_COLORS, rapprochées de la plus proche. */
const COLOR_ALIASES: Record<string, string> = { taupe: "Marron" };

/** Couleur de FABRIC_COLORS pour un libellé du CSV, en minuscules ou non (« gris clair » → "Gris clair"). */
function colorOf(label: string): string | null {
  const key = label.trim().toLowerCase();
  if (COLOR_ALIASES[key]) return COLOR_ALIASES[key];
  return FABRIC_COLORS.find((c) => c.toLowerCase() === key) ?? null;
}

const hexOf = (value: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : "#555555");

/** Notes de départ déduites de la couleur et du motif ; le tailleur les ajuste dans l'outil de gestion. */
function notes(color: string, pattern: string) {
  const n = parseInt(color.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const max = Math.max(r, g, b);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
  const vivid = sat > 0.45;
  const kind = patternKind(pattern);
  const clamp = (x: number) => Math.max(1, Math.min(5, x));
  return {
    formal: clamp((lum < 0.3 ? 5 : lum < 0.5 ? 4 : 3) - (kind === "carreaux" ? 1 : 0) - (vivid ? 1 : 0)),
    light: lum > 0.55 ? 4 : 3,
    bold: clamp((kind === "uni" ? 1 : 3) + (vivid ? 3 : sat > 0.3 ? 1 : 0) + (lum > 0.55 ? 1 : 0)),
  };
}

/**
 * Texture 480 px et vignette 160 px en WebP, nommées par l'identifiant public.
 * `keep` : part du cadre conservée au centre (0,84 rogne les bords crantés des échantillons ; 1 pour une photo pleine).
 */
async function writeTexture(source: string, slug: string, keep = 0.84) {
  const { width = 600, height = 600 } = await sharp(source).metadata();
  const side = Math.round(Math.min(width, height) * keep);
  const crop = { left: Math.round((width - side) / 2), top: Math.round((height - side) / 2), width: side, height: side };
  await sharp(source).extract(crop).resize(480, 480).webp({ quality: 80 }).toFile(path.join(OUT, `${slug}.webp`));
  await sharp(source).extract(crop).resize(160, 160).webp({ quality: 72 }).toFile(path.join(OUT, "mini", `${slug}.webp`));
}

/** Identifiants publics des tissus déjà pris, et attribution d'un identifiant libre : « bleu-nuit », puis « bleu-nuit-2 ». */
async function fabricSlugs() {
  const slugs = new Set((await db.fabric.findMany({ select: { slug: true } })).map((f) => f.slug).filter(Boolean));
  return (name: string) => {
    const base = slugify(name) || "tissu";
    let slug = base;
    for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
    slugs.add(slug);
    return slug;
  };
}

async function importFabrics() {
  if (!existsSync(path.join(ROOT, "catalogue-tissus.csv"))) {
    console.log("Tissus : catalogue-tissus.csv absent, partie sautée.");
    return;
  }
  // Les photos viennent du zip s'il est là, sinon du dossier photos-cliente/tissus.
  const photos = existsSync(ZIP) ? extract(ZIP, "tissus-") : LOOSE;
  mkdirSync(path.join(OUT, "mini"), { recursive: true });

  // Anciennes valeurs de motif, et tissus encore sans identifiant public (démonstration, ajouts manuels).
  await db.fabric.updateMany({ where: { pattern: "raye" }, data: { pattern: "rayure_fine" } });
  await db.fabric.updateMany({ where: { reference: null, sortOrder: { lt: 1000 } }, data: { sortOrder: { increment: 1000 } } });
  const freeSlug = await fabricSlugs();
  for (const f of await db.fabric.findMany({ where: { slug: null } })) {
    await db.fabric.update({ where: { id: f.id }, data: { slug: freeSlug(f.name) } });
  }

  const rows = readCsv("catalogue-tissus.csv");
  const books = new Map<string, string>();
  for (const row of rows) {
    if (books.has(row.livre)) continue;
    const book = await db.book.upsert({
      where: { name: row.livre },
      update: {},
      create: { name: row.livre, gamme: row.gamme, sortOrder: Number(row.livre.replace(/\D/g, "")) || 0 },
    });
    books.set(row.livre, book.id);
  }
  // Livre 1, puis Livre 2 ; dans un livre, l'ordre des références.
  rows.sort((a, b) => a.livre.localeCompare(b.livre) || a.ref_fournisseur.localeCompare(b.ref_fournisseur));

  let created = 0;
  let updated = 0;
  const missing: string[] = [];
  for (const [i, row] of rows.entries()) {
    const reference = row.ref_fournisseur;
    const existing = await db.fabric.findUnique({ where: { reference } });
    const slug = existing?.slug ?? freeSlug(row.nom_site || `${row.couleur} ${row.motif}`.trim());

    let source: string | null = path.join(photos, row.fichier);
    if (!existsSync(source)) {
      // Dans le zip, les photos peuvent être rangées dans un sous-dossier.
      const nested = path.join(photos, path.basename(ZIP, ".zip"), row.fichier);
      source = existsSync(nested) ? nested : null;
    }
    if (source) await writeTexture(source, slug);
    else missing.push(reference);
    const image = source ? `/images/tissus/${slug}.webp` : (existing?.image ?? null);

    const color = hexOf(row.couleur_hex);
    const colorName = (FABRIC_COLORS as readonly string[]).includes(row.couleur) ? row.couleur : null;
    const pattern = patternKey(row.motif);
    const technical = { slug, image, color, gamme: row.gamme, bookId: books.get(row.livre), sortOrder: i };

    if (existing) {
      await db.fabric.update({
        where: { reference },
        data: { ...technical, colorName: existing.colorName ?? colorName },
      });
      updated++;
    } else {
      await db.fabric.create({
        data: {
          ...technical,
          reference,
          name: row.nom_site || `${row.couleur} ${row.motif.toLowerCase()}`.trim(),
          colorName,
          pattern,
          family: patternKind(pattern) === "uni" ? "laine" : "motif",
          online: false,
          ...notes(color, pattern),
        },
      });
      created++;
    }
  }
  console.log(`Tissus : ${created} créés, ${updated} mis à jour, ${missing.length} sans image.`);
  if (missing.length) console.log(`  Images manquantes : ${missing.join(", ")}`);
  const hidden = await db.fabric.count({ where: { reference: { not: null }, online: false } });
  console.log(`  ${hidden} tissus du catalogue sont masqués : à mettre en ligne dans /gestion/tissus.`);
}

/** Dessin de l'aperçu déduit du nom et de la description du style. */
function shapeOf(category: string, text: string): string {
  const t = text.toLowerCase();
  if (category === "revers") return t.includes("châle") ? "chale" : t.includes("pointe") ? "pointe" : "crante";
  const key = `${t.includes("croisé") ? "croise" : "droit"}-${t.includes("en u") || t.includes("col u") ? "u" : "v"}-${t.match(/(\d) boutons/)?.[1] ?? "6"}`;
  return key in VEST_SHAPES ? key : t.includes("croisé") ? "croise-v-6" : "droit-v-4";
}

/** Coupes proposées par défaut, selon les usages du métier ; le tailleur les ajuste. */
function compatibleWith(category: string, shape: string): string {
  if (category !== "revers") return "droit,croise,smoking";
  if (shape === "crante") return "droit,blazer";
  return shape === "chale" ? "droit,smoking,blazer" : "droit,croise,smoking,blazer";
}

async function importStyles() {
  if (!existsSync(path.join(ROOT, "catalogue-styles.csv"))) {
    console.log("Styles : catalogue-styles.csv absent, partie sautée.");
    return;
  }
  let created = 0;
  let updated = 0;
  for (const [i, row] of readCsv("catalogue-styles.csv").entries()) {
    const reference = row.ref_fournisseur;
    const shape = shapeOf(row.categorie, `${row.nom_site} ${row.description}`);
    const widthCm = row.largeur_cm ? Number(row.largeur_cm.replace(",", ".")) : null;
    const existing = await db.style.findUnique({ where: { reference } });
    if (existing) {
      await db.style.update({ where: { reference }, data: { category: row.categorie, shape, widthCm: existing.widthCm ?? widthCm, sortOrder: i } });
      updated++;
    } else {
      await db.style.create({
        data: {
          reference,
          category: row.categorie,
          name: row.nom_site,
          description: row.description || null,
          widthCm,
          shape,
          compatible: compatibleWith(row.categorie, shape),
          sortOrder: i,
        },
      });
      created++;
    }
  }
  console.log(`Styles : ${created} créés, ${updated} mis à jour.`);
}

// ---------------------------------------------------------------------------------------------------------
// Complément du catalogue : livres LT et SS, boutons.

/** Dossier du complément : le zip extrait s'il est là, sinon la racine (CSV et photos déjà décompressés). */
function complementDir(): string {
  return existsSync(COMPLEMENT_ZIP) ? extract(COMPLEMENT_ZIP, "complement-") : ROOT;
}

/** Fichier d'une ligne du CSV, à la racine du complément ou dans un sous-dossier du nom du zip. */
function sourceFile(dir: string, file: string): string | null {
  for (const candidate of [path.join(dir, file), path.join(dir, path.basename(COMPLEMENT_ZIP, ".zip"), file)]) {
    if (file && existsSync(candidate)) return candidate;
  }
  return null;
}

const COMPLEMENT_BOOKS = {
  LT: { name: "Livre LT", gamme: "Mixte, Super 120 à 180", usage: "costume", sortOrder: 3 },
  SS: { name: "Livre SS", gamme: "Chemise", usage: "chemise", sortOrder: 4 },
} as const;

/** Gamme d'un tissu du livre LT d'après le suffixe de sa référence : -150 → Super 150. */
function gammeOf(livre: string, reference: string): string {
  if (livre === "SS") return "Coton";
  const grade = reference.match(/-(\d{3})$/)?.[1];
  return grade ? `Super ${grade}` : "Super 150";
}

/** Entretien du CSV (« Anti-froissage ») en clés de CARE_OPTIONS séparées par des virgules. */
function careOf(label: string): string {
  return label
    .split(/[;,]/)
    .map((part) => Object.entries(CARE_OPTIONS).find(([, l]) => l.toLowerCase() === part.trim().toLowerCase())?.[0])
    .filter(Boolean)
    .join(",");
}

/**
 * Motif deviné sur la photo, à corriger par le tailleur. Image réduite en niveaux de gris : le profil des
 * colonnes (moyenné par bandes horizontales, pour tolérer une photo un peu penchée) révèle les rayures
 * verticales ; s'il ressort aussi sur les lignes, ce sont des carreaux. Sinon : uni texturé.
 */
async function guessPattern(source: string): Promise<string> {
  const N = 256;
  const BAND = 32;
  const px = await sharp(source).greyscale().resize(N, N, { fit: "fill" }).raw().toBuffer();
  const peak = (columns: boolean) => {
    const peaks: number[] = [];
    for (let b = 0; b + BAND <= N; b += BAND) {
      const p = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        let s = 0;
        for (let k = b; k < b + BAND; k++) s += columns ? px[k * N + i] : px[i * N + k];
        p[i] = s / BAND;
      }
      // Écart à la moyenne glissante sur 21 px : l'éclairage inégal de la photo ne compte pas.
      const d: number[] = [];
      for (let i = 10; i < N - 10; i++) {
        let m = 0;
        for (let k = i - 10; k <= i + 10; k++) m += p[k];
        d.push(Math.abs(p[i] - m / 21));
      }
      d.sort((x, y) => x - y);
      peaks.push(d[Math.floor(d.length * 0.98)]);
    }
    peaks.sort((x, y) => x - y);
    return peaks[peaks.length >> 1];
  };
  const col = peak(true);
  const row = peak(false);
  if (col >= 12 && col >= 2.2 * row) return "rayure_fine";
  if (Math.min(col, row) >= 24 || (Math.max(col, row) >= 30 && Math.min(col, row) >= 10)) return "carreaux";
  return "uni_texture";
}

async function importComplementFabrics(dir: string) {
  const csv = path.join(dir, "catalogue-tissus-complement.csv");
  if (!existsSync(csv)) {
    console.log("Tissus du complément : catalogue-tissus-complement.csv absent, partie sautée.");
    return;
  }
  mkdirSync(path.join(OUT, "mini"), { recursive: true });
  const rows = readCsv(csv);
  const references = rows.map((r) => r.ref_fournisseur);

  const books = new Map<string, string>();
  for (const [code, book] of Object.entries(COMPLEMENT_BOOKS)) {
    const saved = await db.book.upsert({ where: { name: book.name }, update: {}, create: book });
    books.set(code, saved.id);
  }

  // Après les tissus déjà au catalogue : livre LT, puis livre SS, dans l'ordre du CSV.
  const last = await db.fabric.aggregate({
    where: { OR: [{ reference: null }, { reference: { notIn: references } }] },
    _max: { sortOrder: true },
  });
  const start = (last._max.sortOrder ?? 0) + 1;
  const order = (livre: string) => (livre === "SS" ? 1 : 0);
  rows.sort((a, b) => order(a.livre) - order(b.livre));
  const freeSlug = await fabricSlugs();

  let created = 0;
  let updated = 0;
  const missing: string[] = [];
  for (const [i, row] of rows.entries()) {
    const reference = row.ref_fournisseur;
    if (!reference) continue;
    const livre = row.livre === "SS" ? "SS" : "LT";
    const existing = await db.fabric.findUnique({ where: { reference } });
    const slug = existing?.slug ?? freeSlug(row.nom_site || `${row.couleur} ${reference.slice(0, 2)}`);

    const source = sourceFile(dir, row.fichier);
    if (source) await writeTexture(source, slug, 1);
    else missing.push(reference);
    const image = source ? `/images/tissus/${slug}.webp` : (existing?.image ?? null);
    const technical = { slug, image, gamme: gammeOf(livre, reference), bookId: books.get(livre), sortOrder: start + i };

    if (existing) {
      await db.fabric.update({ where: { reference }, data: { ...technical, colorName: existing.colorName ?? colorOf(row.couleur) } });
      updated++;
    } else {
      const color = hexOf(row.couleur_hex);
      const pattern = source ? await guessPattern(source) : "uni_texture";
      await db.fabric.create({
        data: {
          ...technical,
          reference,
          name: row.nom_site || reference,
          color,
          colorName: colorOf(row.couleur),
          pattern,
          family: patternKind(pattern) === "uni" ? "laine" : "motif",
          usage: livre === "SS" ? "chemise" : "costume",
          care: careOf(row.entretien ?? ""),
          online: false,
          ...notes(color, pattern),
        },
      });
      created++;
    }
  }
  console.log(`Tissus du complément : ${created} créés, ${updated} mis à jour, ${missing.length} sans image.`);
  if (missing.length) console.log(`  Images manquantes : ${missing.join(", ")}`);
  const hidden = await db.fabric.count({ where: { reference: { in: references }, online: false } });
  console.log(`  ${hidden} tissus des livres LT et SS sont masqués : à mettre en ligne dans /gestion/tissus.`);
}

/**
 * Repère le bouton posé sur son carton : écart de chaque point à la couleur du bord (seuil d'Otsu, pour
 * laisser de côté l'ombre portée), cadre des points retenus, puis disque plein de même surface. Un bouton
 * coupé par le bord du cadre garde son plus grand diamètre visible. Renvoie null si le résultat n'est pas
 * plausible.
 */
async function locateButton(source: string): Promise<{ cx: number; cy: number; d: number } | null> {
  const { width = 300, height = 300 } = await sharp(source).metadata();
  const N = 150;
  const data = await sharp(source).removeAlpha().resize(N, N, { fit: "fill" }).blur(1).raw().toBuffer();
  const at = (x: number, y: number) => {
    const i = (y * N + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const ring: number[][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 3 || y < 3 || x >= N - 3 || y >= N - 3) ring.push(at(x, y));
  const median = (values: number[]) => values.slice().sort((p, q) => p - q)[values.length >> 1];
  const bg = [0, 1, 2].map((c) => median(ring.map((p) => p[c])));
  const dist = (p: number[]) => Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]);

  const ringDist = ring.map(dist).sort((a, b) => a - b);
  const hist = new Array<number>(256).fill(0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hist[Math.min(255, Math.round(dist(at(x, y))))]++;
  let total = 0;
  for (let t = 0; t < 256; t++) total += t * hist[t];
  let wB = 0;
  let sB = 0;
  let best = 0;
  let otsu = 0;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    const wF = N * N - wB;
    if (!wB) continue;
    if (!wF) break;
    sB += t * hist[t];
    const between = wB * wF * (sB / wB - (total - sB) / wF) ** 2;
    if (between > best) (best = between), (otsu = t);
  }
  const threshold = Math.max(22, ringDist[Math.floor(ringDist.length * 0.6)] * 2.5, Math.min(otsu, 60));

  const mask = new Uint8Array(N * N);
  const cols = new Array<number>(N).fill(0);
  const rows = new Array<number>(N).fill(0);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (dist(at(x, y)) > threshold) (mask[y * N + x] = 1), cols[x]++, rows[y]++;
    }
  }
  const span = (counts: number[]): [number, number] => {
    const limit = Math.max(3, Math.max(...counts) * 0.15);
    const a = counts.findIndex((v) => v >= limit);
    const b = N - 1 - [...counts].reverse().findIndex((v) => v >= limit);
    return [a, b];
  };
  const [x0, x1] = span(cols);
  const [y0, y1] = span(rows);
  if (x0 < 0 || y0 < 0) return null;
  const clipX = [x0 <= 1, x1 >= N - 2];
  const clipY = [y0 <= 1, y1 >= N - 2];
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  let d = Math.max(w, h);
  const centre = (a: number, b: number, clip: boolean[]) =>
    clip[0] && clip[1] ? N / 2 : clip[0] ? b + 1 - d / 2 : clip[1] ? a + d / 2 : (a + b + 1) / 2;
  let cx = centre(x0, x1, clipX);
  let cy = centre(y0, y1, clipY);
  const free = !clipX[0] && !clipX[1] && !clipY[0] && !clipY[1];
  if (d < N * 0.4 || d > N * 1.15 || (free && Math.max(w, h) / Math.min(w, h) > 1.3)) return null;

  if (free) {
    // Bouton entier dans le cadre : chaque ligne est remplie entre son premier et son dernier point.
    let area = 0;
    let sx = 0;
    let sy = 0;
    for (let y = y0; y <= y1; y++) {
      let a = -1;
      let b = -1;
      for (let x = x0; x <= x1; x++) if (mask[y * N + x]) (a = a < 0 ? x : a), (b = x);
      if (a < 0) continue;
      const n = b - a + 1;
      area += n;
      sx += (n * (a + b + 1)) / 2;
      sy += n * (y + 0.5);
    }
    d = 2 * Math.sqrt(area / Math.PI);
    cx = sx / area;
    cy = sy / area;
  }
  // Un léger retrait efface le liseré du carton autour du disque.
  const found = { cx: (cx * width) / N, cy: (cy * height) / N, d: ((d * width) / N) * 0.97 };
  const overflow = Math.max(found.d / 2 - found.cx, found.d / 2 - found.cy, found.cx + found.d / 2 - width, found.cy + found.d / 2 - height);
  return overflow > found.d * 0.1 ? null : found;
}

/**
 * Disque du bouton sur fond transparent, en WebP : 160 px et vignette 64 px. Si le bouton n'est pas
 * repéré, recadrage centré sur 80 % du cadre. Renvoie false dans ce cas, pour le signaler.
 */
async function writeButton(source: string, slug: string): Promise<boolean> {
  const { width = 300, height = 300 } = await sharp(source).metadata();
  const found = await locateButton(source);
  const { cx, cy, d } = found ?? { cx: width / 2, cy: height / 2, d: Math.min(width, height) * 0.8 };
  const side = Math.max(8, Math.round(d));
  const left = Math.round(cx - side / 2);
  const top = Math.round(cy - side / 2);
  // Bouton un peu coupé par le cadre : les bords sont prolongés avant le recadrage.
  const pad = {
    top: Math.max(0, -top),
    left: Math.max(0, -left),
    bottom: Math.max(0, top + side - height),
    right: Math.max(0, left + side - width),
  };
  const padded = await sharp(source).removeAlpha().extend({ ...pad, extendWith: "copy" }).toBuffer();
  const square = await sharp(padded).extract({ left: left + pad.left, top: top + pad.top, width: side, height: side }).toBuffer();
  for (const [size, file] of [
    [160, path.join(BUTTONS_OUT, `${slug}.webp`)],
    [64, path.join(BUTTONS_OUT, "mini", `${slug}.webp`)],
  ] as const) {
    const r = size / 2;
    const disc = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r - 0.5}" fill="#fff"/></svg>`);
    await sharp(await sharp(square).resize(size, size).toBuffer())
      .ensureAlpha()
      .composite([{ input: disc, blend: "dest-in" }])
      .webp({ quality: 85, alphaQuality: 90 })
      .toFile(file);
  }
  return found !== null;
}

/** Clé de BUTTON_CATEGORIES pour un libellé du CSV (« Corne véritable » → "corne"). */
function buttonCategory(label: string): string {
  const found = Object.entries(BUTTON_CATEGORIES).find(([, l]) => l.toLowerCase() === label.trim().toLowerCase());
  return found?.[0] ?? "costume-manteau";
}

async function importButtons(dir: string) {
  const csv = path.join(dir, "catalogue-boutons.csv");
  if (!existsSync(csv)) {
    console.log("Boutons : catalogue-boutons.csv absent, partie sautée.");
    return;
  }
  mkdirSync(path.join(BUTTONS_OUT, "mini"), { recursive: true });
  const slugs = new Set((await db.button.findMany({ select: { slug: true } })).map((b) => b.slug));
  const freeSlug = (name: string) => {
    const base = slugify(name) || "bouton";
    let slug = base;
    for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
    slugs.add(slug);
    return slug;
  };

  let created = 0;
  let updated = 0;
  const missing: string[] = [];
  const recentred: string[] = [];
  for (const [i, row] of readCsv(csv).entries()) {
    const reference = row.ref_fournisseur;
    if (!reference) continue;
    const existing = await db.button.findUnique({ where: { reference } });
    const slug = existing?.slug ?? freeSlug(row.nom_site || `bouton ${row.couleur}`);

    const source = sourceFile(dir, row.fichier);
    if (source) {
      if (!(await writeButton(source, slug))) recentred.push(reference);
    } else missing.push(reference);
    const image = source ? `/images/boutons/${slug}.webp` : (existing?.image ?? null);
    const category = buttonCategory(row.categorie);

    if (existing) {
      await db.button.update({ where: { reference }, data: { image, category, colorName: existing.colorName ?? colorOf(row.couleur) } });
      updated++;
    } else {
      await db.button.create({
        data: {
          reference,
          slug,
          name: row.nom_site || `Bouton ${row.couleur}`.trim(),
          category,
          colorName: colorOf(row.couleur),
          color: hexOf(row.couleur_hex),
          image,
          online: false,
          sortOrder: i,
        },
      });
      created++;
    }
  }
  console.log(`Boutons : ${created} créés, ${updated} mis à jour, ${missing.length} sans image.`);
  if (missing.length) console.log(`  Images manquantes : ${missing.join(", ")}`);
  if (recentred.length) console.log(`  Bouton non repéré sur la photo, recadrage centré : ${recentred.join(", ")}`);
  const hidden = await db.button.count({ where: { online: false } });
  console.log(`  ${hidden} boutons sont masqués : à mettre en ligne dans /gestion/boutons.`);
}

async function main() {
  await importFabrics();
  await importStyles();
  const dir = complementDir();
  await importComplementFabrics(dir);
  await importButtons(dir);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
    await db.$disconnect();
  });
