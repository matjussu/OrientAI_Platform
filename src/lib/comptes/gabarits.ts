/**
 * Textes des e-mails indispensables (étude v2, section 4, tableau des e-mails, marqués « sans case »). Sobres : le contenu légal des pages et le mailing
 * restent hors de ce lot. Chaque texte reste à relire par Matteo avec l'avis juridique, qui porte sur la lettre au parent (étude v2, 3.3).
 */
import type { Courriel } from "./courriel"
import { LIEN_PARCOURSUP, type RappelDate } from "./rappels-dates"

const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const pied = "Clairière, l'orientation après le bac."
const html = (titre: string, corps: string[]) =>
  `<!doctype html><html lang="fr"><body style="margin:0;padding:24px;background:#F4F1E8;color:#14352A;font-family:Arial,sans-serif;font-size:16px;line-height:1.5">` +
  `<p style="font-size:20px;font-weight:700;margin:0 0 16px">${echapper(titre)}</p>` +
  corps.map((c) => `<p style="margin:0 0 12px">${c}</p>`).join("") +
  `<p style="margin:24px 0 0;color:#4A5C50;font-size:14px">${echapper(pied)}</p></body></html>`

const message = (a: string, genre: string, sujet: string, lignes: string[], corpsHtml?: string[]): Courriel => ({
  a: a.toLowerCase(),
  genre,
  sujet,
  texte: [...lignes, "", pied].join("\n"),
  html: html(sujet, corpsHtml ?? lignes.map(echapper)),
})

export const courrielCode = (a: string, code: string) =>
  message(a, "code", `${code} est votre code Clairière`, [`Votre code : ${code}`, "Il reste valable 5 minutes. Si vous n'avez rien demandé, ignorez ce message."],
    [`Votre code : <strong style="font-size:24px;letter-spacing:4px">${echapper(code)}</strong>`, "Il reste valable 5 minutes. Si vous n'avez rien demandé, ignorez ce message."])

export const courrielCodeNouvelleAdresse = (a: string, code: string) =>
  message(a, "changement_adresse_code", `${code} confirme votre nouvelle adresse`, [`Votre code : ${code}`, "Il confirme le changement d'adresse de votre compte Clairière. Il reste valable 5 minutes."],
    [`Votre code : <strong style="font-size:24px;letter-spacing:4px">${echapper(code)}</strong>`, "Il confirme le changement d'adresse de votre compte Clairière. Il reste valable 5 minutes."])

export const courrielAncienneAdresse = (a: string) =>
  message(a, "changement_adresse_avis", "L'adresse de votre compte a changé", ["L'adresse e-mail de votre compte Clairière vient de changer.", "Si ce n'est pas vous, répondez à ce message."])

export const courrielSuppression = (a: string) =>
  message(a, "suppression", "Votre compte est supprimé", ["Votre compte Clairière est supprimé. Vos données sont effacées de nos serveurs, et de nos sauvegardes sous 7 jours."])

export const courrielParentSuppression = (a: string) =>
  message(a, "suppression_parent", "Un compte Clairière a été supprimé", ["Le compte Clairière pour lequel vous aviez réglé un accès vient d'être supprimé, et l'abonnement est résilié."])

export const courrielDroitOuvert = (a: string, offre: string) =>
  message(a, "droit_ouvert", "Votre accès est ouvert", [`Votre accès ${offre} est ouvert : vous pouvez poser vos questions à Claire.`])

export const courrielResiliation = (a: string, finLe: string | null) =>
  message(a, "resiliation", "Votre résiliation est confirmée", [finLe ? `Votre abonnement prendra fin le ${finLe}. Vos conversations restent disponibles.` : "Votre abonnement est résilié. Vos conversations restent disponibles."])

export const courrielFinAcces = (a: string) =>
  message(a, "fin_acces", "Votre accès est arrivé à son terme", ["Votre accès premium est arrivé à son terme. Vous gardez tout le site et 5 questions par semaine."])

