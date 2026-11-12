// @vitest-environment node
/**
 * La page Relecture côté site (`/api/v1/console/relecture`, ordre 2026-11-12-1325), sur un vrai PostgreSQL et par les vraies routes ; les copies
 * sont créées par le vrai chemin (question, avis, copie). Garanties : la liste n'a pas de texte ; la lecture est déchiffrée ici et journalisée ;
 * rien ne mène à un compte (ni cle_eleve, ni id, ni adresse, ni conversation du compte) ; annoter et « fuite » sont des gestes journalisés ;
 * « fuite » retire toute la conversation et refuse la suite. Leviers : relecture_lecture_sans_journal, relecture_fuite_partielle (règle 9).
 */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { cleEleve } from "../copies"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const V = JSON.parse(readFileSync("docs/comptes/CONTRACT-vecteurs-relecture.json", "utf8"))
const CP1 = JSON.parse(V.copies.find((c: { id: string }) => c.id === "CP1").corps)
const SECRET = "secret-console-de-test"
const ADRESSE_MATTEO = "matteo-console@exemple.test"
const TEXTE_DU_COMPTE = "PHRASE-DE-LA-CONVERSATION-DU-COMPTE-JAMAIS-LUE"

let supprimer: () => Promise<void>
let url: string
let suivant = 0
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

const recus: string[] = []
beforeEach(async () => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  delete process.env.ORIENTIA_API_KEY
  process.env.CLAIRIERE_CONSOLE_SECRET = SECRET
  process.env.CLAIRIERE_CONSOLE_EMAIL = ADRESSE_MATTEO
  process.env.CLAIRIERE_RELECTURE = "on"
  process.env.CLAIRIERE_COPIE_SECRET = "secret-de-test-copie"
  process.env.CLAIRIERE_CLE_RELECTURE = Buffer.alloc(32, 5).toString("base64")
  process.env.CLAIRIERE_RELECTURE_SECRET = "secret-de-test-relecture"
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    if (!String(u).startsWith("http://moteur.test")) return vrai(u, init)
    const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
    recus.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")).tour_id)
    return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
  }))
  await base().query("TRUNCATE copies, conversations_ecartees, conversations_sensibles, relecture_refus, journal_console, plafonds_visiteurs")
})
afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  for (const v of ["CLAIRIERE_RELECTURE", "CLAIRIERE_COPIE_SECRET", "CLAIRIERE_CLE_RELECTURE", "CLAIRIERE_RELECTURE_SECRET", "CLAIRIERE_SABOTAGE_COMPTES"]) delete process.env[v]
  oublierAuth()
  await base().query("DELETE FROM console_codes")
  await base().query("DELETE FROM envois_codes WHERE cle LIKE 'console-%'")
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

