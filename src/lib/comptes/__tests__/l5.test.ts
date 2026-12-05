/**
 * L5 sur le vrai PostgreSQL, Stripe doublé à la frontière du SDK : aucun appel réseau. La CLI Stripe a été refusée (05/11) : les webhooks
 * passent par des charges signées localement avec le vrai vérificateur du SDK. La livraison réelle reste non établie (docs/comptes/MESURES-STRIPE.md).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { droitOuvert, fermerDroitsExpires } from "../droits"
import { etatDuLien, hacherJeton, lireLien } from "../paiement"
import { CLES_PRIX, stripe } from "../stripe"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"
import REELS from "./stripe-evenements-reels.json"

const SECRET_WEBHOOK = "whsec_test_clairiere"
const session = (o: Record<string, unknown> = {}) => ({ id: "cs_test_a", object: "checkout.session", status: "complete", payment_status: "paid", subscription: "sub_1", customer: "cus_1", metadata: {}, ...o })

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
  process.env.STRIPE_WEBHOOK_SECRET = SECRET_WEBHOOK
})
afterEach(() => vi.restoreAllMocks())

async function eleve(naissance: string) {
  const c = await inscrire(naissance)
  return { email: c.email, cookie: c.cookie, id: c.id }
}
const MAJEUR = "2000-03-14"
const annee = new Date().getFullYear()
const MINEUR = `${annee - 16}-03-14`

function doublerSession() {
  return vi.spyOn(stripe().checkout.sessions, "create").mockImplementation((async (p: { metadata: Record<string, string> }) => ({ id: "cs_test_cree", client_secret: "cs_secret", metadata: p.metadata })) as never)
}
function doublerPrix() {
  return vi.spyOn(stripe().prices, "list").mockResolvedValue({ data: [{ id: "price_1", lookup_key: CLES_PRIX.mois, unit_amount: 490, currency: "eur" }] } as never)
}
function webhook(evenement: object, secret = SECRET_WEBHOOK) {
  const corps = JSON.stringify(evenement)
  const signature = stripe().webhooks.generateTestHeaderString({ payload: corps, secret })
  return fetchWebhook(corps, signature)
}
async function fetchWebhook(corps: string, signature: string) {
  const { paiement } = await import("../routes-paiement")
  return paiement.request("/webhooks/stripe", { method: "POST", body: corps, headers: { "stripe-signature": signature } })
}

describe("session de paiement", () => {
  it("un majeur obtient une session, le serveur fixe l'offre et le compte", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    doublerPrix()
    const creer = doublerSession()
    const r = await appeler("POST", "/v1/paiement/session", { offre: "mois" }, cookie)
    expect(r.statut).toBe(200)
    const p = creer.mock.calls[0][0] as unknown as { metadata: Record<string, string>; ui_mode: string; mode: string; allowed_payment_method_types: string[]; managed_payments: { enabled: boolean } }
    expect(p.metadata.compte_id).toBe(id)
    expect(p.ui_mode).toBe("elements")
    expect(p.mode).toBe("subscription")
    // Carte, donc Apple Pay et Google Pay, et rien de ce que le compte active par défaut (Matteo 14346, 14348). Le vrai cadre : parcours-fenetre.verif.mjs.
    expect(p.allowed_payment_method_types).toEqual(["card"])
    expect(p.managed_payments.enabled).toBe(false)
  })
  it("sans session : refus", async () => {
    expect((await appeler("POST", "/v1/paiement/session", { offre: "mois" })).statut).toBe(401)
  })
  it("un mineur sans accord : refus, sans rien créer chez Stripe", async () => {
    const { cookie } = await eleve(MINEUR)
    const creer = doublerSession()
    const r = await appeler("POST", "/v1/paiement/session", { offre: "mois" }, cookie)
    expect(r.statut).toBe(403)
    expect(r.corps.code).toBe("ACCORD_PARENT_REQUIS")
    expect(creer).not.toHaveBeenCalled()
  })
  it("un mineur avec son accord : session, et l'accord est tracé", async () => {
    const { cookie, id } = await eleve(MINEUR)
    doublerPrix()
    doublerSession()
    expect((await appeler("POST", "/v1/paiement/session", { offre: "mois", accord: true }, cookie)).statut).toBe(200)
    const { rows } = await base().query("SELECT valeur FROM consentements WHERE compte_id = $1 AND sujet = 'accord_parent'", [id])
    expect(rows).toEqual([{ valeur: true }])
  })
  it("double achat : refusé avant tout débit", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    await base().query("INSERT INTO droits (compte_id, source, offre, cle_idempotence) VALUES ($1, 'paiement', 'mois', $2)", [id, `d-${id}`])
    const creer = doublerSession()
    const r = await appeler("POST", "/v1/paiement/session", { offre: "mois" }, cookie)
    expect(r.statut).toBe(409)
    expect(r.corps.code).toBe("DEJA_ABONNE")
    expect(creer).not.toHaveBeenCalled()
  })
  it("un pack sans date de fin n'est pas vendu", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    await base().query("UPDATE profils SET classe = 'Licence 3' WHERE compte_id = $1", [id])
    await base().query("DELETE FROM campagnes WHERE pack = 'pack_monmaster'")
    const creer = doublerSession()
    const r = await appeler("POST", "/v1/paiement/session", { offre: "pack" }, cookie)
    expect(r.corps.code).toBe("PACK_INDISPONIBLE")
    expect(creer).not.toHaveBeenCalled()
  })
})

describe("clés de prix", () => {
  // Le compte réel tel que Matteo l'a laissé le 07/11 (14579) : Stripe a refusé de transférer les clés, les anciens prix
  // sont archivés et gardent les leurs, les prix provisoires portent des clés neuves. Le double filtre comme Stripe : par clé, et par `active`.
  const CATALOGUE = [
    { id: "price_ancien_mois", lookup_key: "clairiere_mois", unit_amount: 990, currency: "eur", active: false },
    { id: "price_ancien_pack", lookup_key: "clairiere_pack_parcoursup", unit_amount: 4900, currency: "eur", active: false },
    { id: "price_mois2", lookup_key: "clairiere_mois2", unit_amount: 490, currency: "eur", active: true },
    { id: "price_pack2", lookup_key: "clairiere_pack_parcoursup2", unit_amount: 2000, currency: "eur", active: true },
  ]
  const doublerCatalogue = () =>
    vi.spyOn(stripe().prices, "list").mockImplementation((async (p: { lookup_keys: string[]; active?: boolean }) => ({
      data: CATALOGUE.filter((x) => p.lookup_keys.includes(x.lookup_key) && (p.active === undefined || x.active === p.active)),
    })) as never)

  it("les offres affichent les prix provisoires, pas un repli", async () => {
    doublerCatalogue()
    const r = await appeler("GET", "/v1/offres")
    expect(r.statut).toBe(200)
    expect(r.corps.prix).toEqual({ mois: "4,90 €", pack_parcoursup: "20 €", pack_monmaster: null })
  })
  it("la session de l'abonnement porte le prix actif", async () => {
    const { cookie } = await eleve(MAJEUR)
    doublerCatalogue()
    const creer = doublerSession()
    expect((await appeler("POST", "/v1/paiement/session", { offre: "mois" }, cookie)).statut).toBe(200)
    const p = creer.mock.calls[0][0] as unknown as { line_items: { price: string }[] }
    expect(p.line_items).toEqual([{ price: "price_mois2", quantity: 1 }])
  })
})

describe("ouverture du droit", () => {
  it("confirmer ouvre le droit une seule fois, même rejoué", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: "cs_un", metadata: { compte_id: id, offre_stripe: "mois", payeur: "eleve" } }) as never)
    for (let i = 0; i < 3; i++) expect((await appeler("POST", "/v1/paiement/confirmer", { session: "cs_un" }, cookie)).corps.actif).toBe(true)
    const { rows } = await base().query("SELECT count(*)::int AS n FROM droits WHERE compte_id = $1", [id])
    expect(rows[0].n).toBe(1)
    expect((await appeler("GET", "/v1/moi", undefined, cookie)).corps.offre).toBe("mois")
  })
  it("une session non payée n'ouvre rien", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: "cs_impaye", status: "open", payment_status: "unpaid", metadata: { compte_id: id, offre_stripe: "mois" } }) as never)
    expect((await appeler("POST", "/v1/paiement/confirmer", { session: "cs_impaye" }, cookie)).corps.actif).toBe(false)
    expect(await droitOuvert(id)).toBeNull()
  })
  it("la session d'un autre compte est refusée", async () => {
    const a = await eleve(MAJEUR)
    const b = await eleve(MAJEUR)
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: "cs_autre", metadata: { compte_id: a.id, offre_stripe: "mois" } }) as never)
    expect((await appeler("POST", "/v1/paiement/confirmer", { session: "cs_autre" }, b.cookie)).statut).toBe(403)
    expect(await droitOuvert(a.id)).toBeNull()
  })
})

describe("webhook", () => {
  const evenement = (id: string, type: string, objet: object) => ({ id, object: "event", type, data: { object: objet } })
  it("signature fausse : refus, aucun droit", async () => {
    const { id } = await eleve(MAJEUR)
    const r = await webhook(evenement("evt_faux", "checkout.session.completed", session({ id: "cs_f", metadata: { compte_id: id, offre_stripe: "mois" } })), "whsec_autre")
    expect(r.status).toBe(400)
    expect(await droitOuvert(id)).toBeNull()
  })
  it("sans signature : refus", async () => {
    const { paiement } = await import("../routes-paiement")
    expect((await paiement.request("/webhooks/stripe", { method: "POST", body: "{}" })).status).toBe(400)
  })
  it("le webhook et le retour de page n'ouvrent qu'un seul droit", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    const s = session({ id: "cs_deux", metadata: { compte_id: id, offre_stripe: "mois" } })
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(s as never)
    await appeler("POST", "/v1/paiement/confirmer", { session: "cs_deux" }, cookie)
    expect((await webhook(evenement("evt_deux", "checkout.session.completed", s))).status).toBe(200)
    const { rows } = await base().query("SELECT count(*)::int AS n FROM droits WHERE compte_id = $1", [id])
    expect(rows[0].n).toBe(1)
  })
  it("fin d'abonnement et remboursement ferment le droit, un même événement ne joue qu'une fois", async () => {
    const { id } = await eleve(MAJEUR)
    const sub = `sub_${id}`
    await webhook(evenement(`evt_o_${id}`, "checkout.session.completed", session({ id: `cs_${id}`, subscription: sub, customer: `cus_${id}`, metadata: { compte_id: id, offre_stripe: "mois" } })))
    expect(await droitOuvert(id)).not.toBeNull()
    await webhook(evenement(`evt_d_${id}`, "customer.subscription.deleted", { id: sub }))
    expect(await droitOuvert(id)).toBeNull()
    // Rejoué après une réouverture : l'événement déjà vu ne ferme plus rien.
    await base().query("UPDATE droits SET ferme_le = NULL WHERE compte_id = $1", [id])
    await webhook(evenement(`evt_d_${id}`, "customer.subscription.deleted", { id: sub }))
    expect(await droitOuvert(id)).not.toBeNull()
    const annuler = vi.spyOn(stripe().subscriptions, "cancel").mockResolvedValue({} as never)
    await webhook(evenement(`evt_r_${id}`, "charge.refunded", { id: "ch_1", customer: `cus_${id}`, refunded: true }))
    expect(await droitOuvert(id)).toBeNull()
    expect(annuler).toHaveBeenCalledWith(sub)
  })
})

describe("lien du parent", () => {
  async function lien() {
    const e = await eleve(MINEUR)
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: "parent@exemple.test" }, e.cookie)).statut).toBe(200)
    const { rows } = await base().query<{ texte: string }>("SELECT texte FROM courriels_affiches WHERE a = 'parent@exemple.test' ORDER BY cree_le DESC LIMIT 1")
    const jeton = rows[0].texte.match(/\/parent\/([A-Za-z0-9_-]+)/)![1]
    return { ...e, jeton }
  }
  it("le jeton n'est jamais en clair en base", async () => {
    const { jeton, id } = await lien()
    const { rows } = await base().query("SELECT jeton_hache FROM liens_parent WHERE compte_id = $1", [id])
    expect(rows[0].jeton_hache).toBe(hacherJeton(jeton))
    expect(rows[0].jeton_hache).not.toBe(jeton)
  })
  it("un majeur n'envoie pas de lien", async () => {
    const { cookie } = await eleve(MAJEUR)
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: "p@exemple.test" }, cookie)).statut).toBe(403)
  })
  it("les envois sont bornés par jour", async () => {
    const { cookie } = await eleve(MINEUR)
    for (let i = 0; i < 3; i++) expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: `p${i}@exemple.test` }, cookie)).statut).toBe(200)
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: "p9@exemple.test" }, cookie)).corps.code).toBe("TROP_DE_LIENS")
  })
  it("un jeton faux ne lit rien et ne paie rien", async () => {
    expect((await appeler("GET", "/v1/parent/faux-jeton")).statut).toBe(404)
    expect((await appeler("POST", "/v1/parent/faux-jeton/session", {})).statut).toBe(404)
  })
  it("un lien périmé ne crée plus de session, un refus non plus", async () => {
    const { jeton, id } = await lien()
    const creer = doublerSession()
    await base().query("UPDATE liens_parent SET expire_le = now() - interval '1 minute' WHERE compte_id = $1", [id])
    expect((await appeler("GET", `/v1/parent/${jeton}`)).corps.etat).toBe("expire")
    expect((await appeler("POST", `/v1/parent/${jeton}/session`, {})).statut).toBe(409)
    expect(creer).not.toHaveBeenCalled()
    const l = await lireLien(jeton)
    expect(etatDuLien({ ...l!, expire_le: new Date(Date.now() + 1000) })).toBe("ouvert")
  })
  it("le paiement du parent ouvre le droit de l'élève, payeur parent, et le lien sert une fois", async () => {
    const { jeton, id } = await lien()
    const { rows } = await base().query<{ id: string }>("SELECT id FROM liens_parent WHERE compte_id = $1", [id])
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: `cs_p_${id}`, metadata: { compte_id: id, offre_stripe: "mois", payeur: "parent", lien_id: rows[0].id } }) as never)
    expect((await appeler("POST", "/v1/paiement/confirmer", { session: `cs_p_${id}`, jeton })).corps.actif).toBe(true)
    expect((await droitOuvert(id))?.payeur).toBe("parent")
    expect((await appeler("GET", `/v1/parent/${jeton}`)).corps.etat).toBe("utilise")
  })
  it("le jeton d'un autre lien ne confirme pas cette session", async () => {
    const a = await lien()
    const b = await lien()
    const { rows } = await base().query<{ id: string }>("SELECT id FROM liens_parent WHERE compte_id = $1", [a.id])
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: "cs_x", metadata: { compte_id: a.id, offre_stripe: "mois", lien_id: rows[0].id } }) as never)
    expect((await appeler("POST", "/v1/paiement/confirmer", { session: "cs_x", jeton: b.jeton })).statut).toBe(403)
    expect(await droitOuvert(a.id)).toBeNull()
  })
})

describe("suppression d'un compte payant", () => {
  it("résilie chez Stripe avant d'effacer, et n'efface pas si Stripe refuse", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    await base().query("INSERT INTO droits (compte_id, source, offre, stripe_abonnement, cle_idempotence) VALUES ($1, 'paiement', 'mois', 'sub_z', $2)", [id, `z-${id}`])
    const annuler = vi.spyOn(stripe().subscriptions, "cancel").mockRejectedValueOnce(new Error("Stripe en panne"))
    expect((await appeler("DELETE", "/v1/compte", undefined, cookie)).statut).toBeGreaterThanOrEqual(500)
    const { rows } = await base().query("SELECT count(*)::int AS n FROM comptes WHERE id = $1", [id])
    expect(rows[0].n).toBe(1)
    annuler.mockResolvedValue({} as never)
    expect((await appeler("DELETE", "/v1/compte", undefined, cookie)).statut).toBe(200)
    expect(annuler).toHaveBeenCalledWith("sub_z")
  })
})

/** Règle 9 : sous chaque levier, le dégât doit se produire. Si un de ces tests rougit, le contrôle d'au-dessus ne prouve plus rien. */
describe("falsification", () => {
  const saboter = (s: string) => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = s
  }
  it("mineur_sans_accord : le mineur obtient une session", async () => {
    const { cookie } = await eleve(MINEUR)
    doublerPrix()
    doublerSession()
    saboter("mineur_sans_accord")
    expect((await appeler("POST", "/v1/paiement/session", { offre: "mois" }, cookie)).statut).toBe(200)
  })
  it("double_achat : un compte abonné repaie", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    await base().query("INSERT INTO droits (compte_id, source, offre, cle_idempotence) VALUES ($1, 'paiement', 'mois', $2)", [id, `f-${id}`])
    doublerPrix()
    doublerSession()
    saboter("double_achat")
    expect((await appeler("POST", "/v1/paiement/session", { offre: "mois" }, cookie)).statut).toBe(200)
  })
  it("session_autre_compte : le droit d'un autre s'ouvre", async () => {
    const a = await eleve(MAJEUR)
    const b = await eleve(MAJEUR)
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: `cs_s_${a.id}`, metadata: { compte_id: a.id, offre_stripe: "mois" } }) as never)
    saboter("session_autre_compte")
    await appeler("POST", "/v1/paiement/confirmer", { session: `cs_s_${a.id}` }, b.cookie)
    expect(await droitOuvert(a.id)).not.toBeNull()
  })
  it("droit_sans_paiement : une session impayée ouvre le droit", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(session({ id: `cs_i_${id}`, status: "open", payment_status: "unpaid", metadata: { compte_id: id, offre_stripe: "mois" } }) as never)
    saboter("droit_sans_paiement")
    await appeler("POST", "/v1/paiement/confirmer", { session: `cs_i_${id}` }, cookie)
    expect(await droitOuvert(id)).not.toBeNull()
  })
  it("webhook_sans_signature : une fausse signature ouvre le droit", async () => {
    const { id } = await eleve(MAJEUR)
    saboter("webhook_sans_signature")
    const r = await webhook({ id: `evt_s_${id}`, object: "event", type: "checkout.session.completed", data: { object: session({ id: `cs_w_${id}`, metadata: { compte_id: id, offre_stripe: "mois" } }) } }, "whsec_autre")
    expect(r.status).toBe(200)
    expect(await droitOuvert(id)).not.toBeNull()
  })
  it("suppression_sans_resilier : le compte part, l'abonnement n'est pas résilié", async () => {
    const { cookie, id } = await eleve(MAJEUR)
    await base().query("INSERT INTO droits (compte_id, source, offre, stripe_abonnement, cle_idempotence) VALUES ($1, 'paiement', 'mois', 'sub_f', $2)", [id, `sf-${id}`])
    const annuler = vi.spyOn(stripe().subscriptions, "cancel").mockResolvedValue({} as never)
    saboter("suppression_sans_resilier")
    expect((await appeler("DELETE", "/v1/compte", undefined, cookie)).statut).toBe(200)
    expect(annuler).not.toHaveBeenCalled()
  })
})

