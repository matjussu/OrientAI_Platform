import { CLASSES } from "@/lib/comptes/listes"

import { MENTION_REPORT } from "./monmaster-2026"

/**
 * Ce que le site montre selon la classe : UN seul endroit (ordre 2026-12-02-0910, lot 1 « les écrans », point C8).
 * Avant lui, la même règle était recopiée en sept endroits (relevé du 02/12 sur 87107fd : echeances-classe.ts:25,
 * offres.ts:11, Machine.tsx:640, MachineCompte.tsx:19, Mur.tsx:104, rappels-dates.ts:24, envoi-memoire.ts:94). Les deux
 * derniers (rappels par e-mail, échéances envoyées au moteur) ne sont pas dans l'ordre et gardent leur propre règle.
 *
 * Décisions de Matteo (Telegram 16250 et 16261, 02/12), arbitrages de Jarvis (même ordre, 02/12) :
 * - Échéances et frise de l'accueil, même règle : Seconde, Première, Terminale = Parcoursup ; Licence 3 et BUT = Mon Master,
 *   avec les dates de 2026 reportées sur 2027 (C1, option B, Matteo 16267 : les dates de 2026 sont toutes passées et le
 *   calendrier 2027 n'est pas publié) ; toutes les autres classes = aucune campagne nationale : pas de frise, les trois
 *   cartes, et sur la page Échéances une phrase vraie et un renvoi.
 * - Mention des dates reportées : un paramètre de la règle, ÉTEINT (Matteo 16271, 02/12 : « on a pas d'utilisateur pour le
 *   moment on fera les modifs au moment de l'annonce des dates mon master »). Backlog B809 : à relire avant toute ouverture.
 * - Pack : Pack Parcoursup au lycée, Pack Mon Master à toute autre classe, comme avant (C5, option B, Matteo 16267 ;
 *   partage du 05/11, ordre 2026-11-05-1915).
 * - Questions proposées : un profil par classe (questions-profil.ts porte les textes).
 */
export type Classe = (typeof CLASSES)[number]

/** Page Échéances. « aucune » : pas de calendrier national de candidature pour cette classe. */
export type Echeances = "parcoursup" | "monmaster" | "aucune"
export type Pack = "pack_parcoursup" | "pack_monmaster"
export type ProfilQuestions = "visiteur" | "lycee" | "premier_cycle" | "licence3" | "master" | "prepa"

export interface Regle {
  echeances: Echeances
  /** Frise « Vos dates » de l'accueil, et carte de la prochaine date au téléphone. null : les trois cartes à l'ordinateur, rien au téléphone. */
  frise: "parcoursup" | "monmaster" | null
  /** Dates reportées d'une autre année : le mot près de la frise et la phrase de la page Échéances ; null, aucune mention. */
  mention: { court: string; long: string } | null
  /** Le pack proposé à cette classe ; null : Gratuit et Premium seulement. */
  pack: Pack | null
  questions: ProfilQuestions
}

const LYCEE: Regle = { echeances: "parcoursup", frise: "parcoursup", mention: null, pack: "pack_parcoursup", questions: "lycee" }
/** Sans campagne nationale : ni frise ni mention, le Pack Mon Master comme toute classe hors lycée. */
const SANS = { echeances: "aucune", frise: null, mention: null, pack: "pack_monmaster" } as const
/**
 * Mon Master, dates de 2026 reportées sur 2027, affichées sans mention (Matteo 16271). Rallumer la mention partout (frise,
 * carte du téléphone, page Échéances) : `mention: MENTION_REPORT`.
 */
const MON_MASTER = { echeances: "monmaster", frise: "monmaster", mention: null, pack: "pack_monmaster" } as const
/** La mention prête, éteinte : gardée pour la rallumer d'une ligne (MON_MASTER). */
export const MENTION_DES_DATES_REPORTEES = MENTION_REPORT

/** Record exhaustif : une classe ajoutée à listes.ts sans règle ne compile pas, et regle-classe.test.ts rougit. */
export const REGLES: Record<Classe, Regle> = {
  Seconde: LYCEE,
  Première: LYCEE,
  Terminale: LYCEE,
  BTS: { ...SANS, questions: "premier_cycle" },
  BUT: { ...MON_MASTER, questions: "premier_cycle" },
  Prépa: { ...SANS, questions: "prepa" },
  "Licence 1": { ...SANS, questions: "premier_cycle" },
  "Licence 2": { ...SANS, questions: "premier_cycle" },
  "Licence 3": { ...MON_MASTER, questions: "licence3" },
  "Master 1": { ...SANS, questions: "master" },
  "Master 2": { ...SANS, questions: "master" },
  Autre: { ...SANS, questions: "visiteur" },
}

const forme = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, "")

/** La classe de la liste fermée, lue telle que le profil l'enregistre (« Licence 2 ») ou sous une forme d'adresse (« licence2 »). */
export function classeConnue(v: string | null | undefined): Classe | null {
  if (!v) return null
  return CLASSES.find((c) => forme(c) === forme(v)) ?? null
}

/** La règle d'une classe ; null si la classe est absente ou hors de la liste fermée : chaque écran garde alors son rendu d'avant. */
export function regleDe(v: string | null | undefined): Regle | null {
  const c = classeConnue(v)
  return c ? REGLES[c] : null
}

/** Page Échéances ; null (classe inconnue) : la page de Parcoursup, comme avant. */
export const echeancesDe = (v: string | null | undefined): Echeances | null => regleDe(v)?.echeances ?? null

/** Lycée au sens de l'offre : la classe se voit proposer le Pack Parcoursup. */
export const packParcoursup = (v: string | null | undefined) => regleDe(v)?.pack === "pack_parcoursup"
