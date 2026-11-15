/**
 * La relance (ordre 2026-11-14-1855, lot 7 ; Matteo 15376 ; PLAN-SITE v4, 10 ; RELANCES.md ; textes : TEXTES-ELEVE-SITE 7). Garanties : une
 * question par rappel, liste fermée, ses dates conformes au calendrier (`RAPPELS`) ; le lien de l'e-mail ne porte que l'identifiant du
 * rappel ; l'accueil lit la question dans la liste, jamais dans l'adresse, et un identifiant inconnu ne remplit rien.
 */
import { describe, expect, it } from "vitest"

import { questionDeLAdresse } from "@/components/clairiere/Accueil"

import { courrielRappel } from "../gabarits"
import { QUESTIONS_DES_RAPPELS, questionDuRappel, RAPPELS } from "../rappels-dates"

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
/** « 11 mars », « 1er avril » : la forme d'une date ISO dans une question. */
const enMots = (iso: string) => {
  const [, m, j] = iso.split("-").map(Number)
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]}`
}

describe("les questions écrites d'avance", () => {
  it("une par rappel, ni plus ni moins", () => {
    expect(Object.keys(QUESTIONS_DES_RAPPELS).sort()).toEqual(RAPPELS.map((r) => r.id).sort())
  })
  it("chaque date écrite dans une question est une date de son rappel (la date vient de RAPPELS, pas du texte)", () => {
    let vues = 0
    for (const r of RAPPELS) {
      const q = QUESTIONS_DES_RAPPELS[r.id]
      const dates = [...q.matchAll(/(1er|\d{1,2}) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)/g)].map((m) => m[0])
      for (const d of dates) expect([r.id, r.dates.map((x) => enMots(x.iso))]).toEqual([r.id, expect.arrayContaining([d])])
      vues += dates.length
    }
    // Une preuve sur zéro date ne prouverait rien (règle 9) : 7 des 8 questions en portent une.
    expect(vues).toBe(7)
  })
  it("un identifiant inconnu, ou un nom hérité d'un objet, ne rend rien", () => {
    expect([questionDuRappel("inconnu"), questionDuRappel("__proto__"), questionDuRappel("constructor"), questionDuRappel(null)]).toEqual([null, null, null, null])
  })
})

describe("l'e-mail et l'accueil", () => {
  it("le bouton dit « Faire le point avec Claire » et son lien ne porte que l'identifiant du rappel", () => {
    const r = RAPPELS.find((x) => x.id === "parcoursup-voeux-fin-2027")!
    const m = courrielRappel("lea@exemple.test", r, "https://clairiere.eu/desinscription?j=abc")
    const tout = JSON.stringify(m)
    expect(tout).toContain("Faire le point avec Claire")
    expect(tout).not.toContain("Demander à Claire")
    expect(tout).toContain("https://clairiere.eu/?rappel=parcoursup-voeux-fin-2027")
    expect(tout).not.toContain("?question=")
  })
  it("l'accueil : `?rappel=` remplit la question de la liste ; inconnu, rien ; `?question=` garde la priorité", () => {
    expect(questionDeLAdresse("?rappel=parcoursup-voeux-fin-2027")).toBe("Où en sont mes vœux avant le 11 mars ?")
    expect(questionDeLAdresse("?rappel=texte%20libre")).toBe("")
    expect(questionDeLAdresse("?question=Les%20BTS%20%C3%A0%20Lyon&rappel=parcoursup-voeux-fin-2027")).toBe("Les BTS à Lyon")
  })
})
