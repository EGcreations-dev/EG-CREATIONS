// Vérifie qu'aucune référence fournisseur n'est exposée au public.
//
//   npm run test:references            (serveur sur http://localhost:3000)
//   BASE_URL=https://... npm run test:references
//
// 1. Les pages et routes publiques ne contiennent aucune référence au format des fournisseurs.
// 2. Elles ne contiennent aucune des références enregistrées en base (tissus, styles, boutons).
// 3. Aucun fichier de public/ ne porte une référence dans son nom.
//
// Le serveur doit tourner : le test le lit, il ne le démarre pas. /atelier et /mon-espace ne s'affichent
// sans connexion qu'en mode démonstration (DEMO_MODE=true).
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { PrismaClient } from "@prisma/client";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const PUBLIC_DIR = path.join(process.cwd(), "public");

/** Formats de références connus : livres LT et SS, boutons, anciens livres (180-D2001). */
const REFERENCE_PATTERN = /\b(LT\d{2,3}-\d{3}|SS\d{2}-\d{2}|NJS\d+|CZJ\d+|NKM\d+|NKB\d+|NK1\d+|D1-\d+|\d{3}-[A-Z]\d{3,5})\b/;

const FRENCH_PAGES = ["/", "/conseil", "/atelier", "/mon-espace", "/mariage", "/retouches", "/cgv", "/confidentialite", "/mentions-legales"];
/** Le site anglais reprend chaque page sous /en. */
const PAGES = [...FRENCH_PAGES, ...FRENCH_PAGES.map((p) => (p === "/" ? "/en" : `/en${p}`))];
const FEEDS = ["/robots.txt", "/sitemap.xml", "/llms.txt", "/manifest.webmanifest"];

const db = new PrismaClient();
/** Réponses publiques lues : adresse, statut, texte. */
const responses = [];
/** Références non numériques de la base ; les références purement numériques (« 4331 ») sont écartées. */
let references = [];
let numericSkipped = 0;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Recherche d'une référence comme mot entier, sans tenir compte de la casse (un identifiant en minuscules compte aussi). */
const wordPattern = (ref) => new RegExp(`(?<![A-Za-z0-9])${escape(ref)}(?![A-Za-z0-9])`, "i");

async function read(url) {
  const res = await fetch(`${BASE_URL}${url}`, { redirect: "follow", headers: { accept: "text/html,*/*" } });
  const type = res.headers.get("content-type") ?? "";
  // Les images ne sont pas du texte : seule leur adresse finale compte.
  const text = /^(text\/|application\/(json|javascript|xml)|image\/svg)/.test(type) ? await res.text() : "";
  await res.body?.cancel().catch(() => {});
  responses.push({ url, finalUrl: res.url, status: res.status, text });
  return { status: res.status, text };
}

/** Fichiers JavaScript du navigateur cités par une page : une référence pourrait s'y glisser par erreur. */
function scriptsOf(html) {
  return [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((src) => src.startsWith("/_next/"));
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? [full, ...walk(full)] : [full];
  });
}

before(async () => {
  const [fabrics, styles, buttons, designs, onlineButtons] = await Promise.all([
    db.fabric.findMany({ where: { reference: { not: null } }, select: { reference: true } }),
    db.style.findMany({ select: { reference: true } }),
    db.button.findMany({ select: { reference: true } }),
    db.design.findMany({ where: { online: true, photoType: { not: null } }, select: { slug: true, updatedAt: true }, take: 3 }),
    db.button.findMany({ select: { slug: true, updatedAt: true }, orderBy: { online: "desc" }, take: 3 }),
  ]);
  const all = [...fabrics, ...styles, ...buttons].map((r) => r.reference.trim()).filter(Boolean);
  references = [...new Set(all.filter((r) => !/^\d+$/.test(r)))];
  numericSkipped = new Set(all.filter((r) => /^\d+$/.test(r))).size;

  const scripts = new Set();
  for (const page of PAGES) {
    const { text } = await read(page);
    for (const src of scriptsOf(text)) scripts.add(src);
  }
  for (const feed of FEEDS) await read(feed);
  // Routes d'API publiques en GET : photos des modèles et des boutons, par identifiant public.
  for (const d of designs) await read(`/api/modeles/${d.slug}/${d.updatedAt.getTime().toString(36)}`);
  for (const b of onlineButtons) await read(`/api/boutons/${b.slug}/${b.updatedAt.getTime().toString(36)}`);
  await read("/api/cron/rappels");
  for (const src of scripts) await read(src);
});

after(() => db.$disconnect());

describe("références fournisseur", () => {
  test("les pages publiques répondent", () => {
    for (const page of PAGES) {
      const res = responses.find((r) => r.url === page);
      assert.equal(res?.status, 200, `${page} répond ${res?.status}`);
      // Une page protégée renverrait vers la connexion : le test ne lirait pas la vraie page.
      assert.ok(!/\/auth\/login|\/gestion\/indisponible/.test(res.finalUrl), `${page} redirige vers ${res.finalUrl}`);
    }
  });

  test("aucune référence au format fournisseur dans les réponses publiques", (t) => {
    t.diagnostic(`${responses.length} réponses lues sur ${BASE_URL}`);
    for (const res of responses) {
      const found = res.text.match(REFERENCE_PATTERN) ?? res.finalUrl.match(REFERENCE_PATTERN);
      assert.equal(found, null, `${res.url} contient « ${found?.[0]} »`);
    }
  });

  test("aucune référence de la base dans les réponses publiques", (t) => {
    assert.ok(references.length > 0, "la base ne contient aucune référence fournisseur");
    t.diagnostic(`${references.length} références vérifiées ; ${numericSkipped} références purement numériques écartées (trop de faux positifs : prix, dates, tailles)`);
    for (const ref of references) {
      const pattern = wordPattern(ref);
      for (const res of responses) {
        assert.ok(!pattern.test(res.text) && !pattern.test(res.finalUrl), `${res.url} contient la référence ${ref}`);
      }
    }
  });

  test("aucun fichier de public/ ne porte une référence dans son nom", (t) => {
    const files = walk(PUBLIC_DIR).map((f) => path.relative(PUBLIC_DIR, f).replaceAll("\\", "/"));
    t.diagnostic(`${files.length} fichiers et dossiers sous public/`);
    const patterns = references.map(wordPattern);
    const formats = new RegExp(REFERENCE_PATTERN.source, "i");
    for (const file of files) {
      assert.ok(!formats.test(file), `public/${file} porte une référence au format fournisseur`);
      const hit = patterns.findIndex((p) => p.test(file));
      assert.equal(hit, -1, `public/${file} contient la référence ${references[hit]}`);
    }
  });
});
