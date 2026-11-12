// @vitest-environment node
/**
 * Les conversations gardées (ordre 2026-11-12-1325, lot 3 ; contrat v2, sections 12.1, 12.3 et 12.4), sur un vrai PostgreSQL et par les vraies
 * routes ; seul le moteur est doublé. Garanties : rien sans CLAIRIERE_RELECTURE ; une copie n'est écrite que si TOUT tient en base (tour soldé
 * par une réponse, compte, case, conversation non marquée, filet) ; chiffrée, sans rien en clair qui mène au compte ou au tour ; chaque
 * effacement (décocher, suppression du compte, détresse, santé, panne sans avis, 12 mois) ; le bit du billet. Leviers (règle 9) :
 * copie_sans_case, copie_apres_detresse, decocher_sans_effacer, copie_en_clair.
 */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { dechiffrer } from "../chiffre"
import { solderToutesPannes } from "../compteur"
import { cleConversation, cleEleve, contexteCopie, purgerCopies } from "../copies"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const V = JSON.parse(readFileSync("docs/comptes/CONTRACT-vecteurs-relecture.json", "utf8"))
const CP1 = JSON.parse(V.copies.find((c: { id: string }) => c.id === "CP1").corps)
const CLE_TEXTE = Buffer.alloc(32, 5)

let supprimer: () => Promise<void>
let url: string
let suivant = 0
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

type Charge = { tour_id: string; relecture?: boolean }
let recus: Charge[] = []
beforeEach(async () => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  delete process.env.ORIENTIA_API_KEY
  process.env.CLAIRIERE_RELECTURE = "on"
  process.env.CLAIRIERE_COPIE_SECRET = "secret-de-test-copie"
  process.env.CLAIRIERE_CLE_RELECTURE = CLE_TEXTE.toString("base64")
  process.env.CLAIRIERE_RELECTURE_SECRET = "secret-de-test-relecture"
  recus = []
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    if (!String(u).startsWith("http://moteur.test")) return vrai(u, init)
    const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
    recus.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")))
    return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
  }))
  // La marque de détresse survit à son test (conversations_sensibles) : sans ce ménage, la conversation par défaut refuserait tout ensuite.
  await base().query("TRUNCATE copies, conversations_ecartees, conversations_sensibles, relecture_refus, plafonds_visiteurs")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  for (const v of ["CLAIRIERE_RELECTURE", "CLAIRIERE_COPIE_SECRET", "CLAIRIERE_CLE_RELECTURE", "CLAIRIERE_RELECTURE_SECRET", "CLAIRIERE_SABOTAGE_COMPTES"]) delete process.env[v]
  oublierAuth()
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)
const MAJEUR = "1990-05-14"

