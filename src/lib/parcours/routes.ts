/**
 * Adresses du parcours. La machine vient de l'atelier et pense en étapes ; le site, en adresses : ce fichier est le seul
 * à connaître les deux. Pas de `/onboarding` : next.config.ts le redirige vers l'accueil (étude v2, section 3.2).
 */
/** L'offre choisie avant le paiement ou la demande au parent (sessionStorage) : lue par ParcoursRoute, posée aussi par « Changer d'adresse » de Mon compte. */
export const CLE_CHOIX_OFFRE = "clairiere_choix_offre"

export const CHEMINS: Record<string, string> = {
  courriel: "/inscription",
  code: "/inscription/code",
  naissance: "/bienvenue/naissance",
  classe: "/bienvenue/classe",
  filiere: "/bienvenue/filiere",
  prenom: "/bienvenue/prenom",
  refus: "/bienvenue/refus",
  bienvenue: "/offres",
  mineur: "/offres/parent",
  envoye: "/offres/parent/envoye",
  paiement: "/paiement",
  merci: "/paiement/merci",
  activation: "/paiement/activation",
  deja: "/paiement/deja",
}

const ETAPES = new Map(Object.entries(CHEMINS).map(([etape, chemin]) => [chemin, etape]))
ETAPES.set("/connexion", "courriel")
ETAPES.set("/connexion/code", "code")

export const etapeDuChemin = (chemin: string) => ETAPES.get(chemin.replace(/\/$/, "") || "/")
export const modeDuChemin = (chemin: string) => (chemin.startsWith("/connexion") ? "connecter" : "inscrire")

export function cheminDeLEtape(etape: string, mode: string) {
  if (mode === "connecter" && etape === "courriel") return "/connexion"
  if (mode === "connecter" && etape === "code") return "/connexion/code"
  return CHEMINS[etape]
}

/** Seule une adresse interne du site sert de retour : sinon, un lien piégé renverrait ailleurs après la connexion. */
export function retourSur(valeur: string | null | undefined) {
  if (!valeur || !valeur.startsWith("/") || valeur.startsWith("//") || valeur.includes("\\")) return "/"
  return valeur
}

/** La date saisie (JJMMAAAA) au format du contrat, section 6 : AAAA-MM-JJ. */
export const dateIso = (d: string) => `${d.slice(4)}-${d.slice(2, 4)}-${d.slice(0, 2)}`

/**
 * Entrée dans le parcours depuis le reste du site : un vrai chargement, pour que le document porte la politique qui autorise Stripe
 * (ROUTES_PAIEMENT, next.config.ts). Le texte de la barre est gardé pour le retour.
 */
export function entrerParcours(chemin: string, garde?: { retour: string; texte?: string }) {
  try {
    if (garde?.texte) sessionStorage.setItem(`clairiere_barre:${garde.retour}`, garde.texte)
  } catch {
    // Stockage refusé : le texte se perd, le parcours reste possible.
  }
  window.location.assign(chemin)
}

/** Le texte gardé pour cette adresse, une seule fois. */
export function reprendreTexte(retour: string): string {
  try {
    const cle = `clairiere_barre:${retour}`
    const t = sessionStorage.getItem(cle) ?? ""
    sessionStorage.removeItem(cle)
    return t
  } catch {
    return ""
  }
}
