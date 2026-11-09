/**
 * La case au paiement (ordre 2026-11-09-1455, pièce B) : la demande de commencer tout de suite s'écrit avant le paiement, passe sur le
 * droit, se confirme par e-mail, et change le remboursement d'une rétractation (L221-25). Vrai PostgreSQL, Stripe doublé à la frontière du SDK.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { VERSION_CGV } from "@/lib/legal/document"

import { base } from "../base"
import { droitOuvert } from "../droits"
import { hacherJeton } from "../paiement"
import type { Sabotage } from "../sabotage"
import { stripe } from "../stripe"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const SECRET = "whsec_test_clairiere"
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
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

type Session = { id: string; object: "checkout.session"; status: string; payment_status: string; subscription: string | null; customer: string | null; metadata: Record<string, string> }
const sessions = new Map<string, Session>()
function doublerSessions() {
  return vi.spyOn(stripe().checkout.sessions, "retrieve").mockImplementation((async (id: string) => {
    const s = sessions.get(id)
    if (!s) throw Object.assign(new Error("No such checkout.session"), { code: "resource_missing" })
    return s
  }) as never)
}
function nouvelleSession(compte: string, o: { payeur?: string; lien?: string; offre?: string } = {}): Session {
  const s: Session = {
    id: `cs_case_${++suite}`, object: "checkout.session", status: "open", payment_status: "unpaid", subscription: `sub_case_${suite}`, customer: `cus_case_${suite}`,
    metadata: { compte_id: compte, offre_stripe: o.offre ?? "mois", payeur: o.payeur ?? "eleve", ...(o.lien ? { lien_id: o.lien } : {}) },
  }
  sessions.set(s.id, s)
  return s
}
function payer(s: Session) {
  s.status = "complete"
  s.payment_status = "paid"
}
async function webhook(objet: Session) {
  const corps = JSON.stringify({ id: `evt_case_${++suite}`, object: "event", type: "checkout.session.completed", data: { object: objet } })
  const { paiement } = await import("../routes-paiement")
  return paiement.request("/webhooks/stripe", { method: "POST", body: corps, headers: { "stripe-signature": stripe().webhooks.generateTestHeaderString({ payload: corps, secret: SECRET }) } })
}
const cocher = (session: string, valeur: boolean, cookie?: string | null, jeton?: string) => appeler("POST", "/v1/paiement/demarrage", { session, valeur, ...(jeton ? { jeton } : {}) }, cookie)
const dateDuDroit = async (compte: string) => (await base().query<{ demarrage_immediat_le: Date | null }>("SELECT demarrage_immediat_le FROM droits WHERE compte_id = $1 ORDER BY id DESC LIMIT 1", [compte])).rows[0]?.demarrage_immediat_le ?? null
const courriels = async (a: string) => ((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a)}`)).corps as { courriels: { genre: string; texte: string }[] }).courriels

describe("l'élève coche la case avant de payer", () => {
  it("la case passe sur le droit et sa confirmation part avec le remerciement, date et heure comprises", async () => {
    doublerSessions()
    const e = await inscrire("2000-03-14")
    const s = nouvelleSession(e.id)
    const r = await cocher(s.id, true, e.cookie)
    expect(r.statut).toBe(200)
    payer(s)
    await webhook(s)
    expect(await dateDuDroit(e.id)).toEqual(new Date(r.corps.le))
    const merci = (await courriels(e.email)).find((m) => m.genre === "merci_achat")
    expect(merci?.texte).toMatch(/demandé que votre abonnement prenne effet dès maintenant, le \d+ \S+ \d{4} à \d{2}:\d{2} \(heure de Paris\)/)
    expect(merci?.texte).toContain("Vous pouvez l'annuler pendant 14 jours depuis Mon compte.")
    expect(merci?.texte).not.toContain("part déjà utilisée")
    // Ordre de Matteo (14896) : le reçu avant le bloc discret de la case, qui finit le mail (avant la signature).
    expect(merci!.texte.indexOf("Votre reçu arrive à part.")).toBeLessThan(merci!.texte.indexOf("Vous avez accepté les conditions de vente"))
    // La version du texte est écrite avec la coche.
    const { rows } = await base().query("SELECT version_texte, valeur FROM consentements WHERE reference = $1", [s.id])
    expect(rows).toEqual([{ version_texte: `case-demarrage-v1:mois:eleve:cgv-${VERSION_CGV}`, valeur: true }])
  })

  it("cochée puis décochée : c'est non, et le remerciement n'en parle pas", async () => {
    doublerSessions()
    const e = await inscrire("2000-03-14")
    const s = nouvelleSession(e.id)
    await cocher(s.id, true, e.cookie)
    await cocher(s.id, false, e.cookie)
    payer(s)
    await webhook(s)
    expect(await droitOuvert(e.id)).not.toBeNull()
    expect(await dateDuDroit(e.id)).toBeNull()
    expect((await courriels(e.email)).find((m) => m.genre === "merci_achat")?.texte).not.toContain("prenne effet")
  })

  it("une session déjà payée refuse la case : une demande écrite après coup n'est pas préalable", async () => {
    doublerSessions()
    const e = await inscrire("2000-03-14")
    const s = nouvelleSession(e.id)
    payer(s)
    expect((await cocher(s.id, true, e.cookie)).statut).toBe(409)
  })

  it("la session d'un autre compte refuse la case, et sans session pas de case", async () => {
    doublerSessions()
    const a = await inscrire("2000-03-14")
    const b = await inscrire("2000-03-14")
    const s = nouvelleSession(a.id)
    expect((await cocher(s.id, true, b.cookie)).statut).toBe(403)
    expect((await cocher(s.id, true, null)).statut).toBe(401)
    expect((await cocher("cs_inconnue", true, a.cookie)).statut).toBe(404)
  })

  it("avec la case, la rétractation retient la part des jours écoulés ; sans, elle rend tout", async () => {
    doublerSessions()
    const s3 = stripe()
    vi.spyOn(s3.invoices, "retrieve").mockImplementation((async (id: string) => ({ id, payments: { data: [{ payment: { type: "payment_intent", payment_intent: `pi_${id}` } }] } })) as never)
    vi.spyOn(s3.paymentIntents, "retrieve").mockImplementation((async (id: string) => ({ id, amount_received: 490 })) as never)
    const rembourser = vi.spyOn(s3.refunds, "create").mockImplementation((async (p: { amount: number }) => ({ id: `re_${++suite}`, amount: p.amount })) as never)
    vi.spyOn(s3.subscriptions, "cancel").mockResolvedValue({} as never)
    for (const avecCase of [true, false]) {
      const e = await inscrire("2000-03-14")
      const s = nouvelleSession(e.id)
      if (avecCase) await cocher(s.id, true, e.cookie)
      payer(s)
      await webhook(s)
      // La rétractation relit la session pour trouver la facture.
      Object.assign(s, { payment_intent: null, invoice: `in_${s.id}` })
      await base().query("UPDATE droits SET debut_le = debut_le - interval '10 days', demarrage_immediat_le = demarrage_immediat_le - interval '10 days' WHERE compte_id = $1", [e.id])
      await appeler("POST", "/v1/retractation", { prenom: "Léa", nom: "Martin", email: e.email }, e.cookie)
      const montant = (rembourser.mock.calls.at(-1)![0] as { amount: number }).amount
      if (avecCase) expect(montant).toBeLessThan(490)
      else expect(montant).toBe(490)
    }
  })
})

describe("le parent coche la case sur sa page", () => {
  it("la case passe sur le droit et la lettre de confirmation au parent la reprend", async () => {
    doublerSessions()
    const e = await inscrire(`${new Date().getFullYear() - 16}-03-14`)
    const jeton = `jeton-case-${e.id}`
    const lien = `lien-case-${e.id}`
    await base().query("INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le) VALUES ($1, $2, $3, 'parent-case@exemple.test', 'mois', now() + interval '7 days')", [lien, hacherJeton(jeton), e.id])
    const s = nouvelleSession(e.id, { payeur: "parent", lien })
    expect((await cocher(s.id, true, null, "jeton-faux")).statut).toBe(403)
    expect((await cocher(s.id, true, null, jeton)).statut).toBe(200)
    payer(s)
    expect((await appeler("POST", "/v1/paiement/confirmer", { session: s.id, jeton })).corps).toMatchObject({ actif: true })
    expect(await dateDuDroit(e.id)).not.toBeNull()
    const lettre = (await courriels("parent-case@exemple.test")).find((m) => m.genre === "parent_confirmation")
    expect(lettre?.texte).toContain("demandé que l'accès de ")
    expect(lettre?.texte).toContain("prenne effet dès maintenant")
  })
})

describe("leviers", () => {
  it("la case cochée ne passe pas sur le droit", async () => {
    doublerSessions()
    const e = await inscrire("2000-03-14")
    const s = nouvelleSession(e.id)
    await cocher(s.id, true, e.cookie)
    payer(s)
    saboter("case_ignoree")
    await webhook(s)
    expect(await dateDuDroit(e.id)).toBeNull()
  })

  it("la case s'écrit après le paiement", async () => {
    doublerSessions()
    const e = await inscrire("2000-03-14")
    const s = nouvelleSession(e.id)
    payer(s)
    saboter("case_apres_paiement")
    expect((await cocher(s.id, true, e.cookie)).statut).toBe(200)
  })

  it("la case s'écrit sur la session d'un autre compte", async () => {
    doublerSessions()
    const a = await inscrire("2000-03-14")
    const b = await inscrire("2000-03-14")
    const s = nouvelleSession(a.id)
    saboter("case_autre_session")
    expect((await cocher(s.id, true, b.cookie)).statut).toBe(200)
  })
})