const C = (chemin: string) => `/v1/console${chemin}`
const avecSecret = (session?: string) => ({ authorization: `Bearer ${SECRET}`, ...(session ? { "x-console-session": session } : {}) })
async function ouvrirSession(): Promise<string> {
  await appeler("POST", C("/connexion/demander"), {}, null, avecSecret())
  const r = await appeler("GET", `/dev/courriels?a=${encodeURIComponent(ADRESSE_MATTEO)}`)
  const code = /(\d{6})/.exec(r.corps.courriels[0]?.sujet ?? "")?.[1]
  const v = await appeler("POST", C("/connexion/verifier"), { code }, null, avecSecret())
  if (v.statut !== 200) throw new Error(`session refusée : ${v.statut}`)
  return v.corps.session
}
const signer = (corps: string, secret: string) => {
  const t = Math.floor(Date.now() / 1000)
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}`
}
async function poster(chemin: string, corps: string, entete: string, secret: string) {
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request(`http://front.test/api${chemin}`, { method: "POST", headers: { "content-type": "application/json", [entete]: signer(corps, secret) }, body: corps }))).status
}
/** Un tour posé, soldé, copié avec ce thème ; rend rien, la copie est en base. */
async function tourCopie(cookie: string, cid: string, theme = "chances") {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences ?", conversation_id: cid, tour_cle: `cle-relecture-${++suivant}` }, cookie)
  await r.brut.text()
  const tour = recus.at(-1)!
  const avis = JSON.stringify({ v: 2, tour_id: tour, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2v", latence_s: 1, theme, sante_ecartee: false, outils: [], fiches_lues: 0, rien_trouve: false, reformulation: false })
  expect(await poster("/v1/moteur/avis", avis, "x-clairiere-avis", "secret-de-test-avis")).toBe(200)
  expect(await poster("/v1/moteur/copie", JSON.stringify({ ...CP1, tour_id: tour, theme }), "x-clairiere-copie", "secret-de-test-copie")).toBe(204)
}
const lister = async (s: string, q = "") => (await appeler("GET", C(`/relecture${q}`), undefined, null, avecSecret(s))).corps
const journal = async () => (await base().query("SELECT action, compte_id, details FROM journal_console WHERE action LIKE '%relecture%' ORDER BY id")).rows

async function deuxConversations() {
  const a = await inscrire("1990-05-14", "Licence 3", "Droit")
  const b = await inscrire("1991-02-02", "Terminale", "Générale")
  await tourCopie(a.cookie, "conversation-relecture-a", "chances")
  await tourCopie(a.cookie, "conversation-relecture-a", "bourses")
  await tourCopie(b.cookie, "conversation-relecture-b", "parcoursup")
  return { a, b }
}

describe("la liste", () => {
  it("une ligne par conversation, sans texte, filtrable par thème, classe et version", async () => {
    await deuxConversations()
    const s = await ouvrirSession()
    const l = await lister(s)
    expect(l.total).toBe(2)
    expect(l.conversations.map((x: { tours: number }) => x.tours).sort()).toEqual([1, 2])
    expect(JSON.stringify(l)).not.toContain(CP1.question.slice(0, 30))
    expect((await lister(s, "?theme=bourses")).conversations).toMatchObject([{ tours: 2, themes: ["bourses", "chances"] }])
    expect((await lister(s, "?classe=Terminale")).total).toBe(1)
    expect((await lister(s, "?version=autre")).total).toBe(0)
  })
})

describe("la lecture", () => {
  it("déchiffrée côté site, tour par tour, journalisée sans compte ; rien qui mène au compte", async () => {
    const { a } = await deuxConversations()
    await appeler("PUT", "/v1/conversations/conversation-relecture-a", {
      donnees: { id: "conversation-relecture-a", title: "t", createdAt: "2026-11-12T10:00:00.000Z", updatedAt: "2026-11-12T10:00:00.000Z", messages: [{ id: "m1", role: "user", content: TEXTE_DU_COMPTE, createdAt: "2026-11-12T10:00:00.000Z" }] },
      modifie_le: "2026-11-12T10:00:00.000Z",
    }, a.cookie)
    const s = await ouvrirSession()
    const cle = (await lister(s, "?theme=bourses")).conversations[0].cle
    const r = await appeler("GET", C(`/relecture/${cle}`), undefined, null, avecSecret(s))
    expect(r.statut).toBe(200)
    expect(r.corps.tours.map((t: { rang: number; theme: string }) => [t.rang, t.theme])).toEqual([[1, "chances"], [2, "bourses"]])
    expect(r.corps.tours[0]).toMatchObject({ question: CP1.question, reponse: CP1.reponse, etapes: CP1.etapes, classe: "Licence 3" })
    const texte = JSON.stringify(r.corps)
    for (const interdit of [a.id, a.email, cleEleve(a.id), TEXTE_DU_COMPTE, "contenu_chiffre"]) expect(texte).not.toContain(interdit)
    // Témoin : la conversation du compte existe bien en base, sinon son absence ne dirait rien.
    expect((await base().query("SELECT count(*)::int AS n FROM conversations WHERE compte_id = $1", [a.id])).rows[0].n).toBe(1)
    expect(await journal()).toEqual([{ action: "lecture_relecture", compte_id: null, details: { conversation: cle.slice(0, 12) } }])
  })

  it("inconnue ou mal formée : 404, sans ligne de journal", async () => {
    const s = await ouvrirSession()
    expect((await appeler("GET", C("/relecture/inconnue-mais-bien-formee-00000000"), undefined, null, avecSecret(s))).statut).toBe(404)
    expect((await appeler("GET", C("/relecture/:cle"), undefined, null, avecSecret(s))).statut).toBe(404)
    expect(await journal()).toEqual([])
  })

  it("la porte : sans session, rien", async () => {
    await deuxConversations()
    expect((await appeler("GET", C("/relecture"), undefined, null, avecSecret())).statut).toBe(401)
  })
})

describe("les gestes", () => {
  it("annoter : statut et note d'un tour, relus dans la lecture et comptés dans la liste ; journalisé", async () => {
    await deuxConversations()
    const s = await ouvrirSession()
    const cle = (await lister(s, "?theme=bourses")).conversations[0].cle
    expect((await appeler("POST", C(`/relecture/${cle}/annoter`), { rang: 2, statut: "a_corriger", note: "Les bourses du Crous : date fausse." }, null, avecSecret(s))).statut).toBe(200)
    const lu = (await appeler("GET", C(`/relecture/${cle}`), undefined, null, avecSecret(s))).corps
    expect(lu.tours[1]).toMatchObject({ statut: "a_corriger", note: "Les bourses du Crous : date fausse." })
    expect((await lister(s, "?theme=bourses")).conversations[0]).toMatchObject({ a_corriger: 1, a_lire: 1 })
    expect((await appeler("POST", C(`/relecture/${cle}/annoter`), { rang: 2, statut: "inconnu" }, null, avecSecret(s))).statut).toBe(400)
    expect((await appeler("POST", C(`/relecture/${cle}/annoter`), { rang: 9, statut: "bien" }, null, avecSecret(s))).statut).toBe(404)
    expect((await journal()).map((j) => [j.action, j.details])).toEqual([
      ["annotation_relecture", { conversation: cle.slice(0, 12), rang: 2, statut: "a_corriger", note: "écrite" }],
      ["lecture_relecture", { conversation: cle.slice(0, 12) }],
    ])
  })

  it("fuite : toute la conversation part, la suite est refusée, la fuite est comptée et journalisée", async () => {
    const { a } = await deuxConversations()
    const s = await ouvrirSession()
    const cle = (await lister(s, "?theme=bourses")).conversations[0].cle
    expect((await appeler("POST", C(`/relecture/${cle}/fuite`), {}, null, avecSecret(s))).corps).toEqual({ ok: true, tours_effaces: 2 })
    expect((await lister(s)).total).toBe(1)
    await tourCopie(a.cookie, "conversation-relecture-a", "choisir")
    expect((await lister(s)).total).toBe(1)
    const refus = Object.fromEntries((await base().query("SELECT motif, nombre FROM relecture_refus")).rows.map((r) => [r.motif, r.nombre]))
    expect(refus).toEqual({ fuite: 1, ecartee: 1 })
    expect((await journal()).map((j) => j.action)).toEqual(["fuite_relecture"])
    expect((await appeler("POST", C(`/relecture/${cle}/fuite`), {}, null, avecSecret(s))).statut).toBe(404)
  })
})

describe("leviers (règle 9) : chaque garantie rougit sur son défaut", () => {
  it("relecture_lecture_sans_journal : la lecture ne laisse pas de ligne", async () => {
    await deuxConversations()
    const s = await ouvrirSession()
    const cle = (await lister(s)).conversations[0].cle
    saboter("relecture_lecture_sans_journal")
    expect((await appeler("GET", C(`/relecture/${cle}`), undefined, null, avecSecret(s))).statut).toBe(200)
    expect(await journal()).toEqual([])
  })

  it("relecture_fuite_partielle : un tour de la conversation reste", async () => {
    await deuxConversations()
    const s = await ouvrirSession()
    const cle = (await lister(s, "?theme=bourses")).conversations[0].cle
    saboter("relecture_fuite_partielle")
    await appeler("POST", C(`/relecture/${cle}/fuite`), {}, null, avecSecret(s))
    expect((await base().query("SELECT count(*)::int AS n FROM copies WHERE cle_conversation = $1", [cle])).rows[0].n).toBe(1)
  })
})