/**
 * Les e-mails de paiement, sur les événements réels d'un abonnement de test (sonde du 05/11, API 2026-10-28, horloge de test Stripe, carte qui échoue au débit). Seuls l'identifiant de l'événement et celui de
 * l'abonnement sont remplacés. Une forme inventée aurait pris `invoice.subscription`, qui n'existe plus.
 */
describe("e-mails de paiement", () => {
  type Reel = keyof typeof REELS
  let suite = 0
  const reel = (nom: Reel, sub: string) => {
    const brut = REELS[nom].data.object.object === "invoice" ? (REELS[nom].data.object as { parent: { subscription_details: { subscription: string } } }).parent.subscription_details.subscription : (REELS[nom].data.object as { id: string }).id
    return { ...(JSON.parse(JSON.stringify(REELS[nom]).split(brut).join(sub)) as object), id: `evt_${nom}_${++suite}` }
  }
  const lire = async (a: string) => (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a)}`)).corps.courriels as { genre: string; texte: string }[]
  const genres = async (a: string, genre: string) => (await lire(a)).filter((m) => m.genre === genre)
  async function abonne() {
    const e = await eleve(MAJEUR)
    const sub = `sub_mail_${e.id}`
    await webhook({ id: `evt_o_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: session({ id: `cs_m_${e.id}`, subscription: sub, customer: `cus_m_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "mois" } }) } })
    return { ...e, sub }
  }

  // Remerciement d'achat (passe des textes du 08/11, Matteo 14759) : l'élève qui paie lui-même, une fois par paiement.
  const confirmer = (id: string, cookie: string, s: object) => {
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(s as never)
    return appeler("POST", "/v1/paiement/confirmer", { session: (s as { id: string }).id }, cookie)
  }

  it("l'élève qui paie lui-même : un seul remerciement, quels que soient l'ordre, les rejeux et la concurrence", async () => {
    const e = await eleve(MAJEUR)
    const s = session({ id: `cs_merci_${e.id}`, subscription: `sub_merci_${e.id}`, customer: `cus_merci_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "mois", payeur: "eleve" } })
    // Deux retours de page en même temps, puis le webhook, son rejeu à l'identique, et une seconde livraison sous un autre identifiant.
    await Promise.all([confirmer(e.id, e.cookie, s), confirmer(e.id, e.cookie, s)])
    await webhook({ id: `evt_merci_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: s } })
    await webhook({ id: `evt_merci_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: s } })
    await webhook({ id: `evt_merci_b_${e.id}`, object: "event", type: "checkout.session.async_payment_succeeded", data: { object: s } })
    const m = await genres(e.email, "merci_achat")
    expect(m).toHaveLength(1)
    expect(m[0].texte).toContain("Votre accès Premium est disponible")
  })

  it("un pack payé par l'élève : le remerciement nomme le pack", async () => {
    const e = await eleve(MAJEUR)
    await webhook({ id: `evt_pack_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: session({ id: `cs_pack_${e.id}`, subscription: null, customer: `cus_pack_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "pack_parcoursup", payeur: "eleve" } }) } })
    expect((await genres(e.email, "merci_achat"))[0].texte).toContain("Votre Pack Parcoursup est disponible")
  })

  it("le parent paie : l'élève ne reçoit aucun remerciement", async () => {
    const e = await eleve(MINEUR)
    await webhook({ id: `evt_merci_p_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: session({ id: `cs_merci_p_${e.id}`, subscription: `sub_merci_p_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "mois", payeur: "parent" } }) } })
    expect(await droitOuvert(e.id)).not.toBeNull()
    expect(await genres(e.email, "merci_achat")).toEqual([])
  })

  it("levier : `merci_sans_garde` renvoie le remerciement à chaque confirmation du même paiement", async () => {
    const e = await eleve(MAJEUR)
    const s = session({ id: `cs_merci_l_${e.id}`, subscription: `sub_merci_l_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "mois", payeur: "eleve" } })
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "merci_sans_garde"
    await confirmer(e.id, e.cookie, s)
    await confirmer(e.id, e.cookie, s)
    delete process.env.CLAIRIERE_SABOTAGE_COMPTES
    expect((await genres(e.email, "merci_achat")).length).toBeGreaterThan(1)
  })

  it("renouvellement refusé : un e-mail, qui parle de changer de carte, et le droit reste", async () => {
    const a = await abonne()
    expect((await webhook(reel("refus", a.sub))).status).toBe(200)
    const m = await genres(a.email, "renouvellement_refuse")
    expect(m).toHaveLength(1)
    expect(m[0].texte).toContain("changer de carte")
    expect(await droitOuvert(a.id)).not.toBeNull()
  })

  it("les relances d'une même facture et un premier paiement refusé n'envoient rien", async () => {
    const a = await abonne()
    const relance = reel("refus", a.sub) as unknown as { data: { object: { attempt_count: number } } }
    relance.data.object.attempt_count = 2
    await webhook(relance)
    const premier = reel("refus", a.sub) as unknown as { data: { object: { billing_reason: string } } }
    premier.data.object.billing_reason = "subscription_create"
    await webhook(premier)
    expect(await genres(a.email, "renouvellement_refuse")).toEqual([])
  })

  it("résiliation : un e-mail avec la date ; la reprise et un autre changement n'en envoient pas", async () => {
    const a = await abonne()
    await webhook(reel("autre_changement", a.sub))
    await webhook(reel("reprise", a.sub))
    expect(await genres(a.email, "resiliation")).toEqual([])
    await webhook(reel("resiliation", a.sub))
    const m = await genres(a.email, "resiliation")
    expect(m).toHaveLength(1)
    expect(m[0].texte).toMatch(/prendra fin le \d{2}\/\d{2}\/\d{4}/)
  })

  it("fin d'accès : un e-mail, et le droit se ferme", async () => {
    const a = await abonne()
    await webhook(reel("fin", a.sub))
    expect(await droitOuvert(a.id)).toBeNull()
    expect(await genres(a.email, "fin_acces")).toHaveLength(1)
  })

  it("une seule fin d'accès, que la tâche quotidienne ou le webhook arrive le premier", async () => {
    const a = await abonne()
    await base().query("UPDATE droits SET fin_le = now() - interval '1 minute' WHERE compte_id = $1", [a.id])
    await fermerDroitsExpires()
    await webhook(reel("fin", a.sub))
    expect(await genres(a.email, "fin_acces")).toHaveLength(1)
    const b = await abonne()
    await webhook(reel("fin", b.sub))
    await base().query("UPDATE droits SET fin_le = now() - interval '1 minute' WHERE compte_id = $1", [b.id])
    await fermerDroitsExpires()
    expect(await genres(b.email, "fin_acces")).toHaveLength(1)
  })

  it("la même livraison deux fois, ou deux ensemble : un seul e-mail", async () => {
    const a = await abonne()
    const e = reel("resiliation", a.sub)
    await webhook(e)
    await webhook(e)
    const b = await abonne()
    const f = reel("refus", b.sub)
    await Promise.all([webhook(f), webhook(f)])
    expect(await genres(a.email, "resiliation")).toHaveLength(1)
    expect(await genres(b.email, "renouvellement_refuse")).toHaveLength(1)
  })

  it("levier : `courriels_paiement_sans_garde` envoie à chaque livraison concurrente ou tardive", async () => {
    const a = await abonne()
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "courriels_paiement_sans_garde"
    await webhook(reel("fin", a.sub))
    await webhook(reel("fin", a.sub))
    delete process.env.CLAIRIERE_SABOTAGE_COMPTES
    expect((await genres(a.email, "fin_acces")).length).toBeGreaterThan(1)
  })

  // La vraie séquence d'une résiliation (ordre 2026-12-05-1925) : Stripe supprime l'abonnement à la fin de période, donc après
  // `fin_le`, et le webhook arrive avant ou après la tâche quotidienne. Avant, le test livrait `deleted` pendant la période, ce que
  // Stripe ne fait pas : vert tant que la date figée de l'événement réel (05/12/2026 05:25Z) était à venir, et le défaut de la prod
  // (la tâche ne prévenait pas le parent) ne se voyait pas. La période est échue par la base, pas par la date du jour.
  async function parentQuiResilie(ordre: "tache_puis_webhook" | "webhook_puis_tache") {
    const e = await eleve(MINEUR)
    const sub = `sub_p_${ordre}_${e.id}`
    const parent = `parent-${e.id.slice(0, 8)}@exemple.test`.toLowerCase()
    await base().query("INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le, etat) VALUES ($1, $2, $3, $4, 'mois', now() + interval '7 days', 'paye')", [`lien-${e.id}`, `h-${e.id}`, e.id, parent])
    await webhook({ id: `evt_op_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: session({ id: `cs_p_${e.id}`, subscription: sub, customer: `cus_p_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "mois", payeur: "parent" } }) } })
    await webhook(reel("refus", sub))
    await webhook(reel("resiliation", sub))
    await base().query("UPDATE droits SET fin_le = now() - interval '1 minute' WHERE compte_id = $1 AND ferme_le IS NULL", [e.id])
    if (ordre === "tache_puis_webhook") {
      await fermerDroitsExpires()
      await webhook(reel("fin", sub))
    } else {
      await webhook(reel("fin", sub))
      await fermerDroitsExpires()
    }
    return { e, parent }
  }

  for (const ordre of ["tache_puis_webhook", "webhook_puis_tache"] as const)
    it(`un parent paie : il est prévenu jusqu'à la fin, et l'élève ne reçoit pas de geste qu'il ne peut pas faire (${ordre})`, async () => {
      const { e, parent } = await parentQuiResilie(ordre)
      expect((await lire(parent)).map((m) => m.genre).sort()).toEqual(["parent_fin_acces", "parent_renouvellement_refuse", "parent_resiliation"])
      expect(await genres(e.email, "fin_acces")).toHaveLength(1)
      const refus = await genres(e.email, "renouvellement_refuse")
      expect(refus).toHaveLength(1)
      expect(refus[0].texte).not.toContain("changer de carte")
    })

  it("un parent paie, son lien payé est introuvable à la fin : le droit se ferme, l'élève est prévenu, le journal le dit sans adresse", async () => {
    const e = await eleve(MINEUR)
    const sub = `sub_pi_${e.id}`
    const parent = `pi-${e.id.slice(0, 8)}@exemple.test`.toLowerCase()
    await base().query("INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le, etat) VALUES ($1, $2, $3, $4, 'mois', now() + interval '7 days', 'paye')", [`lien-pi-${e.id}`, `hpi-${e.id}`, e.id, parent])
    await webhook({ id: `evt_opi_${e.id}`, object: "event", type: "checkout.session.completed", data: { object: session({ id: `cs_pi_${e.id}`, subscription: sub, customer: `cus_pi_${e.id}`, metadata: { compte_id: e.id, offre_stripe: "mois", payeur: "parent" } }) } })
    await webhook(reel("resiliation", sub))
    await base().query("DELETE FROM liens_parent WHERE compte_id = $1", [e.id])
    await base().query("UPDATE droits SET fin_le = now() - interval '1 minute' WHERE compte_id = $1 AND ferme_le IS NULL", [e.id])
    const journal = vi.spyOn(console, "warn").mockImplementation(() => {})
    await expect(fermerDroitsExpires()).resolves.toBeGreaterThanOrEqual(1)
    const lignes = journal.mock.calls.map((c) => String(c[0]))
    journal.mockRestore()
    expect(await droitOuvert(e.id)).toBeNull()
    expect(await genres(e.email, "fin_acces")).toHaveLength(1)
    expect((await lire(parent)).map((m) => m.genre)).not.toContain("parent_fin_acces")
    const alerte = lignes.find((l) => l.includes("lien payé introuvable"))
    expect(alerte).toBeDefined()
    expect(alerte).not.toContain(parent)
  })

  it("levier : `fin_tache_sans_parent` laisse le parent sans nouvelles à la fin", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "fin_tache_sans_parent"
    try {
      const { parent } = await parentQuiResilie("webhook_puis_tache")
      expect((await lire(parent)).map((m) => m.genre)).not.toContain("parent_fin_acces")
    } finally {
      delete process.env.CLAIRIERE_SABOTAGE_COMPTES
    }
  })

  it("le transport en panne : le droit est à jour, Stripe ne rejoue pas, Matteo est prévenu au journal", async () => {
    const a = await abonne()
    const journal = vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
    process.env.CLAIRIERE_COURRIEL = "brevo"
    delete process.env.BREVO_CLE_API
    const r = await webhook(reel("fin", a.sub))
    process.env.CLAIRIERE_COURRIEL = "affiche"
    expect(r.status).toBe(200)
    expect(await droitOuvert(a.id)).toBeNull()
    const alerte = journal.mock.calls.map((c) => String(c[0])).find((l) => l.includes("courriel-paiement"))
    expect(alerte).toContain("fin_acces")
    expect(alerte).not.toContain(a.email)
  })

  it("un compte supprimé entre-temps : personne à prévenir, aucune erreur", async () => {
    const a = await abonne()
    await base().query("DELETE FROM comptes WHERE id = $1", [a.id])
    expect((await webhook(reel("fin", a.sub))).status).toBe(200)
    expect(await lire(a.email)).toEqual(expect.not.arrayContaining([expect.objectContaining({ genre: "fin_acces" })]))
  })
})

