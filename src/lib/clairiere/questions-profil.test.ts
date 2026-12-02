import { describe, expect, it } from "vitest"

import { CLASSES, voiesDe } from "@/lib/comptes/listes"

import { questionsDe } from "./questions-profil"

/** Toutes les classes, avec chaque voie ou domaine possible et sans voie : le tableau joint à la PR (ordre 2026-12-02-0910, point 3). */
function tableau(): string {
  const lignes = ["| Classe | Voie ou domaine | Question 1 | Question 2 | Question 3 | Phrase grise |", "|---|---|---|---|---|---|"]
  const v = questionsDe(null)
  lignes.push(`| (visiteur) | | ${v.questions.join(" | ")} | ${v.exemple} |`)
  for (const classe of CLASSES)
    for (const voie of [...voiesDe(classe), null]) {
      const q = questionsDe({ connecte: true, classe, voie })
      lignes.push(`| ${classe} | ${voie ?? "(aucune)"} | ${q.questions.join(" | ")} | ${q.exemple} |`)
    }
  return lignes.join("\n") + "\n"
}

describe("Questions proposées selon le profil", () => {
  it("tableau complet, classe par classe et voie par voie (relu par Matteo sur la PR)", async () => {
    await expect(tableau()).toMatchFileSnapshot("./__snapshots__/questions-profil.md")
  })

  it("visiteur, compte sans classe ou classe hors liste : les questions du visiteur", () => {
    const v = questionsDe(null)
    expect(questionsDe({ connecte: false, classe: "Terminale", voie: "Générale" })).toEqual(v)
    expect(questionsDe({ connecte: true, classe: null, voie: null })).toEqual(v)
    expect(questionsDe({ connecte: true, classe: "Doctorat", voie: null })).toEqual(v)
  })

  it("textes de Matteo, à la lettre, pour chaque profil", () => {
    expect(questionsDe(null)).toEqual({ questions: ["Licence ou BUT : quelle différence ?", "Comment marche Parcoursup ?", "Quels masters après une licence d'informatique ?"], exemple: "Ex. : quelles formations après mon bac ?" })
    expect(questionsDe({ connecte: true, classe: "Terminale", voie: "Technologique" }).questions[1]).toBe("Que faire après un bac technologique ?")
    expect(questionsDe({ connecte: true, classe: "Licence 3", voie: "Droit" }).questions[0]).toBe("Quels masters après une licence de droit ?")
    expect(questionsDe({ connecte: true, classe: "Licence 3", voie: "Santé" }).questions[0]).toBe("Quels masters après ma licence ?")
    expect(questionsDe({ connecte: true, classe: "Licence 1", voie: "Lettres, langues" }).questions[0]).toBe("Quelles poursuites d'études après mon diplôme ?")
    expect(questionsDe({ connecte: true, classe: "Prépa", voie: "Droit" }).questions[0]).toBe("Quelles écoles après ma prépa ?")
  })

  it("aucune phrase à trou ni question vide", () => {
    const tous = [questionsDe(null), ...CLASSES.flatMap((classe) => [...voiesDe(classe), null].map((voie) => questionsDe({ connecte: true, classe, voie })))]
    // Visiteur, Seconde (2 voies et sans voie), Première et Terminale (3 et sans), 9 classes du supérieur (8 domaines et sans).
    expect(tous).toHaveLength(1 + 3 + 4 + 4 + 9 * 9)
    for (const q of tous) for (const t of [...q.questions, q.exemple]) expect(t).toMatch(/^[^[\]]{8,}$/)
    expect(tous.flatMap((q) => [...q.questions, q.exemple]).join(" ")).not.toMatch(/undefined|null/)
  })
})
