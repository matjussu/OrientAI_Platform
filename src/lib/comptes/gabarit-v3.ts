/**
 * Habit V3 des e-mails, version B « Vallon » (ordre 2026-11-08-1420, choix de Matteo 14723 ; maquettes et rendus :
 * `_orientai-ref/emails-2026-11-08/`). Seule la forme vit ici : les textes restent dans `gabarits.ts` et `gabarits-parent.ts`,
 * et `courriels-v3.test.ts` vérifie qu'aucun n'a changé.
 *
 * HTML d'e-mail : tableaux de présentation, styles en ligne, une seule image (l'en-tête) en https absolu avec un alt lisible sur
 * le vert si les images sont bloquées. Couleurs : celles de `base-v3.css`, recopiées (un e-mail ne lit pas de feuille de style).
 * Sombre : `color-scheme` et un bloc `@media (prefers-color-scheme: dark)`, lus par Apple Mail ; Gmail l'ignore et inverse les
 * couleurs lui-même. L'en-tête est une image opaque pour que le logo garde son fond dans les deux cas.
 */

/**
 * La signature, en un seul endroit : le pied des e-mails de `gabarits.ts`. Décision de Matteo (14767, option C) : « L'équipe Clairière »
 * remplace « Clairière, l'orientation après le bac. ». Les lettres au parent et l'alerte interne restent sans pied (DECISIONS-TEXTES.md).
 */
export const SIGNATURE = "L'équipe Clairière"

export const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/**
 * Adresse publique des images des e-mails, en un seul endroit, et un seul préfixe pour toutes : `/clairiere/courriel/`.
 * Contrôle anti-robots de Vercel, mesures du 08/11 : clairiere.eu rend 429 à `/icon.png` pour curl, même avec un user-agent de
 * proxy d'images Gmail (protection gérée en « challenge » depuis le 11/05, pare-feu lu par Jarvis). Mais le VRAI proxy de Gmail
 * passe : `https://clairiere.eu/icon.png`, mise dans un mail de test (ordre 2026-11-08-1420, test 1/3), s'affiche dans Gmail iOS
 * (capture vue par Jarvis, 08/11 vers 15h47 UTC). Aucune règle de pare-feu à ajouter. Un autre client (Outlook, Apple Mail sans
 * proxy) n'est pas mesuré : s'il est bloqué, l'alt « Clairière » prend le relais sur le vert.
 */
export const IMAGES_COURRIEL = "https://clairiere.eu/clairiere/courriel"

/** Le site, en un seul endroit : « Découvrir Clairière » (lettres au parent) et « Demander à Claire » (rappels). L'accueil est l'endroit où l'on pose une question (« Nouvelle question » y mène, BarreLaterale.tsx). */
export const URL_SITE = "https://clairiere.eu"

const C = { vert: "#127A49", encre: "#14352A", encre2: "#4A5C50", blanc: "#FFFEFA", creme: "#FBF9F3", socle: "#CFE0D3", soleil: "#F6C445" }
const POLICE = "'Atkinson Hyperlegible Next',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"

/** Les blocs d'un e-mail, dans l'ordre où ils se lisent. Le HTML d'un paragraphe ou d'une mention est déjà échappé par l'appelant. */
export type Bloc =
  | { p: string }
  | { code: string; libelle?: string }
  | { bouton: string; url: string }
  | { mention: string }

export interface Habit {
  /** Titre de la carte : le sujet, comme avant (gabarits.ts). Absent des lettres au parent, qui n'en avaient pas. */
  titre?: string
  blocs: Bloc[]
  /** Pied sous la carte, en texte brut. Absent des lettres au parent, qui n'en avaient pas. */
  pied?: string
}

const SOMBRE =
  ".s-page{background:#0F1F18!important}" +
  ".s-carte{background:#14352A!important;box-shadow:0 4px 0 #0B2A20!important}" +
  ".s-t{color:#FFFEFA!important}.s-t2{color:#CFEBD9!important}" +
  ".s-code{background:#0B2A20!important;border-color:#2E8C5B!important}" +
  ".s-bouton{background:#0B2A20!important;border-color:#2E8C5B!important}" +
  ".s-lien{color:#7FD6A4!important}.s-pied{color:#9FBFAE!important}"