async function poserQuestion(cookie: string | null, cid = "conversation-copies-01") {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: cid, tour_cle: `tour-cle-${++suivant}-000` }, cookie, { "x-vercel-forwarded-for": `203.0.113.${(suivant % 250) + 1}` })
  await r.brut.text()
  return recus.at(-1)!
}
const signer = (corps: string, secret: string) => {
  const t = Math.floor(Date.now() / 1000)
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}`
}
async function avis(tourId: string, champs: Record<string, unknown> = {}) {
  const corps = JSON.stringify({ v: 2, tour_id: tourId, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2v", latence_s: 1, theme: "chances", sante_ecartee: false, outils: [], fiches_lues: 0, rien_trouve: false, reformulation: false, ...champs })
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": signer(corps, "secret-de-test-avis") }, body: corps }))).status
}
async function copier(tourId: string, champs: Record<string, unknown> = {}, secret = "secret-de-test-copie") {
  const corps = JSON.stringify({ ...CP1, tour_id: tourId, ...champs })
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/copie", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-copie": signer(corps, secret) }, body: corps }))).status
}
const copies = async () => (await base().query("SELECT * FROM copies ORDER BY cle_conversation, rang")).rows
const refus = async () => Object.fromEntries((await base().query("SELECT motif, nombre FROM relecture_refus")).rows.map((r) => [r.motif, r.nombre]))
/** Un tour posé, soldé par un avis, puis copié. */
async function tourCopie(cookie: string, cid?: string) {
  const { tour_id } = await poserQuestion(cookie, cid)
  expect(await avis(tour_id)).toBe(200)
  expect(await copier(tour_id)).toBe(204)
  return tour_id
}

describe("réception", () => {
  it("sans CLAIRIERE_RELECTURE : 204, rien d'écrit", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    const { tour_id } = await poserQuestion(c.cookie)
    await avis(tour_id)
    delete process.env.CLAIRIERE_RELECTURE
    expect(await copier(tour_id)).toBe(204)
    expect(await copies()).toEqual([])
  })

  it("tout tient : une ligne chiffrée, des clés opaques, rien qui mène au compte ni au tour", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    const tour = await tourCopie(c.cookie)
    const [l, ...reste] = await copies()
    expect(reste).toEqual([])
    const { rows } = await base().query("SELECT conversation_hache, copie FROM tours WHERE tour_id = $1", [tour])
    expect(rows[0].copie).toBe(true)
    expect(l).toMatchObject({ cle_eleve: cleEleve(c.id), cle_conversation: cleConversation(rows[0].conversation_hache), rang: 1, theme: "chances", classe: "Licence 3", consigne_classement_sha: CP1.consigne_classement_sha, caviardage_sha: CP1.caviardage_sha })
    const brut = JSON.stringify(l)
    for (const interdit of [c.id, c.email, tour, rows[0].conversation_hache, CP1.question.slice(0, 30)]) expect(brut).not.toContain(interdit)
    const texte = JSON.parse(dechiffrer(l.contenu_chiffre, CLE_TEXTE, contexteCopie(l.cle_conversation, 1)))
    expect(texte).toMatchObject({ question: CP1.question, reponse: CP1.reponse, etapes: CP1.etapes })
  })

  it("la conversation se reconstitue par sa clé et son rang", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    await tourCopie(c.cookie)
    expect((await copies()).map((l) => l.rang)).toEqual([1, 2])
  })

  it("refus, sans rien écrire : déjà copié, pas encore soldé, réponse en panne, signature des avis", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    const tour = await tourCopie(c.cookie)
    expect(await copier(tour)).toBe(204)
    const { tour_id: sansAvis } = await poserQuestion(c.cookie)
    expect(await copier(sansAvis)).toBe(204)
    const { tour_id: enPanne } = await poserQuestion(c.cookie)
    await avis(enPanne, { fin: "erreur", erreur: "MODELE_EN_PANNE" })
    expect(await copier(enPanne)).toBe(204)
    expect(await copier(sansAvis, {}, "secret-de-test-avis")).toBe(401)
    expect(await copies()).toHaveLength(1)
    expect(await refus()).toEqual({ deja_copie: 1, tour: 2 })
  })

  it("le filet : une adresse e-mail restée dans le texte, refusée et comptée", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    const { tour_id } = await poserQuestion(c.cookie)
    await avis(tour_id)
    expect(await copier(tour_id, { question: "Mon mail c'est lea.martin93@exemple.fr, la licence de psycho ?" })).toBe(204)
    expect(await copies()).toEqual([])
    expect(await refus()).toEqual({ filet: 1 })
  })

  it("la case : un majeur qui a décoché, un 15-17 ans qui n'a pas coché, un visiteur", async () => {
    const decoche = await inscrire(MAJEUR, "Licence 3", "Droit")
    await appeler("PATCH", "/v1/profil", { relecture: false }, decoche.cookie)
    const mineur = await inscrire("2010-01-10")
    for (const cookie of [decoche.cookie, mineur.cookie, null]) {
      const { tour_id } = await poserQuestion(cookie)
      await avis(tour_id)
      expect(await copier(tour_id)).toBe(204)
    }
    expect(await copies()).toEqual([])
    expect(await refus()).toEqual({ case: 2, sans_compte: 1 })
  })
})

describe("effacements", () => {
  it("décocher : ses copies partent, dans la même requête", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)
    expect(await copies()).toEqual([])
  })

  it("supprimer son compte : ses copies partent, celles d'un autre restent", async () => {
    const a = await inscrire(MAJEUR, "Licence 3", "Droit")
    const b = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(a.cookie, "conversation-de-a-01")
    await tourCopie(b.cookie, "conversation-de-b-01")
    expect((await appeler("DELETE", "/v1/compte", undefined, a.cookie)).statut).toBe(200)
    expect((await copies()).map((l) => l.cle_eleve)).toEqual([cleEleve(b.id)])
  })

  it("une détresse plus loin : la conversation part, la suivante est refusée", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    const { tour_id: detresse } = await poserQuestion(c.cookie)
    expect(await avis(detresse, { sensible: true, theme: "hors_sujet" })).toBe(200)
    expect(await copies()).toEqual([])
    const { tour_id: apres } = await poserQuestion(c.cookie)
    await avis(apres)
    expect(await copier(apres)).toBe(204)
    expect(await copies()).toEqual([])
    expect(await refus()).toEqual({ detresse: 1 })
  })

  it("la santé plus loin : la conversation part, marquée, la suivante est refusée ; une autre conversation reste", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie, "conversation-autre-01")
    await tourCopie(c.cookie)
    const { tour_id: sante } = await poserQuestion(c.cookie)
    expect(await avis(sante, { sante_ecartee: true })).toBe(200)
    expect(await copies()).toHaveLength(1)
    const { tour_id: apres } = await poserQuestion(c.cookie)
    await avis(apres)
    expect(await copier(apres)).toBe(204)
    expect(await copies()).toHaveLength(1)
    expect(await refus()).toEqual({ ecartee: 1 })
  })

  it("un tour soldé en panne sans avis : les copies de sa conversation partent", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    const { tour_id: perdu } = await poserQuestion(c.cookie)
    await base().query("UPDATE tours SET cree_le = now() - interval '1 hour' WHERE tour_id = $1", [perdu])
    await solderToutesPannes()
    expect(await copies()).toEqual([])
  })

  it("12 mois : la tâche efface les copies trop vieilles, pas les autres", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    await tourCopie(c.cookie)
    await base().query("UPDATE copies SET recue_le = recue_le - interval '13 months' WHERE rang = 1")
    expect(await purgerCopies()).toEqual({ effacees: 1 })
    expect((await copies()).map((l) => l.rang)).toEqual([2])
  })
})

describe("secret des clés absent alors que des copies existent", () => {
  it("la suppression du compte échoue fort (jamais un effacement silencieux), le solde d'un avis sensible passe quand même", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    const { tour_id: detresse } = await poserQuestion(c.cookie)
    delete process.env.CLAIRIERE_RELECTURE_SECRET
    expect(await avis(detresse, { sensible: true, theme: "hors_sujet" })).toBe(200)
    expect((await base().query("SELECT etat FROM tours WHERE tour_id = $1", [detresse])).rows[0].etat).toBe("solde")
    expect((await appeler("DELETE", "/v1/compte", undefined, c.cookie)).statut).toBeGreaterThanOrEqual(500)
    expect((await base().query("SELECT count(*)::int AS n FROM comptes WHERE id = $1", [c.id])).rows[0].n).toBe(1)
    expect(await copies()).toHaveLength(1)
  })
})

describe("une erreur SQL pendant l'effacement ne perd jamais le solde", () => {
  it("table des marques absente : l'avis sensible est soldé quand même (point de sauvegarde), et la copie reste", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    const { tour_id: detresse } = await poserQuestion(c.cookie)
    await base().query("ALTER TABLE conversations_ecartees RENAME TO conversations_ecartees_cachee")
    try {
      expect(await avis(detresse, { sensible: true, theme: "hors_sujet" })).toBe(200)
      expect((await base().query("SELECT etat FROM tours WHERE tour_id = $1", [detresse])).rows[0].etat).toBe("solde")
    } finally {
      await base().query("ALTER TABLE conversations_ecartees_cachee RENAME TO conversations_ecartees")
    }
  })
})

describe("le bit du billet (12.1)", () => {
  it("variable posée : vrai pour un majeur, faux après décoche, absent pour un visiteur ; variable absente : absent", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    expect((await poserQuestion(c.cookie)).relecture).toBe(true)
    await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)
    expect((await poserQuestion(c.cookie)).relecture).toBe(false)
    expect("relecture" in (await poserQuestion(null))).toBe(false)
    delete process.env.CLAIRIERE_RELECTURE
    await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)
    expect("relecture" in (await poserQuestion(c.cookie))).toBe(false)
  })
})

describe("leviers (règle 9) : chaque garantie rougit sur son défaut", () => {
  it("copie_sans_case : la copie d'un majeur qui a décoché s'écrit", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)
    saboter("copie_sans_case")
    await tourCopie(c.cookie)
    expect(await copies()).toHaveLength(1)
  })

  it("copie_apres_detresse : une copie s'écrit après une détresse dans la conversation", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    const { tour_id: detresse } = await poserQuestion(c.cookie)
    await avis(detresse, { sensible: true, theme: "hors_sujet" })
    saboter("copie_apres_detresse")
    await tourCopie(c.cookie)
    expect(await copies()).toHaveLength(1)
  })

  it("decocher_sans_effacer : décocher laisse les copies", async () => {
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    saboter("decocher_sans_effacer")
    await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)
    expect(await copies()).toHaveLength(1)
  })

  it("copie_en_clair : la question se lit dans la base", async () => {
    saboter("copie_en_clair")
    const c = await inscrire(MAJEUR, "Licence 3", "Droit")
    await tourCopie(c.cookie)
    expect(JSON.stringify(await copies())).toContain(CP1.question.slice(0, 30))
  })
})
