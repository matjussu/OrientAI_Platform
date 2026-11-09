/**
 * Rétractation en ligne (ordre 2026-11-09-1455, pièce A). Vrai PostgreSQL, Stripe doublé à la frontière du SDK. Les formes doublées
 * (facture relue avec ses paiements, remboursement rejoué par clé d'idempotence) sont celles de la sonde du 09/11 en mode test (API 2026-10-28) ;
 * l'événement de remboursement partiel est le réel capturé le 05/11 (stripe-remboursements-reels.json). Chaque garantie a son levier (règle 9).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { droitOuvert } from "../droits"
import { hacherJeton } from "../paiement"
import { finDuDelai, finirRetractations, montantARembourser } from "../retractation"
import type { Sabotage } from "../sabotage"
import { stripe } from "../stripe"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"
import REELS from "./stripe-remboursements-reels.json"

const SECRET = "whsec_test_clairiere"
const ALERTES = "matteo@exemple.test"
const JOUR = 86_400_000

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
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

async function webhook(evenement: object) {
  const corps = JSON.stringify(evenement)
  const { paiement } = await import("../routes-paiement")
  return paiement.request("/webhooks/stripe", { method: "POST", body: corps, headers: { "stripe-signature": stripe().webhooks.generateTestHeaderString({ payload: corps, secret: SECRET }) } })
}
const evenement = (type: string, objet: object) => ({ id: `evt_rt_${++suite}`, object: "event", type, data: { object: objet } })
const sessionPayee = (id: string, compte: string, o: { sub?: string | null; client?: string | null; offre?: string; payeur?: string; lien?: string } = {}) => ({
  id, object: "checkout.session", status: "complete", payment_status: "paid", subscription: o.sub ?? null, customer: o.client ?? null,
  metadata: { compte_id: compte, offre_stripe: o.offre ?? "mois", payeur: o.payeur ?? "eleve", ...(o.lien ? { lien_id: o.lien } : {}) },
})

/** Stripe de l'après-achat : la session mène à la facture, la facture au paiement (formes de la sonde du 09/11). */
function doublerStripe(paye = 490) {
  const s = stripe()
  return {
    session: vi.spyOn(s.checkout.sessions, "retrieve").mockImplementation((async (id: string) => ({ id, payment_intent: null, invoice: `in_${id}` })) as never),
    facture: vi.spyOn(s.invoices, "retrieve").mockImplementation((async (id: string) => ({ id, payments: { data: [{ payment: { type: "payment_intent", payment_intent: `pi_${id}` } }] } })) as never),
    paiement: vi.spyOn(s.paymentIntents, "retrieve").mockImplementation((async (id: string) => ({ id, amount_received: paye })) as never),
    rembourser: vi.spyOn(s.refunds, "create").mockImplementation((async (p: { amount: number }) => ({ id: `re_${++suite}`, amount: p.amount })) as never),
    annuler: vi.spyOn(s.subscriptions, "cancel").mockResolvedValue({} as never),
  }
}

