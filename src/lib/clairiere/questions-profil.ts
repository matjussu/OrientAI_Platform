import { regleDe, type ProfilQuestions } from "./regle-classe"

/**
 * Les trois questions proposées sous le champ de l'accueil, et sa phrase grise, selon le profil (ordre 2026-12-02-0910,
 * point 3 ; textes de Matteo 16250 et 16261, arbitrages de Jarvis du 02/12 pour M1, M2 et Autre). Le profil vient de la
 * classe (regle-classe.ts) ; un visiteur, ou un compte dont la classe n'est pas connue, a celui du visiteur.
 *
 * Filière (règle proposée au temps 1, acceptée par Jarvis) : elle n'entre que dans la PREMIÈRE question, et seulement quand
 * elle donne une phrase naturelle. Après le bac, la « filière » du profil est un domaine large (DOMAINES, listes.ts:6), pas
 * une formation : « licence de droit » se dit, « licence de santé » ou « licence de lettres, langues » non. Au lycée, c'est
 * la voie, qui entre dans la deuxième question (« après un bac général »), celle que Matteo a écrite avec elle.
 * Écart signalé à Matteo : BTS et BUT disent « après mon BTS » et « après mon BUT » plutôt que « après mon diplôme ».
 */
export interface Questions {
  questions: readonly [string, string, string]
  exemple: string
}

const EX_BAC = "Ex. : quelles formations après mon bac ?"
const EX_LICENCE = "Ex. : quels masters après ma licence ?"

/** « une licence de droit » : seulement les domaines qui donnent un nom de licence naturel. */
const LICENCE_DU_DOMAINE: Record<string, string> = {
  Droit: "une licence de droit",
  "Économie, gestion": "une licence d'économie-gestion",
  "Sciences humaines": "une licence de sciences humaines",
  Arts: "une licence d'arts",
  "Sciences et techno": "une licence scientifique",
}

/** « un bac général » selon la voie du lycée (VOIES_SECONDE et VOIES_LYCEE, listes.ts:4-5) ; voie inconnue : « mon bac ». */
const BAC_DE_LA_VOIE: Record<string, string> = {
  Générale: "un bac général",
  Technologique: "un bac technologique",
  Professionnelle: "un bac professionnel",
  "Générale et technologique": "un bac général ou technologique",
}

const VISITEUR: Questions = {
  questions: ["Licence ou BUT : quelle différence ?", "Comment marche Parcoursup ?", "Quels masters après une licence d'informatique ?"],
  exemple: EX_BAC,
}

const TEXTES: Record<ProfilQuestions, (classe: string, voie: string | null) => Questions> = {
  visiteur: () => VISITEUR,
  lycee: (_c, voie) => ({
    questions: [
      "Licence, BUT, BTS : quelles différences ?",
      `Que faire après ${BAC_DE_LA_VOIE[voie ?? ""] ?? "mon bac"} ?`,
      "Comment bien choisir mes vœux Parcoursup ?",
    ],
    exemple: EX_BAC,
  }),
  premier_cycle: (classe, voie) => {
    const apres = classe === "BTS" ? "mon BTS" : classe === "BUT" ? "mon BUT" : (LICENCE_DU_DOMAINE[voie ?? ""] ?? "mon diplôme")
    return {
      questions: [`Quelles poursuites d'études après ${apres} ?`, "Je veux me réorienter : comment faire ?", "Quelles aides pour le logement et la bourse ?"],
      exemple: EX_LICENCE,
    }
  },
  licence3: (_c, voie) => ({
    questions: [`Quels masters après ${LICENCE_DU_DOMAINE[voie ?? ""] ?? "ma licence"} ?`, "Quel taux d'accès pour ce master ?", "Master en alternance : comment ça marche ?"],
    exemple: EX_LICENCE,
  }),
  master: () => ({
    questions: ["Quels débouchés après mon master ?", "Je veux me réorienter : comment faire ?", "Quelles aides pour le logement et la bourse ?"],
    exemple: "Ex. : quels débouchés après mon master ?",
  }),
  prepa: () => ({
    questions: ["Quelles écoles après ma prépa ?", "Combien de places par concours ?", "Et si je veux quitter la prépa ?"],
    exemple: "Ex. : quelles écoles après ma prépa ?",
  }),
}

/** Les questions d'un élève : `moi` du serveur (useDroits). Null, non connecté ou classe inconnue : celles du visiteur. */
export function questionsDe(moi: { connecte: boolean; classe: string | null; voie: string | null } | null): Questions {
  if (!moi?.connecte) return VISITEUR
  const r = regleDe(moi.classe)
  return r ? TEXTES[r.questions](moi.classe ?? "", moi.voie) : VISITEUR
}
