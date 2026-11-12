/**
 * États de Réglages et Mon compte pour Panneaux (ordre 2026-11-11-1245) : une seule liste, lue par panneaux.capture.mjs,
 * panneaux.verif.mjs et panneaux.spec.mjs. La doublure de /api/v1/** rend le compte de l'état, les offres et l'état du
 * paiement (routes-paiement.ts : « parentok » si le parent a payé depuis moins de 7 jours, « attente » si son lien court).
 */

// La classe s'écrit comme l'écrit l'application (listes.ts, « Terminale ») : en minuscules, la liste Niveau d'étude
// afficherait Seconde (constat du prototype ; mesuré inatteignable par l'application, BACKLOG).
export const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "Terminale", voie: "Générale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
export const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null, relecture: false, relecture_montree: false }
export const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

const PREMIUM = moiDe({ offre: "mois" })
const MINEUR_PARENT = moiDe({ mineur: true, offre: "mois", payeur: "parent" })
const MINEUR_ATTENTE = moiDe({ mineur: true })

/** [nom, chemin, moi, geste, état du paiement]. Les sept de l'ordre, puis le bas des pages qui défilent. */
export const ETATS = [
  ["reglages-connecte", "/reglages", moiDe({})],
  ["reglages-sans-compte", "/reglages", VISITEUR],
  ["compte-gratuit", "/compte", moiDe({})],
  ["compte-premium", "/compte", PREMIUM],
  ["compte-pack-parcoursup", "/compte", moiDe({ offre: "pack", fin_le: "2027-09-09" })],
  ["compte-mineur-parent", "/compte", MINEUR_PARENT, null, "parentok"],
  ["compte-mineur-attente", "/compte", MINEUR_ATTENTE, null, "attente"],
  ["reglages-connecte-bas", "/reglages", moiDe({}), "bas"],
  ["compte-premium-bas", "/compte", PREMIUM, "bas"],
  ["compte-mineur-parent-bas", "/compte", MINEUR_PARENT, "bas", "parentok"],
  ["compte-mineur-attente-bas", "/compte", MINEUR_ATTENTE, "bas", "attente"],
]

export const TAILLES = [[1536, 695], [1920, 840], [390, 844]]

/** Doublure de l'API pour un état. */
export async function doubler(page, moi, etatPaiement) {
  const json = (r, c) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, moi)
    if (u === "/api/v1/offres") return json(r, OFFRES)
    // « attente » au format du serveur depuis l'ordre 2026-11-11-2130 : adresse masquée (masquerAdresse) et fin réelle du lien, 7 jours après l'horloge figée des captures.
    if (u === "/api/v1/paiement/etat") return json(r, etatPaiement === "attente" ? { etat: "attente", parent: "p•••@exemple.fr", expire_le: "2026-11-18T09:00:00.000Z" } : { etat: etatPaiement ?? "" })
    return json(r, { ok: true })
  })
}

/** Descend toutes les zones qui défilent, puis la fenêtre (Supprimer, À propos). */
export const descendre = (page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll("*")) {
      const cs = getComputedStyle(el)
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4) el.scrollTop = el.scrollHeight
    }
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
