/**
 * Textes des e-mails indispensables (étude v2, section 4, tableau des e-mails, marqués « sans case »). Sobres : le contenu légal des pages et le mailing
 * restent hors de ce lot. Chaque texte reste à relire par Matteo avec l'avis juridique, qui porte sur la lettre au parent (étude v2, 3.3).
 */
import type { Courriel } from "./courriel"
import { echapper, habiller, habillerSobre, lienMention, SIGNATURE, URL_SITE, type Bloc } from "./gabarit-v3"
import { blocDemarrage, PHRASE_CONDITIONS_JOINTES } from "./demarrage"
import { NOM_OFFRE, votreOffre } from "./offres"
import { LIEN_PARCOURSUP, type RappelDate } from "./rappels-dates"
import type { Offre } from "./stripe"

// La forme (version B « Vallon ») vit dans gabarit-v3.ts ; ici, les textes seuls. Sans blocs, chaque ligne devient un paragraphe.
// Le titre de la carte est l'objet, sauf quand la passe des textes du 08/11 en a décidé un autre (`titre`).
const message = (a: string, genre: string, sujet: string, lignes: string[], blocs?: Bloc[], titre = sujet): Courriel => ({
  a: a.toLowerCase(),
  genre,
  sujet,
  texte: [...lignes, "", SIGNATURE].join("\n"),
  html: habiller({ titre, blocs: blocs ?? lignes.map((l) => ({ p: echapper(l) })), pied: SIGNATURE }, sujet),
})

export const courrielCode = (a: string, code: string) =>
  message(a, "code", `${code} est votre code Clairière`, [`Votre code : ${code}`, "Il reste valable 5 minutes. Si vous n'avez rien demandé, ignorez ce message."],
    [{ code }, { p: echapper("Il reste valable 5 minutes. Si vous n'avez rien demandé, ignorez ce message.") }], "Votre code pour Clairière")

export const courrielCodeNouvelleAdresse = (a: string, code: string) =>
  message(a, "changement_adresse_code", `${code} confirme votre nouvelle adresse`, [`Votre code : ${code}`, "Il confirme le changement d'adresse de votre compte Clairière. Il reste valable 5 minutes."],
    [{ code }, { p: echapper("Il confirme le changement d'adresse de votre compte Clairière. Il reste valable 5 minutes.") }], "Confirmez votre nouvelle adresse")

export const courrielAncienneAdresse = (a: string) =>
  message(a, "changement_adresse_avis", "L'adresse de votre compte a changé", ["L'adresse e-mail de votre compte Clairière vient de changer.", "Si ce n'est pas vous, répondez à ce message."])

export const courrielSuppression = (a: string) =>
  message(a, "suppression", "Votre compte est supprimé", ["Votre compte Clairière est supprimé. Vos données sont effacées de nos serveurs, et de nos sauvegardes sous 7 jours."])

export const courrielParentSuppression = (a: string) =>
  message(a, "suppression_parent", "Un compte Clairière a été supprimé", ["Le compte Clairière pour lequel vous aviez souscrit un accès vient d'être supprimé, et l'abonnement est résilié."])

// Accès ouvert par Matteo (console ou outil), jamais un achat : pas de remerciement ici (Matteo 14757). « ouvert » devient « disponible » (14759).
export const courrielDroitOuvert = (a: string, offre: Offre) =>
  message(a, "droit_ouvert", "Votre accès est disponible", [`${votreOffre(offre)} est disponible : vous pouvez poser vos questions à Claire.`])

/** Remerciement de l'élève qui paie lui-même (Matteo 14759). Déclencheur et garde d'unicité : `ouvrirDepuisSession`, paiement.ts. */
export const courrielMerciAchat = (a: string, offre: Offre, demarrage?: { date: string; heure: string }) => {
  const bloc = [demarrage ? blocDemarrage(offre === "mois" ? "votre abonnement" : "votre accès", demarrage, "depuis Mon compte") : null, PHRASE_CONDITIONS_JOINTES].filter(Boolean).join(" ")
  const lignes = ["Merci pour votre achat et votre soutien !", `${votreOffre(offre)} est disponible : vous pouvez poser vos questions à Claire.`, "Votre reçu arrive à part."]
  // Le bloc discret en dernier (Matteo 14896) : en mention dans le HTML (petit, gris), à la fin dans la version texte. Il dit la case si
  // elle a été cochée, et toujours la confirmation du contrat jointe (pièce C).
  return message(a, "merci_achat", "Merci pour votre achat", [...lignes, bloc], [...lignes.map((l) => ({ p: echapper(l) })), { mention: echapper(bloc) }])
}

export const courrielResiliation = (a: string, finLe: string | null) =>
  message(a, "resiliation", "Votre résiliation est confirmée", [finLe ? `Votre abonnement prendra fin le ${finLe}. Vous gardez ${NOM_OFFRE.mois} jusqu'à cette date, et vos conversations restent disponibles.` : "Votre abonnement est résilié. Vos conversations restent disponibles."])