function bloc(b: Bloc): string {
  if ("code" in b)
    // Le code est un seul nœud de texte : un appui long sur iPhone le sélectionne entier, un collage rend les chiffres sans espace.
    // Le retrait à gauche compense l'espacement des lettres, ajouté aussi après le dernier chiffre.
    return (
      (b.libelle ? `<p class="s-t2" style="margin:0 0 8px;font-size:15px;line-height:20px;color:${C.encre2}">${echapper(b.libelle)}</p>` : "") +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr>` +
      `<td class="s-code" align="center" bgcolor="${C.encre}" style="background:${C.encre};border:1px solid ${C.encre};border-radius:18px;padding:18px 8px 16px;box-shadow:0 4px 0 ${C.soleil}">` +
      `<span style="font-family:${POLICE};font-size:42px;line-height:46px;font-weight:700;letter-spacing:10px;padding-left:10px;font-variant-numeric:tabular-nums;color:${C.blanc};-webkit-user-select:all;user-select:all;white-space:nowrap">${echapper(b.code)}</span>` +
      `</td></tr></table>`
    )
  if ("bouton" in b)
    return (
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px"><tr>` +
      `<td class="s-bouton" bgcolor="${C.encre}" style="background:${C.encre};border:1px solid ${C.encre};border-radius:12px;box-shadow:0 3px 0 ${C.soleil}">` +
      `<a href="${echapper(b.url)}" style="display:inline-block;padding:13px 20px;font-family:${POLICE};font-size:16px;line-height:20px;font-weight:700;color:${C.blanc};text-decoration:none">${echapper(b.bouton)}</a>` +
      `</td></tr></table>`
    )
  if ("mention" in b) return `<p class="s-t2" style="margin:8px 0 0;font-size:14px;line-height:20px;color:${C.encre2}">${b.mention}</p>`
  return `<p class="s-t" style="margin:0 0 14px;font-size:16px;line-height:24px;color:${C.encre}">${b.p}</p>`
}

/** Un lien dans une mention (désinscription) : soulignement et couleur du vert, éclairci en sombre. */
export const lienMention = (texte: string, url: string) => `<a class="s-lien" href="${echapper(url)}" style="color:${C.vert};text-decoration:underline">${echapper(texte)}</a>`

export function habiller(h: Habit, sujet: string): string {
  const titre = h.titre
    ? `<p class="s-t" style="margin:0 0 20px;font-size:24px;line-height:28px;font-weight:700;letter-spacing:-0.5px;color:${C.encre}">${echapper(h.titre)}</p>`
    : ""
  const pied = h.pied
    ? `<tr><td class="s-pied" align="center" style="padding:18px 8px 0;font-family:${POLICE};font-size:13px;line-height:18px;color:${C.encre2}">${echapper(h.pied)}</td></tr>`
    : ""
  return (
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${echapper(sujet)}</title>` +
    `<style>:root{color-scheme:light dark;supported-color-schemes:light dark}@media (prefers-color-scheme:dark){${SOMBRE}}</style></head>` +
    `<body class="s-page" style="margin:0;padding:0;background:${C.creme};-webkit-text-size-adjust:100%">` +
    `<table role="presentation" class="s-page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.creme}" style="background:${C.creme}"><tr><td align="center" style="padding:16px 12px 24px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;width:100%">` +
    `<tr><td bgcolor="${C.vert}" style="background:${C.vert};border-radius:22px 22px 0 0;overflow:hidden;line-height:0;font-size:0">` +
    `<img src="${IMAGES_COURRIEL}/entete-vallon.png" width="480" alt="Clairière" style="display:block;width:100%;max-width:480px;height:auto;border:0;border-radius:22px 22px 0 0;color:${C.blanc};font-family:${POLICE};font-size:22px;font-weight:700;line-height:60px;text-indent:24px"></td></tr>` +
    `<tr><td class="s-carte" bgcolor="${C.blanc}" style="background:${C.blanc};border-radius:0 0 22px 22px;padding:26px 24px 14px;box-shadow:0 4px 0 ${C.socle};font-family:${POLICE};color:${C.encre}">` +
    titre +
    h.blocs.map(bloc).join("") +
    `</td></tr>` +
    pied +
    `</table></td></tr></table></body></html>`
  )
}

/**
 * Forme sobre, hors V3, pour l'alerte interne à Matteo (Matteo 14765) : ni en-tête illustré ni signature, le problème en titre. Toujours
 * un HTML d'e-mail lisible sans image ; le texte arrive déjà échappé.
 */
export function habillerSobre(titre: string, paragraphes: string[]): string {
  return (
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${echapper(titre)}</title></head>` +
    `<body style="margin:0;padding:20px 16px;background:${C.blanc};color:${C.encre};font-family:${POLICE};font-size:16px;line-height:24px">` +
    `<p style="margin:0 0 14px;font-size:20px;line-height:26px;font-weight:700">${echapper(titre)}</p>` +
    paragraphes.map((p) => `<p style="margin:0 0 12px">${p}</p>`).join("") +
    `</body></html>`
  )
}
