// @vitest-environment node
/**
 * Le code de la reprise sur une base SANS la migration 0015 (l'état de la prod avant l'allumage) : reprise fermée, rien ne casse ; l'avis se
 * solde comme avant. Témoin : reprise ouverte sur cette même base, l'écriture de `texte_envoye` échoue, preuve que la colonne manque bien
 * et que seul l'interrupteur protège (contrat de reprise, 6.1 : la migration se joue avant l'allumage).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { base } from "../base"
import { solderAvis, solderIntrouvable } from "../compteur"
import { creerBaseDeTest, DEFAIRE_0015, DEFAIRE_0016 } from "./base-test"

let supprimer: () => Promise<void>
beforeAll(async () => {
  ;({ supprimer } = await creerBaseDeTest())
  await base().query(DEFAIRE_0016)
  await base().query(DEFAIRE_0015)
  process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
})
afterAll(async () => {
  delete process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES
  delete process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE
  await supprimer()
})

const tour = (id: string) =>
  base().query("INSERT INTO tours (tour_id, sujet, tour_cle, classe, mode, etat, jour) VALUES ($1, 'sujet-sans-0015', $1, 'gratuit', 'complet', 'lance', '2026-11-16')", [id])
const avis = (id: string) => ({ tour_id: id, fin: "normale" as const, court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.1 })

describe("reprise sans la migration 0015", () => {
  it("témoin : la colonne manque bien", async () => {
    const { rows } = await base().query("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'tours' AND column_name = 'texte_envoye'")
    expect(rows[0].n).toBe(0)
  })

  it("reprise fermée : l'avis se solde comme avant, et la règle introuvable ne lit rien", async () => {
    delete process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE
    await tour("tour-sans-0015-a")
    expect(await solderAvis(avis("tour-sans-0015-a"))).toBe("solde")
    expect((await solderIntrouvable("tour-sans-0015-a", "conversation-sans-0015")).issue).toBe("rien")
  })

  it("témoin positif : reprise ouverte sur cette base, l'avis échoue (la migration doit précéder l'allumage)", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "on"
    await tour("tour-sans-0015-b")
    await expect(solderAvis(avis("tour-sans-0015-b"))).rejects.toThrow(/column "(texte_envoye|texte_livre_le)" does not exist/)
  })
})
