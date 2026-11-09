/**
 * Un remboursement n'entraîne plus de débit. Vrai PostgreSQL, Stripe doublé à la frontière du SDK, événements `charge.refunded` réels
 * (sonde du 05/11, mode test, API 2026-10-28 : partiel, total, pack ; seuls les identifiants et le compte sont remplacés). Le test d'origine
 * inventait une charge sans `refunded`, le champ qui sépare le partiel du total.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { droitOuvert } from "../droits"
import { stripe } from "../stripe"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"
import REELS from "./stripe-remboursements-reels.json"

const SECRET = "whsec_test_clairiere"
const ALERTES = "matteo@exemple.test"

let supprimer: () => Promise<void>
let url: string
let suite = 0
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
  process.env.STRIPE_WEBHOOK_SECRET = SECRET
  process.env.CLAIRIERE_ALERTE_EMAIL = ALERTES
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_ALERTE_EMAIL
})

async function webhook(evenement: object) {
  const corps = JSON.stringify(evenement)
  const { paiement } = await import("../routes-paiement")
  return paiement.request("/webhooks/stripe", { method: "POST", body: corps, headers: { "stripe-signature": stripe().webhooks.generateTestHeaderString({ payload: corps, secret: SECRET }) } })
}
const evenement = (type: string, objet: object) => ({ id: `evt_r_${++suite}`, object: "event", type, data: { object: objet } })
const reel = (nom: keyof typeof REELS, objet: object) => {
  const e = JSON.parse(JSON.stringify(REELS[nom]))
  return { ...e, id: `evt_r_${++suite}`, data: { ...e.data, object: { ...e.data.object, ...objet } } }
}
const session = (id: string, o: { sub?: string; client?: string; offre?: string; compte: string }) => ({ id, object: "checkout.session", status: "complete", payment_status: "paid", subscription: o.sub ?? null, customer: o.client ?? null, metadata: { compte_id: o.compte, offre_stripe: o.offre ?? "mois" } })

async function abonne() {
  const { id, cookie, email } = await inscrire("2000-03-14")
  const sub = `sub_${id}`, client = `cus_${id}`, achat = evenement("checkout.session.completed", session(`cs_${id}`, { sub, client, compte: id }))
  await webhook(achat)
  expect((await droitOuvert(id))?.stripe_abonnement).toBe(sub)
  return { id, cookie, email, sub, client, achat }
}
const doublerAnnulation = () => vi.spyOn(stripe().subscriptions, "cancel").mockResolvedValue({} as never)
const alertes = async (sujet: string) => {
  const { courriels } = (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(ALERTES)}`)).corps as { courriels: { texte: string; sujet?: string }[] }
  return courriels.filter((m) => JSON.stringify(m).includes(sujet))
}
const motif = async (compte: string) => (await base().query<{ motif_fermeture: string | null }>("SELECT motif_fermeture FROM droits WHERE compte_id = $1 ORDER BY id DESC LIMIT 1", [compte])).rows[0]?.motif_fermeture
const retenu = async (id: string) => (await base().query("SELECT 1 FROM evenements_stripe WHERE id = $1", [id])).rows.length === 1
const refus = (code?: string) => Object.assign(new Error("refus de Stripe"), { code })

describe("remboursement total d'un abonnement", () => {
  it("ferme le droit et annule l'abonnement", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    const e = reel("total", { customer: a.client })
    expect((await webhook(e)).status).toBe(200)
    expect(await droitOuvert(a.id)).toBeNull()
    expect(await motif(a.id)).toBe("rembourse")
    expect(annuler).toHaveBeenCalledExactlyOnceWith(a.sub)
    expect(await retenu(e.id)).toBe(true)
  })

  it("le même événement rejoué n'annule pas deux fois, un second événement sur un abonnement déjà annulé passe", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    const e = reel("total", { customer: a.client })
    await webhook(e)
    await webhook(e)
    expect(annuler).toHaveBeenCalledTimes(1)
    annuler.mockRejectedValue(refus("resource_missing"))
    expect((await webhook(reel("total", { customer: a.client }))).status).toBe(200)
    expect(await alertes("remboursement-abonnement-actif")).toEqual([])
  })

  it("customer.subscription.deleted après coup ne casse rien : 200, droit fermé, motif gardé, pas d'e-mail de fin", async () => {
    const a = await abonne()
    doublerAnnulation()
    await webhook(reel("total", { customer: a.client }))
    expect((await webhook(evenement("customer.subscription.deleted", { id: a.sub }))).status).toBe(200)
    expect(await droitOuvert(a.id)).toBeNull()
    expect(await motif(a.id)).toBe("rembourse")
    const { courriels } = (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a.email)}`)).corps as { courriels: { genre: string }[] }
    expect(courriels.filter((m) => m.genre === "fin_acces")).toEqual([])
  })

  it("l'ancien abonnement remboursé n'atteint pas le droit d'un nouvel achat", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    await webhook(evenement("customer.subscription.deleted", { id: a.sub }))
    const nouveau = `sub_n_${a.id}`
    await webhook(evenement("checkout.session.completed", session(`cs_n_${a.id}`, { sub: nouveau, client: `cus_n_${a.id}`, compte: a.id })))
    expect((await droitOuvert(a.id))?.stripe_abonnement).toBe(nouveau)
    await webhook(reel("total", { customer: a.client }))
    await webhook(evenement("customer.subscription.deleted", { id: a.sub }))
    expect((await droitOuvert(a.id))?.stripe_abonnement).toBe(nouveau)
    expect(annuler).toHaveBeenCalledExactlyOnceWith(a.sub)
  })
})

describe("annulation en échec", () => {
  it.each([["panne", undefined], ["clé restreinte sans le droit", "secret_key_required"]])("%s : droit fermé, alerte, 500 pour que Stripe rejoue, et le rejeu annule", async (_nom, code) => {
    const a = await abonne()
    const annuler = vi.spyOn(stripe().subscriptions, "cancel").mockRejectedValueOnce(refus(code))
    const e = reel("total", { customer: a.client })
    expect((await webhook(e)).status).toBe(500)
    expect(await droitOuvert(a.id)).toBeNull()
    expect(await retenu(e.id)).toBe(false)
    expect((await alertes(a.sub)).length).toBe(1)

    annuler.mockResolvedValue({} as never)
    expect((await webhook(e)).status).toBe(200)
    expect(annuler).toHaveBeenCalledTimes(2)
    expect(await retenu(e.id)).toBe(true)
    expect(await droitOuvert(a.id)).toBeNull()
  })

  it("aucune relecture de la session payée ne rouvre le droit", async () => {
    const a = await abonne()
    vi.spyOn(stripe().subscriptions, "cancel").mockRejectedValue(refus())
    await webhook(reel("total", { customer: a.client }))
    expect((await webhook({ ...a.achat, id: `evt_r_${++suite}` })).status).toBe(200)
    expect(await droitOuvert(a.id)).toBeNull()
  })

  it("un élève remboursé garde un geste : supprimer son compte annule l'abonnement encore actif, et Stripe en panne ne l'efface pas", async () => {
    const a = await abonne()
    const annuler = vi.spyOn(stripe().subscriptions, "cancel").mockRejectedValue(refus())
    await webhook(reel("total", { customer: a.client }))
    annuler.mockClear()
    expect((await appeler("DELETE", "/v1/compte", undefined, a.cookie)).statut).toBeGreaterThanOrEqual(500)
    expect(annuler).toHaveBeenCalledWith(a.sub)
    expect((await base().query("SELECT 1 FROM comptes WHERE id = $1", [a.id])).rows.length).toBe(1)
    annuler.mockRejectedValue(refus("resource_missing"))
    expect((await appeler("DELETE", "/v1/compte", undefined, a.cookie)).statut).toBe(200)
  })
})

describe("décisions sur le partiel et le pack", () => {
  it("partiel : droit et abonnement gardés, Matteo prévenu", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    expect((await webhook(reel("partiel", { customer: a.client }))).status).toBe(200)
    expect(await droitOuvert(a.id)).not.toBeNull()
    expect(annuler).not.toHaveBeenCalled()
    expect((await alertes("remboursement-partiel")).length).toBeGreaterThan(0)
  })

  it("partiels cumulés jusqu'au total : Stripe finit par `refunded` vrai, l'abonnement est annulé", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    await webhook(reel("partiel", { customer: a.client }))
    await webhook(reel("total", { customer: a.client }))
    expect(await droitOuvert(a.id)).toBeNull()
    expect(annuler).toHaveBeenCalledExactlyOnceWith(a.sub)
  })

  it("pack : le total ferme le droit par les métadonnées, rien à annuler", async () => {
    const { id } = await inscrire("2000-03-14")
    const annuler = doublerAnnulation()
    await webhook(evenement("checkout.session.completed", session(`cs_p_${id}`, { compte: id, offre: "pack_parcoursup" })))
    expect((await droitOuvert(id))?.offre).toBe("pack")
    expect((await webhook(reel("pack", { metadata: { compte_id: id, offre_stripe: "pack_parcoursup" } }))).status).toBe(200)
    expect(await droitOuvert(id)).toBeNull()
    expect(annuler).not.toHaveBeenCalled()
  })

  it("aucun compte retrouvé : alerte, rien n'est perdu en silence", async () => {
    const annuler = doublerAnnulation()
    const charge = `ch_inconnu_${++suite}`
    expect((await webhook(reel("total", { id: charge, customer: "cus_inconnu" }))).status).toBe(200)
    expect(annuler).not.toHaveBeenCalled()
    expect((await alertes(charge)).length).toBe(1)
  })
})

/** Règle 9 : sous chaque levier, le dégât doit se produire. Si un de ces tests rougit, le contrôle d'au-dessus ne prouve plus rien. */
describe("falsification", () => {
  const saboter = (s: string) => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = s
  }
  it("remboursement_sans_annuler : droit fermé, l'abonnement continue", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    saboter("remboursement_sans_annuler")
    await webhook(reel("total", { customer: a.client }))
    expect(await droitOuvert(a.id)).toBeNull()
    expect(annuler).not.toHaveBeenCalled()
  })
  it("annulation_echec_muette : l'échec rend 200, aucune alerte, Stripe ne rejouera pas", async () => {
    const a = await abonne()
    vi.spyOn(stripe().subscriptions, "cancel").mockRejectedValue(refus())
    saboter("annulation_echec_muette")
    const e = reel("total", { customer: a.client })
    expect((await webhook(e)).status).toBe(200)
    expect(await retenu(e.id)).toBe(true)
    expect(await alertes(a.sub)).toEqual([])
  })
  it("partiel_ferme_droit : un partiel ferme le droit et annule", async () => {
    const a = await abonne()
    const annuler = doublerAnnulation()
    saboter("partiel_ferme_droit")
    await webhook(reel("partiel", { customer: a.client }))
    expect(await droitOuvert(a.id)).toBeNull()
    expect(annuler).toHaveBeenCalled()
  })
  it("fin_ferme_autre_droit : la fin de l'ancien abonnement ferme le droit du nouvel achat", async () => {
    const a = await abonne()
    await webhook(evenement("customer.subscription.deleted", { id: a.sub }))
    await webhook(evenement("checkout.session.completed", session(`cs_n_${a.id}`, { sub: `sub_n_${a.id}`, client: `cus_n_${a.id}`, compte: a.id })))
    saboter("fin_ferme_autre_droit")
    await webhook(evenement("customer.subscription.deleted", { id: a.sub }))
    expect(await droitOuvert(a.id)).toBeNull()
  })
  it("suppression_oublie_rembourse : le compte part, son abonnement n'est pas annulé", async () => {
    const a = await abonne()
    const annuler = vi.spyOn(stripe().subscriptions, "cancel").mockRejectedValue(refus())
    await webhook(reel("total", { customer: a.client }))
    annuler.mockClear()
    saboter("suppression_oublie_rembourse")
    expect((await appeler("DELETE", "/v1/compte", undefined, a.cookie)).statut).toBe(200)
    expect(annuler).not.toHaveBeenCalled()
  })
})
