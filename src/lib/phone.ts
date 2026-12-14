// Numéros de téléphone des contacts : on les ramène au format international (+33612345678)
// pour dédoublonner et pour l'envoi des SMS.

/** "06 12 34 56 78", "+33 6 12…", "0033 6…" → "+33612345678" ; null si le numéro est illisible. */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let s = raw.replace(/[^\d+]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (/^0[1-9]\d{8}$/.test(s)) s = "+33" + s.slice(1); // numéro français à 10 chiffres
  if (/^33[1-9]\d{8}$/.test(s)) s = "+" + s; // 33 sans le +
  if (/^\+33 ?0/.test(s)) s = "+33" + s.slice(4); // +33 0 6… saisi par erreur
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}

/** Portable français (06, 07) : seuls ceux-là reçoivent les SMS. */
export function isFrenchMobile(phone: string | null | undefined): boolean {
  return !!phone && /^\+33[67]\d{8}$/.test(phone);
}

/** "+33612345678" → "06 12 34 56 78" pour l'affichage. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  if (/^\+33\d{9}$/.test(phone)) return ("0" + phone.slice(3)).replace(/(\d{2})(?=\d)/g, "$1 ");
  return phone;
}
