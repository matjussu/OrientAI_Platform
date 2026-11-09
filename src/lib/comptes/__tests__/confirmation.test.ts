/**
 * La confirmation du contrat (ordre 2026-11-09-1455, pièce C ; L221-13) : le remerciement de l'élève et la lettre au parent portent les
 * conditions de vente en vigueur, formulaire de rétractation compris, en pièce jointe ; Brevo la reçoit. Vrai PostgreSQL, Stripe doublé.
 */
import { readdirSync, readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { join } from "node:path"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { NOM_FICHIER_CGV, VERSION_CGV } from "@/lib/legal/document"
import { TEXTES } from "@/lib/legal/textes.gen"

import { base } from "../base"
import { envoyerCourriel } from "../courriel"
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

const sessionPayee = (compte: string, o: { payeur?: string; lien?: string } = {}) => ({
  id: `cs_conf_${++suite}`, object: "checkout.session", status: "complete", payment_status: "paid", subscription: `sub_conf_${suite}`, customer: `cus_conf_${suite}`,
  amount_total: 490, currency: "eur", metadata: { compte_id: compte, offre_stripe: "mois", payeur: o.payeur ?? "eleve", ...(o.lien ? { lien_id: o.lien } : {}) },
})
async function webhook(objet: object) {
  const corps = JSON.stringify({ id: `evt_conf_${++suite}`, object: "event", type: "checkout.session.completed", data: { object: objet } })
  const { paiement } = await import("../routes-paiement")
  return paiement.request("/webhooks/stripe", { method: "POST", body: corps, headers: { "stripe-signature": stripe().webhooks.generateTestHeaderString({ payload: corps, secret: SECRET }) } })
}
type Affiche = { genre: string; texte: string; pieces: { nom: string; contenu: string }[] | null }
const courriels = async (a: string) => ((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a)}`)).corps as { courriels: Affiche[] }).courriels
const piece = (m: Affiche | undefined) => {
  const p = m?.pieces?.[0]
  return p ? { nom: p.nom, html: Buffer.from(p.contenu, "base64").toString("utf8") } : null
}

describe("le remerciement est la confirmation du contrat", () => {
  it("l'élève reçoit les conditions de vente en vigueur, formulaire compris, avec son achat", async () => {
    const e = await inscrire("2000-03-14")
    await webhook(sessionPayee(e.id))
    const merci = (await courriels(e.email)).find((m) => m.genre === "merci_achat")
    expect(merci?.texte).toContain("Vos conditions de vente, avec le formulaire de rétractation, sont jointes à cet e-mail.")
    const p = piece(merci)
    expect(p?.nom).toBe(NOM_FICHIER_CGV)
    expect(p?.html).toContain("Formulaire de rétractation")
    expect(p?.html).toContain("Je/nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation")
    expect(p?.html).toContain(`version ${VERSION_CGV}`)
    expect(p?.html).toMatch(/Premium au mois, acheté le \d+ \S+ \d{4} à \d{2}:\d{2} \(heure de Paris\), 4,90\u00a0€\./)
  })

  it("le parent payeur la reçoit aussi, avec sa lettre", async () => {
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockImplementation((async () => current) as never)
    const e = await inscrire(`${new Date().getFullYear() - 16}-03-14`)
    const jeton = `jeton-conf-${e.id}`
    const lien = `lien-conf-${e.id}`
    await base().query("INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le) VALUES ($1, $2, $3, 'parent-conf@exemple.test', 'mois', now() + interval '7 days')", [lien, hacherJeton(jeton), e.id])
    current = sessionPayee(e.id, { payeur: "parent", lien })
    expect((await appeler("POST", "/v1/paiement/confirmer", { session: current.id, jeton })).corps).toMatchObject({ actif: true })
    const lettre = (await courriels("parent-conf@exemple.test")).find((m) => m.genre === "parent_confirmation")
    expect(lettre?.texte).toContain("Vos conditions de vente, avec le formulaire de rétractation, sont jointes à cet e-mail.")
    expect(piece(lettre)?.html).toContain("Formulaire de rétractation")
  })

  it("Brevo reçoit la pièce jointe (`attachment`, `name`, `content` en base64)", async () => {
    process.env.CLAIRIERE_COURRIEL = "brevo"
    process.env.BREVO_CLE_API = "cle-de-test"
    process.env.CLAIRIERE_COURRIEL_DE = "contact@exemple.test"
    const envoi = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 201 }))
    await envoyerCourriel({ a: "x@exemple.test", sujet: "s", texte: "t", html: "<p>t</p>", genre: "merci_achat", pieces: [{ nom: NOM_FICHIER_CGV, contenu: Buffer.from("<p>cgv</p>").toString("base64") }] })
    const corps = JSON.parse(String((envoi.mock.calls[0][1] as RequestInit).body))
    expect(corps.attachment).toEqual([{ name: NOM_FICHIER_CGV, content: Buffer.from("<p>cgv</p>").toString("base64") }])
    delete process.env.BREVO_CLE_API
    delete process.env.CLAIRIERE_COURRIEL_DE
  })

  it("levier : la confirmation part sans les conditions", async () => {
    const e = await inscrire("2000-03-14")
    saboter("confirmation_sans_conditions")
    await webhook(sessionPayee(e.id))
    expect(piece((await courriels(e.email)).find((m) => m.genre === "merci_achat"))).toBeNull()
  })
})

describe("les textes légaux du module généré sont ceux des fichiers", () => {
  it("même texte à l'octet, version = date + empreinte (rouge si on oublie node scripts/legal/textes.mjs)", () => {
    const dossier = join(process.cwd(), "src/lib/legal/textes")
    const fichiers = readdirSync(dossier).filter((f) => f.endsWith(".md"))
    expect(fichiers.length).toBeGreaterThan(0)
    for (const f of fichiers) {
      const md = readFileSync(join(dossier, f), "utf8")
      const t = TEXTES[f.replace(/\.md$/, "") as keyof typeof TEXTES]
      expect(t?.md).toBe(md)
      expect(t?.version.endsWith(createHash("sha256").update(md).digest("hex").slice(0, 12))).toBe(true)
    }
  })
})

let current = sessionPayee("")