// « 5 questions par semaine » : `quotaSemaine` (reglages.ts:11, défaut 5, CLAIRIERE_QUOTA_SEMAINE absente en prod le 08/11), appliqué aux comptes gratuits par compteur.ts:232.
export const courrielFinAcces = (a: string, offre: Offre) =>
  message(a, "fin_acces", "Votre accès est arrivé à son terme", [`${votreOffre(offre)} est arrivé à son terme. Vous gardez tout le site et 5 questions par semaine.`])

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

export const courrielAvantEffacement = (a: string, le: string) =>
  message(a, "avant_effacement", "Votre compte sera bientôt effacé", [`Sans connexion d'ici le ${le}, votre compte Clairière et vos données seront effacés, comme prévu après 12 mois sans connexion.`, "Pour le garder, il suffit de vous connecter avant cette date."])

/**
 * Reçoit l'adresse, un rappel de la liste et le lien, rien d'autre : aucun contenu de conversation ne peut y arriver. Le texte de la désinscription reste à relire avec l'avis juridique.
 * Groupe 4 de la passe des textes (Matteo 14770) : sous « Ouvrir Parcoursup », une invitation à demander à Claire, qui mène à l'accueil.
 */
const AIDE_CLAIRE = "Une question sur vos vœux ? Claire peut vous aider."
/**
 * Lot 7 de la mémoire (Matteo 15376, TEXTES-ELEVE-SITE 7) : le bouton ouvre l'accueil avec la question de ce rappel écrite d'avance. Le lien ne
 * porte que l'identifiant du rappel, jamais un texte ni rien de l'élève : la question vient de la liste fermée du site (rappels-dates.ts).
 */
const FAIRE_LE_POINT = "Faire le point avec Claire"
const lienFaireLePoint = (r: RappelDate) => `${URL_SITE}/?rappel=${encodeURIComponent(r.id)}`
export const courrielRappel = (a: string, r: RappelDate, lienDesinscription: string) =>
  message(
    a,
    "rappel_date",
    r.sujet,
    [...r.lignes, `Parcoursup : ${LIEN_PARCOURSUP}`, AIDE_CLAIRE, `${FAIRE_LE_POINT} : ${lienFaireLePoint(r)}`, "Vous recevez ce message parce que vous avez accepté les notifications par e-mail.", `Ne plus les recevoir : ${lienDesinscription}`],
    [
      ...r.lignes.map((l) => ({ p: echapper(l) })),
      { bouton: "Ouvrir Parcoursup", url: LIEN_PARCOURSUP },
      { p: echapper(AIDE_CLAIRE) },
      { bouton: FAIRE_LE_POINT, url: lienFaireLePoint(r) },
      { mention: `${echapper("Vous recevez ce message parce que vous avez accepté les notifications par e-mail.")} ${lienMention("Ne plus les recevoir", lienDesinscription)}` },
    ],
  )

/**
 * Accusé de réception de la rétractation (L221-21 al. 2, D221-5 dernier alinéa) : « le contenu de la déclaration de rétractation ainsi que
 * la date et l'heure de son envoi ». Un e-mail est un support durable s'il garde le texte tel qu'envoyé, ce que ne fait pas une page du site.
 * Texte de Claudette (ordre 2026-11-09-1455), à relire par Matteo et Jarvis.
 */
export const courrielAccuseRetractation = (a: string, d: { prenom: string; nom: string; contrat: string; email: string; date: string; heure: string }) => {
  const lignes = [
    `Nous avons bien reçu votre rétractation, envoyée le ${d.date} à ${d.heure} (heure de Paris).`,
    "Votre déclaration :",
    `Nom : ${d.nom}`,
    `Prénom : ${d.prenom}`,
    `Contrat : ${d.contrat}`,
    `Adresse pour cet accusé : ${d.email}`,
    "Le contrat s'arrête, et l'accès payant avec lui. Le remboursement part sur le moyen de paiement utilisé pour l'achat, au plus tard 14 jours après votre rétractation.",
  ]
  const fin = lignes.length - 1
  return message(a, "accuse_retractation", "Votre rétractation est bien reçue", lignes, [
    { p: echapper(lignes[0]) },
    { p: `<b>${echapper(lignes[1])}</b><br>${lignes.slice(2, fin).map(echapper).join("<br>")}` },
    { p: echapper(lignes[fin]) },
  ])
}

// Hors V3 (Matteo 14765) : ni en-tête illustré ni signature, le problème en titre.
export const courrielAlerteMatteo = (a: string, sujet: string, texte: string): Courriel => ({
  a: a.toLowerCase(),
  genre: "alerte",
  sujet: `Clairière : ${sujet}`,
  texte,
  html: habillerSobre(`Clairière : ${sujet}`, [echapper(texte)]),
})
