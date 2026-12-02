/**
 * Mise en vente du Pack Mon Master (ordre 2026-12-02-0910, point 1), sur le vrai PostgreSQL et Stripe doublé à la frontière du SDK,
 * comme l5.test.ts. La migration 0016 pose la campagne ; le prix vient de Stripe par sa clé (geste de Matteo, hors code).
 * C5 (option B, Matteo 16267) : le pack reste proposé à toute classe hors lycée, sans refus par classe.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { finDeCampagne, offreDeLaClasse } from "../paiement"
import { CLES_PRIX, stripe } from "../stripe"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  url = b.url
  supprimer = b.supprimer
  monterEnv(url)
})
afterAll(async () => supprimer())
beforeEach(() => {
  monterEnv(url)
  process.env.STRIPE_SECRET_KEY = `sk_test_${"x".repeat(24)}`
  process.env.STRIPE_PUBLISHABLE_KEY = `pk_test_${"x".repeat(24)}`
})
afterEach(() => vi.restoreAllMocks())

const CATALOGUE = [
  { id: "price_mois2", lookup_key: CLES_PRIX.mois, unit_amount: 490, currency: "eur", active: true },
  { id: "price_pack2", lookup_key: CLES_PRIX.pack_parcoursup, unit_amount: 2000, currency: "eur", active: true },
  { id: "price_master", lookup_key: CLES_PRIX.pack_monmaster, unit_amount: 2000, currency: "eur", active: true },
]
const doublerCatalogue = () =>
  vi.spyOn(stripe().prices, "list").mockImplementation((async (p: { lookup_keys: string[]; active?: boolean }) => ({
    data: CATALOGUE.filter((x) => p.lookup_keys.includes(x.lookup_key) && (p.active === undefined || x.active === p.active)),
  })) as never)
const doublerSession = () =>
  vi.spyOn(stripe().checkout.sessions, "create").mockImplementation((async (p: { metadata: Record<string, string> }) => ({ id: "cs_test_master", client_secret: "cs_secret", metadata: p.metadata })) as never)

describe("Pack Mon Master en vente", () => {
  it("migration 0016 : fin d'accès au 30 août 2027, 23 h 59 à Paris", async () => {
    expect((await finDeCampagne("pack_monmaster"))?.toISOString()).toBe("2027-08-30T21:59:59.000Z")
    const { rows } = await base().query("SELECT fin_acces, fin_vente FROM campagnes WHERE pack = 'pack_monmaster'")
    expect(rows).toHaveLength(1)
    expect(rows[0].fin_vente.toISOString()).toBe("2027-08-30T21:59:59.000Z")
  })

  it("les offres servent le prix et la fin : plus rien à mettre entre crochets", async () => {
    doublerCatalogue()
    const r = await appeler("GET", "/v1/offres")
    expect(r.statut).toBe(200)
    expect(r.corps.prix.pack_monmaster).toBe("20 €")
    expect(r.corps.fin.pack_monmaster).toBe("2027-08-30T21:59:59.000Z")
  })

  it("toute classe hors lycée obtient une session du Pack Mon Master (C5, option B)", async () => {
    for (const classe of ["Licence 3", "Prépa", "Licence 1", "Autre"]) {
      const { cookie, id } = await inscrire("2000-03-14")
      await base().query("UPDATE profils SET classe = $2 WHERE compte_id = $1", [id, classe])
      doublerCatalogue()
      const creer = doublerSession()
      const r = await appeler("POST", "/v1/paiement/session", { offre: "pack" }, cookie)
      expect(r.statut, classe).toBe(200)
      const p = creer.mock.calls[0][0] as unknown as { line_items: { price: string }[]; metadata: Record<string, string> }
      expect(p.line_items).toEqual([{ price: "price_master", quantity: 1 }])
      expect(p.metadata.offre_stripe).toBe("pack_monmaster")
      vi.restoreAllMocks()
    }
  })

  it("le lycée garde le Pack Parcoursup", () => {
    expect(["Seconde", "Première", "Terminale"].map((c) => offreDeLaClasse("pack", c))).toEqual(["pack_parcoursup", "pack_parcoursup", "pack_parcoursup"])
  })
})
