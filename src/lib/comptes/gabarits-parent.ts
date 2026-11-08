/**
 * E-mails au parent (écran 13.5). Textes de l'atelier, à relire avec l'avis juridique, qui porte sur cette lettre (étude v2, section 3.3).
 * La phrase « Elle ne sert qu'à cette demande » de l'atelier est fausse au mois (reçu, résiliation) : on écrit « et à son suivi », comme l'écran verrouillé.
 */
import type { Courriel } from "./courriel"
import { echapper, habiller } from "./gabarit-v3"
import type { Offre } from "./stripe"

const NOMS: Record<Offre, string> = { mois: "Premium", pack_parcoursup: "le Pack Parcoursup", pack_monmaster: "le Pack Mon Master" }

const enveloppe = (a: string, genre: string, sujet: string, lignes: string[], lien: { texte: string; url: string }): Courriel => ({
  a: a.toLowerCase(),
  genre,
  sujet,
  texte: [...lignes, "", `${lien.texte} : ${lien.url}`].join("\n"),
  // Forme V3 (gabarit-v3.ts), sans titre ni pied : la lettre au parent n'en avait pas.
  html: habiller({ blocs: [...lignes.map((l) => ({ p: echapper(l) })), { bouton: lien.texte, url: lien.url }] }, sujet),
})

export function courrielLienParent(a: string, prenom: string | null, offre: Offre, url: string): Courriel {
  const nom = prenom?.trim() || "Votre enfant"
  const min = prenom?.trim() || "votre enfant"
  return enveloppe(
    a,
    "lien_parent",
    `${nom} a choisi une offre sur Clairière`,
    [
      "Bonjour,",
      `${nom} utilise Clairière, un service d'aide à l'orientation, et a choisi ${NOMS[offre]}.`,
      `À partir de 18 ans on paie seul. Avant, ce paiement passe par un parent. Rien n'est débité sans votre décision. Si vous ne faites rien, ${min} garde l'accès gratuit.`,
      `Vous recevez cet e-mail parce que ${min} a saisi votre adresse. Elle ne sert qu'à cette demande et à son suivi.`,
    ],
    { texte: "Voir l'offre et décider", url },
  )
}

export const courrielParentAConfirme = (a: string, urlResilier: string): Courriel =>
  enveloppe(a, "parent_confirmation", "Votre paiement sur Clairière", ["Bonjour,", "Merci : l'offre est active. Votre reçu arrive à part.", "Vous pouvez résilier à tout moment, sans compte, par ce lien."], { texte: "Résilier", url: urlResilier })
