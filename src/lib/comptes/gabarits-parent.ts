/**
 * E-mails au parent (écran 13.5). Textes de l'atelier, à relire avec l'avis juridique, qui porte sur cette lettre (étude v2, section 3.3).
 * La phrase « Elle ne sert qu'à cette demande » de l'atelier est fausse au mois (reçu, résiliation) : on écrit « et à son suivi », comme l'écran verrouillé.
 */
import type { Courriel } from "./courriel"
import { echapper, habiller, URL_SITE } from "./gabarit-v3"
import { blocDemarrage, PHRASE_CONDITIONS_JOINTES } from "./demarrage"
import { souscrireA } from "./offres"
import type { Offre } from "./stripe"

/** Le site, pour le parent qui ne connaît pas Clairière (Matteo 14763) : une ligne sous le bouton. */
const SITE = { texte: "clairiere.eu", url: URL_SITE }

const enveloppe = (a: string, genre: string, sujet: string, lignes: string[], lien: { texte: string; url: string }, decouvrir = false, mention?: string): Courriel => ({
  a: a.toLowerCase(),
  genre,
  sujet,
  texte: [...lignes, "", `${lien.texte} : ${lien.url}`, ...(decouvrir ? [`Découvrir Clairière : ${SITE.url}`] : []), ...(mention ? ["", mention] : [])].join("\n"),
  // Forme V3 (gabarit-v3.ts), sans titre ni pied : la lettre au parent n'en avait pas.
  html: habiller(
    {
      blocs: [
        ...lignes.map((l) => ({ p: echapper(l) })),
        { bouton: lien.texte, url: lien.url },
        ...(decouvrir ? [{ p: `Découvrir Clairière : <a href="${echapper(SITE.url)}" style="color:#127A49">${echapper(SITE.texte)}</a>` }] : []),
        // La confirmation de la case (pièce B), en petit et en gris, sous le bouton (Matteo 14894).
        ...(mention ? [{ mention: echapper(mention) }] : []),
      ],
    },
    sujet,
  ),
})

export function courrielLienParent(a: string, prenom: string | null, offre: Offre, url: string): Courriel {
  const nom = prenom?.trim() || "Votre enfant"
  const min = prenom?.trim() || "votre enfant"
  return enveloppe(
    a,
    "lien_parent",
    `${nom} voudrait souscrire à Clairière`, // objet validé par Matteo (14776)
    [
      "Bonjour,",
      `${nom} utilise Clairière, une application d'aide à l'orientation, et voudrait souscrire ${souscrireA(offre)}.`,
      `À partir de 18 ans on paie seul. Avant, ce paiement passe par un parent. Rien n'est débité sans votre décision. Si vous ne faites rien, ${min} garde l'accès gratuit.`,
      `Vous recevez cet e-mail parce que ${min} a saisi votre adresse. Elle ne sert qu'à cette demande et à son suivi.`,
    ],
    { texte: "Voir l'offre et décider", url },
    true,
  )
}

/** `demarrage` : la case cochée par le parent au paiement (pièce B), confirmée ici avec sa date et son heure (voir `blocDemarrage`). */
export function courrielParentAConfirme(a: string, prenom: string | null, urlResilier: string, demarrage?: { date: string; heure: string }): Courriel {
  const min = prenom?.trim() || "votre enfant"
  const bloc = [demarrage ? blocDemarrage(`l'accès de ${min}`, demarrage, "depuis la page du bouton ci-dessous") : null, PHRASE_CONDITIONS_JOINTES].filter(Boolean).join(" ")
  return enveloppe(
    a,
    "parent_confirmation",
    "Votre paiement sur Clairière",
    [
      "Bonjour,",
      "Merci pour votre achat et votre soutien !",
      `L'offre de ${min} est active. Votre reçu arrive à part.`,
      `Les conversations de ${min} restent privées : vous n'y avez pas accès.`,
      "Vous pouvez résilier à tout moment, sans créer de compte, avec le bouton ci-dessous.",
    ],
    { texte: "Résilier", url: urlResilier },
    false,
    bloc,
  )
}
