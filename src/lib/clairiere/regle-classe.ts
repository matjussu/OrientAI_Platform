import { CLASSES } from "@/lib/comptes/listes"

/**
 * Ce que le site montre selon la classe : UN seul endroit (ordre 2026-12-02-0910, lot 1 « les écrans », point C8).
 * Avant lui, la même règle était recopiée en sept endroits (relevé du 02/12 sur 87107fd : echeances-classe.ts:25,
 * offres.ts:11, Machine.tsx:640, MachineCompte.tsx:19, Mur.tsx:104, rappels-dates.ts:24, envoi-memoire.ts:94). Les deux
 * derniers (rappels par e-mail, échéances envoyées au moteur) ne sont pas dans l'ordre et gardent leur propre règle.
 *
 * Décisions de Matteo (Telegram 16250 et 16261, 02/12), arbitrages de Jarvis (même ordre, 02/12) :
 * - Échéances : Seconde, Première, Terminale = Parcoursup ; Licence 3 et BUT = Mon Master (dates de 2026, celles de 2027
 *   ne sont pas publiées) ; toutes les autres classes = aucune campagne nationale (phrase vraie et renvoi).
 * - Frise de l'accueil : lycée seulement. Licence 3 et BUT : EN ATTENTE de Matteo (point C1 : les six dates Mon Master
 *   2026 sont passées, la frise ne dessine que l'avenir, dates.ts:81) ; d'ici là, comme une classe sans campagne.
 * - Pack : EN ATTENTE de Matteo (point C5 : Pack Mon Master pour Licence 3 et BUT seulement ?) ; d'ici là, le partage
 *   d'avant, Pack Parcoursup au lycée et Pack Mon Master à toute autre classe (décision du 05/11, ordre 2026-11-05-1915).
 * - Questions proposées : un profil par classe (questions-profil.ts porte les textes).
 */
export type Classe = (typeof CLASSES)[number]

/** Page Échéances. « aucune » : pas de calendrier national de candidature pour cette classe. */
export type Echeances = "parcoursup" | "monmaster" | "aucune"
export type Pack = "pack_parcoursup" | "pack_monmaster"
export type ProfilQuestions = "visiteur" | "lycee" | "premier_cycle" | "licence3" | "master" | "prepa"

export interface Regle {
  echeances: Echeances
  /** Frise « Vos dates » de l'accueil, et carte de la prochaine date au téléphone. Sans elle : les trois cartes à l'ordinateur, rien au téléphone. */
  frise: boolean
  /** Le pack proposé à cette classe ; null : Gratuit et Premium seulement. */
  pack: Pack | null
  questions: ProfilQuestions
}

const LYCEE: Regle = { echeances: "parcoursup", frise: true, pack: "pack_parcoursup", questions: "lycee" }

/** Record exhaustif : une classe ajoutée à listes.ts sans règle ne compile pas, et regle-classe.test.ts rougit. */
export const REGLES: Record<Classe, Regle> = {
  Seconde: LYCEE,
  Première: LYCEE,
  Terminale: LYCEE,
  BTS: { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "premier_cycle" },
  BUT: { echeances: "monmaster", frise: false, pack: "pack_monmaster", questions: "premier_cycle" },
  Prépa: { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "prepa" },
  "Licence 1": { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "premier_cycle" },
  "Licence 2": { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "premier_cycle" },
  "Licence 3": { echeances: "monmaster", frise: false, pack: "pack_monmaster", questions: "licence3" },
  "Master 1": { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "master" },
  "Master 2": { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "master" },
  Autre: { echeances: "aucune", frise: false, pack: "pack_monmaster", questions: "visiteur" },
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
