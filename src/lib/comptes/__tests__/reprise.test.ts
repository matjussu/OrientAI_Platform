// @vitest-environment node
/**
 * Contrat de reprise, 6.1 (docs/reponse-retrouvee/CONTRACT.md, ordre 2026-11-16-1105) : une question ne reste jamais comptée sans que sa
 * réponse ait pu être retrouvée. Vecteurs I1 à I7 (CONTRACT-vecteurs.json, section `introuvables`) sur le vrai PostgreSQL.
 * Leviers : `introuvable_sans_rendu` (I4 ne rend plus rien), `texte_jamais_note` (l'avis ne range plus `texte_envoye`).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { base } from "../base"
import { solderAvis, solderIntrouvable } from "../compteur"
import { creerBaseDeTest } from "./base-test"

const V = JSON.parse(readFileSync(join(process.cwd(), "docs/reponse-retrouvee/CONTRACT-vecteurs.json"), "utf8"))
const ACTION: Record<string, string> = { rien: "rien", solder_en_panne: "panne", rendre_la_question: "rendue" }
const SUJET = "sujet-reprise-test"
const FENETRE = "2026-11-14T05:00:00Z"

let supprimer: () => Promise<void>
beforeAll(async () => {
  ;({ supprimer } = await creerBaseDeTest())
  process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
})
afterAll(async () => {
  delete process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES
  delete process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE
  await supprimer()
})
beforeEach(() => {
  process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "on"
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})

const utilises = async () => Number((await base().query("SELECT utilises FROM quotas WHERE sujet = $1 AND fenetre = $2", [SUJET, FENETRE])).rows[0]?.utilises ?? 0)

/** Une ligne de tour dans l'état du vecteur, avec la question réservée au quota (utilises = 1). */
async function poserTour(id: string, ligne: Record<string, unknown> | null) {
  await base().query("DELETE FROM quotas")
  await base().query("INSERT INTO quotas (sujet, fenetre, utilises) VALUES ($1, $2, 1)", [SUJET, FENETRE])
  if (!ligne) return
  await base().query(
    `INSERT INTO tours (tour_id, sujet, tour_cle, classe, mode, etat, jour, fenetre, reserve_commercial, commercial, texte_envoye, rendue_introuvable_le)
     VALUES ($1, $2, $1, 'gratuit', 'complet', $3, '2026-11-16', $4, $5, $6, $7, $8)`,
    [id, SUJET, ligne.etat, FENETRE, ligne.etat === "reserve" || ligne.etat === "lance", ligne.commercial ?? null, ligne.texte_envoye ?? false, ligne.rendue_introuvable_le ?? null],
  )
}

describe("réponse introuvable : la question est rendue (6.1)", () => {
  it("le fichier porte les 7 vecteurs", () => expect(V.introuvables).toHaveLength(7))

  for (const v of V.introuvables) {
    it(v.nom, async () => {
      const id = `tour-${v.nom.split(" ")[0]}-${Math.random().toString(36).slice(2, 8)}`
      await poserTour(id, v.ligne)
      expect(await solderIntrouvable(id)).toBe(ACTION[v.attendu.action])
      const rendue = ACTION[v.attendu.action] !== "rien"
      expect(await utilises()).toBe(rendue ? 0 : 1)
      // Une seule fois par tour : la deuxième reprise introuvable ne rend plus rien.
      expect(await solderIntrouvable(id)).toBe("rien")
      expect(await utilises()).toBe(rendue ? 0 : 1)
    })
  }

  it("reprise fermée : rien n'est lu ni écrit", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "off"
    await poserTour("tour-ferme-0001", { etat: "solde", commercial: 1, texte_envoye: false })
    expect(await solderIntrouvable("tour-ferme-0001")).toBe("rien")
    expect(await utilises()).toBe(1)
  })

  it("levier introuvable_sans_rendu : I4 ne rend plus la question", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "introuvable_sans_rendu"
    const i4 = V.introuvables.find((v: { nom: string }) => v.nom.startsWith("I4"))
    await poserTour("tour-levier-i4", i4.ligne)
    expect(await solderIntrouvable("tour-levier-i4")).toBe("rien")
    expect(await utilises()).toBe(1)
  })
})

describe("l'avis range texte_envoye (6.1)", () => {
  const avis = (id: string, texte: boolean) => ({ tour_id: id, fin: "normale" as const, court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: texte, cout_usd: 0.1 })
  const texte = async (id: string) => (await base().query("SELECT texte_envoye FROM tours WHERE tour_id = $1", [id])).rows[0].texte_envoye

  it("vrai quand la trame de la réponse est partie, faux sinon", async () => {
    await poserTour("tour-avis-lu", { etat: "lance" })
    expect(await solderAvis(avis("tour-avis-lu", true))).toBe("solde")
    expect(await texte("tour-avis-lu")).toBe(true)
    await poserTour("tour-avis-parti", { etat: "lance" })
    expect(await solderAvis(avis("tour-avis-parti", false))).toBe("solde")
    expect(await texte("tour-avis-parti")).toBe(false)
  })

  it("levier texte_jamais_note : le texte lu reste faux, et I5 deviendrait rendu à tort", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "texte_jamais_note"
    await poserTour("tour-avis-levier", { etat: "lance" })
    await solderAvis(avis("tour-avis-levier", true))
    expect(await texte("tour-avis-levier")).toBe(false)
  })
})
