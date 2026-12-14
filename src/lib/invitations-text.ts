// Textes des invitations et compteur de SMS : sans accès à la base, utilisables dans le navigateur.

export const DEFAULT_SUBJECT = "E-G Création ouvre son nouveau site";

export const DEFAULT_EMAIL_BODY = `Bonjour {prenom},

E-G Création, votre tailleur rue de Ponthieu, ouvre son nouveau site.

Vous pouvez désormais y créer votre costume en 3D, parcourir nos tissus, trouver la coupe qui vous va en quelques questions et prendre rendez-vous en ligne, à l'atelier ou chez vous.

À l'approche des fêtes, c'est le bon moment pour préparer une tenue ou confier une retouche.

Au plaisir de vous recevoir,
Eric`;

export const DEFAULT_SMS = "E-G Création ouvre son nouveau site : créez votre costume en 3D et prenez rendez-vous sur egcreation.fr";

/** Remplace {prenom} ; sans prénom, « Bonjour {prenom}, » devient « Bonjour, ». */
export function fill(template: string, firstName: string | null): string {
  return template.replace(/ ?\{prenom\}/gi, firstName ? ` ${firstName}` : "");
}

/** Longueur d'un SMS : 160 caractères (153 par partie au-delà), 70 dès qu'un caractère sort de l'alphabet GSM. */
export function smsParts(text: string): { length: number; parts: number; unicode: boolean } {
  const gsm = /^[@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[~\]|€]*$/;
  const unicode = !gsm.test(text);
  const ext = unicode ? 0 : (text.match(/[\^{}\\[~\]|€]/g)?.length ?? 0);
  const length = text.length + ext;
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  return { length, parts: length <= single ? 1 : Math.ceil(length / multi), unicode };
}