export const courrielRefusRenouvellement = (a: string, parentPaie = false) =>
  message(a, "renouvellement_refuse", parentPaie ? "Le renouvellement n'est pas passé" : "Votre paiement n'est pas passé", [
    parentPaie
      ? "Le renouvellement de votre abonnement a échoué. Vous gardez l'accès pendant les relances. La personne qui paie en est prévenue."
      : "Le renouvellement de votre abonnement a échoué. Vous gardez l'accès pendant les relances. Vous pouvez changer de carte dans Mon compte.",
  ])

// Le parent n'a pas de compte : il agit par le lien de son e-mail de confirmation. Son jeton n'existe qu'en haché, il ne peut pas être recopié ici.
export const courrielParentRefus = (a: string) =>
  message(a, "parent_renouvellement_refuse", "Votre paiement sur Clairière n'est pas passé", ["Le renouvellement de l'abonnement a échoué sur votre carte. L'accès reste ouvert pendant les relances.", "Pour changer de carte ou résilier, utilisez le lien de votre e-mail de confirmation."])

export const courrielParentResiliation = (a: string, finLe: string) =>
  message(a, "parent_resiliation", "Résiliation de l'abonnement Clairière", [`L'abonnement que vous payez prendra fin le ${finLe}. Aucun nouveau débit n'aura lieu.`])

export const courrielParentFin = (a: string) =>
  message(a, "parent_fin_acces", "L'abonnement Clairière a pris fin", ["L'abonnement que vous payiez a pris fin. Aucun nouveau débit n'aura lieu."])

export const courrielLienParent = (a: string, lien: string) =>
  message(a, "lien_parent", "Une demande d'accès à Clairière", ["Un élève vous demande de régler son accès à Clairière, un service d'orientation après le bac.", `Pour voir l'offre : ${lien}`, "Sans réponse, rien ne se passe : ce lien expire et rien n'est débité."],
    ["Un élève vous demande de régler son accès à Clairière, un service d'orientation après le bac.", `<a href="${echapper(lien)}" style="color:#127A49">Voir l'offre</a>`, "Sans réponse, rien ne se passe : ce lien expire et rien n'est débité."])

export const courrielParentConfirmation = (a: string, lienResiliation: string) =>
  message(a, "parent_confirmation", "Votre règlement est confirmé", ["Votre règlement est confirmé. Vous ne voyez jamais les conversations.", `Pour résilier : ${lienResiliation}`],
    ["Votre règlement est confirmé. Vous ne voyez jamais les conversations.", `<a href="${echapper(lienResiliation)}" style="color:#127A49">Résilier</a>`])

export const courrielAvantEffacement = (a: string, le: string) =>
  message(a, "avant_effacement", "Votre compte sera bientôt effacé", [`Sans connexion d'ici le ${le}, votre compte Clairière et vos données seront effacés, comme prévu après 12 mois sans connexion.`, "Pour le garder, il suffit de vous connecter."])

/** Reçoit l'adresse, un rappel de la liste et le lien, rien d'autre : aucun contenu de conversation ne peut y arriver. Le texte de la désinscription reste à relire avec l'avis juridique. */
export const courrielRappel = (a: string, r: RappelDate, lienDesinscription: string) =>
  message(
    a,
    "rappel_date",
    r.sujet,
    [...r.lignes, `Parcoursup : ${LIEN_PARCOURSUP}`, "Vous recevez ce message parce que vous avez accepté les notifications par e-mail.", `Ne plus les recevoir : ${lienDesinscription}`],
    [
      ...r.lignes.map(echapper),
      `<a href="${echapper(LIEN_PARCOURSUP)}" style="color:#127A49">Ouvrir Parcoursup</a>`,
      `<span style="font-size:14px;color:#4A5C50">Vous recevez ce message parce que vous avez accepté les notifications par e-mail. <a href="${echapper(lienDesinscription)}" style="color:#127A49">Ne plus les recevoir</a></span>`,
    ],
  )

export const courrielAlerteMatteo =(a: string, sujet: string, texte: string) => message(a, "alerte", `Clairière : ${sujet}`, [texte])