async function abonne(naissance = "2000-03-14") {
  const { id, cookie, email } = await inscrire(naissance)
  const sub = `sub_${id}`
  await webhook(evenement("checkout.session.completed", sessionPayee(`cs_${id}`, id, { sub, client: `cus_${id}` })))
  expect((await droitOuvert(id))?.stripe_abonnement).toBe(sub)
  return { id, cookie, email, sub }
}
const declaration = (email: string) => ({ prenom: "Léa", nom: "Martin", email })
const motif = async (compte: string) => (await base().query<{ motif_fermeture: string | null }>("SELECT motif_fermeture FROM droits WHERE compte_id = $1 ORDER BY id DESC LIMIT 1", [compte])).rows[0]?.motif_fermeture
const reculerAchat = (compte: string, jours: number) => base().query("UPDATE droits SET debut_le = now() - ($2 || ' days')::interval WHERE compte_id = $1", [compte, String(jours)])
const courriels = async (a: string) => ((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a)}`)).corps as { courriels: { genre: string; texte: string; sujet: string }[] }).courriels
const alertes = async (sujet: string) => (await courriels(ALERTES)).filter((m) => JSON.stringify(m).includes(sujet))

describe("fin du délai (L221-18 1°, L221-19)", () => {
  const paris = (iso: string) => new Date(iso)
  it("le jour de l'achat ne compte pas, le délai finit à minuit au soir du quatorzième jour", () => {
    // Lundi 9 novembre 2026, 14 h à Paris : dernier jour lundi 23, fin à minuit, 23 h UTC (heure d'hiver).
    expect(finDuDelai(paris("2026-11-09T13:00:00Z")).toISOString()).toBe("2026-11-23T23:00:00.000Z")
    // Acheté à 23 h 30 le 9 à Paris (22 h 30 UTC) : c'est encore le 9.
    expect(finDuDelai(paris("2026-11-09T22:30:00Z")).toISOString()).toBe("2026-11-23T23:00:00.000Z")
    // 0 h 30 le 10 à Paris (23 h 30 UTC le 9) : c'est déjà le 10.
    expect(finDuDelai(paris("2026-11-09T23:30:00Z")).toISOString()).toBe("2026-11-24T23:00:00.000Z")
  })
  it("un dernier jour en fin de semaine ou férié se prolonge au jour ouvrable suivant", () => {
    // Samedi 7 novembre : le 21 est un samedi, prolongé au lundi 23.
    expect(finDuDelai(paris("2026-11-07T10:00:00Z")).toISOString()).toBe("2026-11-23T23:00:00.000Z")
    // Mercredi 28 octobre : le 11 novembre est férié, prolongé au jeudi 12.
    expect(finDuDelai(paris("2026-10-28T10:00:00Z")).toISOString()).toBe("2026-11-12T23:00:00.000Z")
    // Lundi de Pâques 2027 (29 mars) : achat le lundi 15 mars, prolongé au mardi 30.
    expect(finDuDelai(paris("2027-03-15T10:00:00Z")).toISOString()).toBe("2027-03-30T22:00:00.000Z")
  })
  it("à l'heure d'été, minuit à Paris est 22 h UTC", () => {
    expect(finDuDelai(paris("2026-07-01T10:00:00Z")).toISOString()).toBe("2026-07-15T22:00:00.000Z")
  })
})

describe("montant remboursé (L221-25)", () => {
  const achat = new Date("2026-11-01T10:00:00Z")
  const fin = new Date("2026-12-01T10:00:00Z") // 30 jours
  it("sans demande de commencer tout de suite : tout, même après usage", () => {
    expect(montantARembourser({ paye: 490, achat, finPeriode: fin, declaration: new Date(achat.getTime() + 10 * JOUR), demarrageImmediat: false })).toBe(490)
  })
  it("avec la demande : au prorata des jours écoulés entiers, l'arrondi va à l'élève", () => {
    // 10 jours sur 30 : dû 163,33 arrondi à 163, rendu 327.
    expect(montantARembourser({ paye: 490, achat, finPeriode: fin, declaration: new Date(achat.getTime() + 10 * JOUR + 3600_000), demarrageImmediat: true })).toBe(327)
    expect(montantARembourser({ paye: 490, achat, finPeriode: fin, declaration: new Date(achat.getTime() + 20 * 3600_000), demarrageImmediat: true })).toBe(490)
  })
  it("levier : sans la case, une part reste due", () => {
    saboter("retractation_prorata_sans_case")
    expect(montantARembourser({ paye: 490, achat, finPeriode: fin, declaration: new Date(achat.getTime() + 10 * JOUR), demarrageImmediat: false })).toBe(327)
  })
})

describe("l'élève se rétracte depuis Mon compte", () => {
  it("la fonction s'offre avec le contrat, la déclaration ferme l'accès, annule, rembourse tout et accuse réception", async () => {
    const a = await abonne()
    const s = doublerStripe()
    const offre = await appeler("GET", "/v1/retractation", undefined, a.cookie)
    expect(offre.corps).toMatchObject({ possible: true, email: a.email, contrat: { offre: "mois", reference: expect.stringMatching(/^C-\d+$/) } })
    expect(offre.corps.contrat.libelle).toMatch(/^Premium au mois, acheté le \d+ \S+ \d{4}$/)

    const r = await appeler("POST", "/v1/retractation", declaration("accuse@exemple.test"), a.cookie)
    expect(r.statut).toBe(200)
    expect(r.corps).toMatchObject({ ok: true, accuse: true, rembourse: true })
    expect(await droitOuvert(a.id)).toBeNull()
    expect(await motif(a.id)).toBe("retracte")
    expect(s.annuler).toHaveBeenCalledExactlyOnceWith(a.sub)
    expect(s.session).toHaveBeenCalledWith(`cs_${a.id}`)
    const [params, options] = s.rembourser.mock.calls[0] as unknown as [{ payment_intent: string; amount: number }, { idempotencyKey?: string }]
    expect(params).toMatchObject({ payment_intent: `pi_in_cs_${a.id}`, amount: 490 })
    expect(options.idempotencyKey).toBe(`retractation:cs_${a.id}`)

    // L'accusé : à l'adresse déclarée, avec la déclaration, sa date et son heure (D221-5).
    const [accuse] = (await courriels("accuse@exemple.test")).filter((m) => m.genre === "accuse_retractation")
    expect(accuse.texte).toContain("Nom : Martin")
    expect(accuse.texte).toContain("Prénom : Léa")
    expect(accuse.texte).toContain(`Contrat : ${offre.corps.contrat.libelle} (référence ${offre.corps.contrat.reference})`)
    expect(accuse.texte).toContain("Adresse pour cet accusé : accuse@exemple.test")
    expect(accuse.texte).toMatch(/envoyée le \d+ \S+ \d{4} à \d{2}:\d{2} \(heure de Paris\)/)

    // Une seule déclaration : la seconde est refusée, l'écran dit « reçue ».
    expect((await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)).statut).toBe(409)
    expect((await appeler("GET", "/v1/retractation", undefined, a.cookie)).corps).toMatchObject({ possible: false, faite: { declaree_le: expect.any(String) } })
    expect(s.rembourser).toHaveBeenCalledTimes(1)
  })

  it("la déclaration est chiffrée en base, pas en clair", async () => {
    const a = await abonne()
    doublerStripe()
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    const { rows } = await base().query<{ declaration_chiffree: string }>("SELECT declaration_chiffree FROM retractations WHERE compte_id = $1", [a.id])
    expect(rows[0].declaration_chiffree).toMatch(/^v1\./)
    expect(rows[0].declaration_chiffree).not.toContain("Martin")
  })

  it("une déclaration incomplète est refusée sans rien fermer", async () => {
    const a = await abonne()
    doublerStripe()
    for (const d of [{ prenom: "", nom: "Martin", email: a.email }, { prenom: "Léa", nom: "", email: a.email }, { prenom: "Léa", nom: "Martin", email: "pas-une-adresse" }]) expect((await appeler("POST", "/v1/retractation", d, a.cookie)).statut).toBe(400)
    expect(await droitOuvert(a.id)).not.toBeNull()
  })

  it("la raison de départ, facultative, est gardée chiffrée et n'apparaît pas dans l'accusé", async () => {
    const a = await abonne()
    doublerStripe()
    const raison = "Trop cher pour moi en ce moment"
    expect((await appeler("POST", "/v1/retractation", { ...declaration("raison@exemple.test"), raison }, a.cookie)).corps).toMatchObject({ ok: true, accuse: true })
    const { rows } = await base().query<{ id: string; declaration_chiffree: string }>("SELECT id, declaration_chiffree FROM retractations WHERE compte_id = $1", [a.id])
    expect(rows[0].declaration_chiffree).not.toContain("cher")
    const { cleDuCompte, dechiffrer } = await import("../chiffre")
    const lue = JSON.parse(dechiffrer(rows[0].declaration_chiffree, await cleDuCompte(base(), a.id), `retractation:${rows[0].id}`))
    expect(lue.raison).toBe(raison)
    const [accuse] = (await courriels("raison@exemple.test")).filter((m) => m.genre === "accuse_retractation")
    expect(JSON.stringify(accuse)).not.toContain("cher")
  })

  it("avec la demande de commencer tout de suite, seule la part non fournie revient", async () => {
    const a = await abonne()
    const s = doublerStripe()
    await reculerAchat(a.id, 10)
    await base().query("UPDATE droits SET demarrage_immediat_le = debut_le WHERE compte_id = $1", [a.id])
    const { rows } = await base().query<{ debut_le: Date }>("SELECT debut_le FROM droits WHERE compte_id = $1", [a.id])
    const debut = new Date(rows[0].debut_le)
    const fin = new Date(debut)
    fin.setUTCMonth(fin.getUTCMonth() + 1)
    const total = Math.round((fin.getTime() - debut.getTime()) / JOUR)
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect((s.rembourser.mock.calls[0][0] as { amount: number }).amount).toBe(490 - Math.floor((490 * 10) / total))
  })

  it("après le délai, la fonction disparaît et la déclaration est refusée", async () => {
    const a = await abonne()
    doublerStripe()
    await reculerAchat(a.id, 20)
    expect((await appeler("GET", "/v1/retractation", undefined, a.cookie)).corps).toMatchObject({ possible: false })
    expect((await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)).statut).toBe(409)
    expect(await droitOuvert(a.id)).not.toBeNull()
  })

  it("un renouvellement mensuel ne rouvre pas le délai : il compte depuis l'achat initial", async () => {
    const a = await abonne()
    doublerStripe()
    // Abonné depuis 40 jours : le renouvellement du mois 2 vient d'être payé (facture du cycle, aucun nouveau droit).
    await reculerAchat(a.id, 40)
    const facture = { id: `in_cycle_${a.id}`, object: "invoice", billing_reason: "subscription_cycle", attempt_count: 1, status: "paid", parent: { subscription_details: { subscription: a.sub } } }
    expect((await webhook(evenement("invoice.paid", facture))).status).toBe(200)
    const { rows } = await base().query("SELECT count(*)::int AS n FROM droits WHERE compte_id = $1", [a.id])
    expect(rows[0].n).toBe(1)
    expect((await appeler("GET", "/v1/retractation", undefined, a.cookie)).corps).toMatchObject({ possible: false })
  })

  it("Premium : le contrat donne la fin du mois payé, pour « Garder mon abonnement jusqu'au »", async () => {
    const a = await abonne()
    const { corps } = await appeler("GET", "/v1/retractation", undefined, a.cookie)
    const achat = new Date(corps.contrat.achete_le)
    const fin = new Date(achat)
    fin.setUTCMonth(fin.getUTCMonth() + 1)
    expect(corps.contrat.fin_mois_paye).toBe(fin.toISOString())
  })

  it("levier : hors délai, la fonction reste ouverte", async () => {
    const a = await abonne()
    await reculerAchat(a.id, 20)
    saboter("retractation_hors_delai")
    expect((await appeler("GET", "/v1/retractation", undefined, a.cookie)).corps).toMatchObject({ possible: true })
  })

  it("un accès ouvert par un code n'a rien coûté : rien à rétracter", async () => {
    const { id, cookie } = await inscrire("2000-03-14")
    await base().query("INSERT INTO droits (compte_id, source, offre, cle_idempotence) VALUES ($1, 'code', 'mois', $2)", [id, `code:${id}`])
    expect((await appeler("GET", "/v1/retractation", undefined, cookie)).corps).toMatchObject({ possible: false })
  })

  it("leviers : l'accès continue, l'abonnement continue, le remboursement repart deux fois", async () => {
    let a = await abonne()
    saboter("retractation_droit_reste_ouvert")
    doublerStripe()
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect(await droitOuvert(a.id)).not.toBeNull()

    vi.restoreAllMocks()
    a = await abonne()
    saboter("retractation_sans_annuler")
    let s = doublerStripe()
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect(s.annuler).not.toHaveBeenCalled()

    vi.restoreAllMocks()
    a = await abonne()
    saboter("retractation_double_remboursement")
    s = doublerStripe()
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect((s.rembourser.mock.calls[0] as unknown as [unknown, { idempotencyKey?: string }])[1].idempotencyKey).toBeUndefined()
  })
})

describe("une panne après la déclaration ne perd rien", () => {
  it("remboursement refusé : la déclaration tient, Matteo est prévenu, la tâche reprend avec la même clé", async () => {
    const a = await abonne()
    const s = doublerStripe()
    s.rembourser.mockRejectedValueOnce(new Error("Stripe indisponible"))
    const r = await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect(r.corps).toMatchObject({ ok: true, accuse: true, rembourse: false })
    expect(await droitOuvert(a.id)).toBeNull()
    expect((await alertes("Rétractation")).length).toBeGreaterThan(0)
    const avant = (s.rembourser.mock.calls[0] as unknown as [unknown, { idempotencyKey: string }])[1].idempotencyKey
    const tache = await finirRetractations()
    expect(tache.echecs).toBe(0)
    const apres = (s.rembourser.mock.calls.at(-1) as unknown as [unknown, { idempotencyKey: string }])[1].idempotencyKey
    expect(apres).toBe(avant)
    // L'abonnement, annulé avant la panne, ne l'est pas une seconde fois.
    expect(s.annuler).toHaveBeenCalledTimes(1)
    const { rows } = await base().query("SELECT rembourse_le, derniere_erreur FROM retractations WHERE compte_id = $1", [a.id])
    expect(rows[0]).toMatchObject({ rembourse_le: expect.any(Date), derniere_erreur: null })
  })

  it("levier : la panne se tait", async () => {
    const a = await abonne()
    const s = doublerStripe()
    s.rembourser.mockRejectedValueOnce(new Error("Stripe indisponible, muet"))
    saboter("retractation_panne_muette")
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect(await alertes("Stripe indisponible, muet")).toEqual([])
  })

  it("le remboursement partiel qui revient par le webhook n'est pas pris pour un geste commercial", async () => {
    const a = await abonne()
    doublerStripe()
    await reculerAchat(a.id, 5)
    await base().query("UPDATE droits SET demarrage_immediat_le = debut_le WHERE compte_id = $1", [a.id])
    await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    const e = JSON.parse(JSON.stringify(REELS.partiel))
    e.id = `evt_rt_${++suite}`
    e.data.object.customer = `cus_${a.id}`
    expect((await webhook(e)).status).toBe(200)
    expect(await alertes(`Remboursement partiel ${e.data.object.id}`)).toEqual([])
  })
})

describe("juste après le paiement, la facture n'a pas encore son paiement (mesuré le 09/11 : 12 s d'écart)", () => {
  function factureSansPaiement() {
    const s = doublerStripe()
    s.session.mockImplementation((async (id: string) => ({ id, payment_intent: null, invoice: `in_${id}`, customer: `cus_de_${id}`, created: 1_794_000_000 })) as never)
    s.facture.mockImplementation((async (id: string) => ({ id, payments: { data: [] } })) as never)
    const lister = vi.spyOn(stripe().paymentIntents, "list").mockImplementation((async () => ({ data: [{ id: "pi_echoue", status: "requires_payment_method", created: 1_794_000_001 }, { id: "pi_du_client", status: "succeeded", created: 1_794_000_002, amount_received: 490 }] })) as never)
    return { ...s, lister }
  }

  it("le remboursement part sur le paiement réussi du client de la session, créé après elle", async () => {
    const a = await abonne()
    const s = factureSansPaiement()
    const r = await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)
    expect(r.corps).toMatchObject({ ok: true, rembourse: true })
    expect(s.lister).toHaveBeenCalledWith(expect.objectContaining({ customer: `cus_de_cs_${a.id}`, created: { gte: 1_794_000_000 } }))
    expect(s.rembourser.mock.calls[0][0]).toMatchObject({ payment_intent: "pi_du_client" })
  })

  it("un montant payé illisible ne marque jamais la ligne remboursée", async () => {
    const a = await abonne()
    const s = doublerStripe()
    s.paiement.mockImplementation((async (id: string) => ({ id })) as never)
    expect((await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)).corps).toMatchObject({ ok: true, rembourse: false })
    expect(s.rembourser).not.toHaveBeenCalled()
  })

  it("levier : sans le repli, rien ne rembourse tout de suite", async () => {
    const a = await abonne()
    factureSansPaiement()
    saboter("retractation_sans_repli_client")
    expect((await appeler("POST", "/v1/retractation", declaration(a.email), a.cookie)).corps).toMatchObject({ ok: true, rembourse: false })
  })
})

describe("le parent qui a payé se rétracte depuis son lien, sans compte", () => {
  async function achatDuParent() {
    const annee = new Date().getFullYear()
    const { id, cookie } = await inscrire(`${annee - 16}-03-14`)
    const jeton = `jeton-${id}`
    const lien = `lien-${id}`
    await base().query("INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le) VALUES ($1, $2, $3, 'parent@exemple.test', 'mois', now() + interval '7 days')", [lien, hacherJeton(jeton), id])
    await webhook(evenement("checkout.session.completed", sessionPayee(`cs_${id}`, id, { sub: `sub_${id}`, client: `cus_${id}`, payeur: "parent", lien })))
    expect((await droitOuvert(id))?.payeur).toBe("parent")
    return { id, cookie, jeton }
  }

  it("le lien payé ouvre la fonction ; l'élève, qui n'a pas payé, ne la voit pas", async () => {
    const p = await achatDuParent()
    const s = doublerStripe()
    expect((await appeler("GET", "/v1/retractation", undefined, p.cookie)).corps).toMatchObject({ possible: false })
    expect((await appeler("GET", `/v1/parent/${p.jeton}/retractation`)).corps).toMatchObject({ possible: true, email: "parent@exemple.test", prenom: "" })
    const r = await appeler("POST", `/v1/parent/${p.jeton}/retractation`, { prenom: "Anne", nom: "Martin", email: "parent@exemple.test" })
    expect(r.corps).toMatchObject({ ok: true, accuse: true, rembourse: true })
    expect(await droitOuvert(p.id)).toBeNull()
    expect(s.annuler).toHaveBeenCalledExactlyOnceWith(`sub_${p.id}`)
    expect((await courriels("parent@exemple.test")).some((m) => m.genre === "accuse_retractation" && m.texte.includes("Nom : Martin"))).toBe(true)
  })

  it("un lien inconnu ou non payé n'ouvre rien", async () => {
    const p = await achatDuParent()
    await base().query("UPDATE liens_parent SET etat = 'envoye' WHERE compte_id = $1", [p.id])
    expect((await appeler("GET", `/v1/parent/${p.jeton}/retractation`)).corps).toMatchObject({ possible: false })
    expect((await appeler("POST", `/v1/parent/${p.jeton}/retractation`, { prenom: "A", nom: "B", email: "a@b.fr" })).statut).toBe(404)
    expect((await appeler("GET", "/v1/parent/inconnu/retractation")).statut).toBe(404)
    expect((await appeler("POST", "/v1/parent/inconnu/retractation", { prenom: "A", nom: "B", email: "a@b.fr" })).statut).toBe(404)
  })

  it("levier : l'élève se rétracte sur l'achat de son parent", async () => {
    const p = await achatDuParent()
    saboter("retractation_autre_compte")
    expect((await appeler("GET", "/v1/retractation", undefined, p.cookie)).corps).toMatchObject({ possible: true })
  })
})
