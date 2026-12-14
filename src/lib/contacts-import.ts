// Lecture des carnets d'adresses exportés : CSV (Gmail, Outlook, tableur) et vCard (.vcf, iPhone, Android).
// Rien n'est enregistré ici : on renvoie une liste propre, dédoublonnée, que l'action enregistre.
import { z } from "zod";
import { normalizePhone } from "./phone";

export type ImportedContact = { name: string | null; firstName: string | null; email: string | null; phone: string | null };

const isEmail = (s: string) => z.email().safeParse(s).success;

function clean(c: { name?: string; firstName?: string; email?: string; phone?: string }): ImportedContact | null {
  const email = c.email?.trim().toLowerCase() || null;
  const phone = normalizePhone(c.phone);
  const validEmail = email && isEmail(email) ? email : null;
  if (!validEmail && !phone) return null;
  const name = c.name?.replace(/\s+/g, " ").trim().slice(0, 120) || null;
  const firstName = (c.firstName?.trim() || name?.split(" ")[0] || "").slice(0, 60) || null;
  return { name, firstName, email: validEmail, phone };
}

// ---------- CSV ----------

/** Découpe un CSV (séparateur , ou ;, guillemets doublés, retours à la ligne entre guillemets). */
export function parseCsv(text: string): string[][] {
  const firstLine = text.slice(0, text.indexOf("\n") === -1 ? undefined : text.indexOf("\n"));
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) row.push(cell), (cell = "");
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += ch;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim()));
}

const norm = (h: string) => h.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function contactsFromCsv(text: string): ImportedContact[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const head = rows[0].map(norm);
  const find = (test: (h: string) => boolean) => head.findIndex(test);
  const cols = {
    first: find((h) => /^(first name|given name|prenom|firstname)$/.test(h)),
    last: find((h) => /^(last name|family name|nom de famille|lastname|nom)$/.test(h)),
    full: find((h) => /^(name|display name|nom complet|full name|contact)$/.test(h)),
    // Gmail : "E-mail 1 - Value" ; Outlook : "E-mail Address" ; tableur : "Email", "Courriel"
    emails: head.map((h, i) => (/(e-?mail|courriel|messagerie)/.test(h) && !/type|label|display/.test(h) ? i : -1)).filter((i) => i >= 0),
    // Le portable d'abord, puis les autres numéros
    phones: [
      ...head.map((h, i) => (/(mobile|portable|cell)/.test(h) && !/type|label/.test(h) ? i : -1)),
      ...head.map((h, i) => (/(phone|telephone|tel\b|numero)/.test(h) && !/type|label|mobile|portable/.test(h) ? i : -1)),
    ].filter((i) => i >= 0),
  };
  const out: ImportedContact[] = [];
  for (const r of rows.slice(1)) {
    const at = (i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
    const first = at(cols.first);
    const name = at(cols.full) || [first, at(cols.last)].filter(Boolean).join(" ");
    // Gmail réunit plusieurs adresses dans une case : "a@x.fr ::: b@y.fr"
    const email =
      cols.emails.map(at).flatMap((v) => v.split(/\s*:::\s*|[,;\s]+/)).find((v) => isEmail(v.toLowerCase())) ??
      // Colonne non reconnue : on prend la première case qui ressemble à une adresse.
      r.map((v) => v.trim()).find((v) => v.includes("@") && isEmail(v.toLowerCase()));
    const phone = cols.phones.map(at).flatMap((v) => v.split(/\s*:::\s*/)).find((v) => normalizePhone(v));
    const c = clean({ name, firstName: first, email, phone });
    if (c) out.push(c);
  }
  return out;
}

// ---------- vCard ----------

function decodeQuotedPrintable(s: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "=" && /^[0-9A-F]{2}$/i.test(s.slice(i + 1, i + 3))) bytes.push(parseInt(s.slice(i + 1, i + 3), 16)), (i += 2);
    else bytes.push(s.charCodeAt(i));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

function contactsFromVcf(text: string): ImportedContact[] {
  // Lignes repliées : une ligne qui commence par une espace prolonge la précédente ; "=" final en quoted-printable.
  const unfolded = text.replace(/\r\n/g, "\n").replace(/=\n/g, "").replace(/\n[ \t]/g, "");
  const out: ImportedContact[] = [];
  for (const block of unfolded.split(/BEGIN:VCARD/i).slice(1)) {
    let name = "";
    let first = "";
    let email = "";
    const phones: { value: string; mobile: boolean }[] = [];
    for (const line of block.split("\n")) {
      const idx = line.indexOf(":");
      if (idx < 0) continue;
      const [prop, ...params] = line.slice(0, idx).split(";");
      let value = line.slice(idx + 1).trim();
      if (params.some((p) => /QUOTED-PRINTABLE/i.test(p))) value = decodeQuotedPrintable(value);
      value = value.replace(/\\,/g, ",").replace(/\\;/g, ";");
      const key = prop.replace(/^item\d+\./i, "").toUpperCase();
      if (key === "FN") name = value;
      else if (key === "N" && !first) first = value.split(";")[1] ?? "";
      else if (key === "EMAIL" && !email) email = value;
      else if (key === "TEL") phones.push({ value, mobile: params.some((p) => /CELL|MOBILE|IPHONE/i.test(p)) });
    }
    if (!name && first) name = first;
    const phone = (phones.find((p) => p.mobile && normalizePhone(p.value)) ?? phones.find((p) => normalizePhone(p.value)))?.value;
    const c = clean({ name, firstName: first, email, phone });
    if (c) out.push(c);
  }
  return out;
}

/** Contacts lus dans le fichier, dédoublonnés par e-mail puis par numéro. */
export function readContactsFile(fileName: string, raw: ArrayBuffer): ImportedContact[] {
  let text = new TextDecoder("utf-8").decode(raw);
  // Export Outlook ou Excel en Windows-1252 : caractères de remplacement → on relit dans ce codage.
  if (text.includes("�")) text = new TextDecoder("windows-1252").decode(raw);
  text = text.replace(/^﻿/, "");
  const list = /\.vcf$/i.test(fileName) || /^\s*BEGIN:VCARD/i.test(text) ? contactsFromVcf(text) : contactsFromCsv(text);
  const seen = new Set<string>();
  return list.filter((c) => {
    const keys = [c.email && `e:${c.email}`, c.phone && `p:${c.phone}`].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}
