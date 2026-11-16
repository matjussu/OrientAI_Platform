/**
 * Contrat de reprise (docs/reponse-retrouvee/CONTRACT.md, section 8) : ce que le site calcule déjà doit rendre exactement les
 * vecteurs produits par le moteur (gen_vecteurs_reprise.py). Sujet et tour_id : la reprise retrouve le tour par la même
 * dérivation que l'envoi. Billet : même octets que le générateur. Solde : la règle 4.3 du contrat comptes, telle quelle.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { signerBillet, sujetDe, tourIdDe } from "@/lib/comptes/billet"
import { solde } from "@/lib/comptes/compteur"

const V = JSON.parse(readFileSync(join(process.cwd(), "docs/reponse-retrouvee/CONTRACT-vecteurs.json"), "utf8"))
const trier = (o: Record<string, unknown>) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]))

describe("vecteurs du contrat de reprise", () => {
  it("le sujet et le tour_id dérivés par le site sont ceux des vecteurs", () => {
    const { entree, sujet, autre_entree, autre_sujet, tour_cle, tour_id } = V.identites
    expect(sujetDe(entree, V.secrets_de_test.sujet)).toBe(sujet)
    expect(sujetDe(autre_entree, V.secrets_de_test.sujet)).toBe(autre_sujet)
    expect(tourIdDe(sujet, tour_cle, V.secrets_de_test.sujet)).toBe(tour_id)
  })

  it("chaque billet des vecteurs est signé à l'octet par le signataire du site", () => {
    expect(V.billets.length).toBeGreaterThan(0)
    for (const b of V.billets) expect(signerBillet(trier(b.charge), V.secrets_de_test.billet), b.nom).toBe(b.billet)
  })

  it("le solde du site rend le solde attendu de chaque avis", () => {
    expect(V.avis.length).toBeGreaterThan(0)
    for (const a of V.avis) {
      const s = solde({ ...a.attendu_avis, court_circuit: false, erreur: null, secours: "aucun", sensible: false })
      expect(s, a.nom).toEqual(a.attendu_solde)
    }
  })
})
