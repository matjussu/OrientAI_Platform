// @vitest-environment node
/**
 * Le comptage (ordre 2026-11-12-1325, lot 1 ; contrat v2, sections 12.2 et 12.5), sur un vrai PostgreSQL et par les vraies routes ; seul le
 * moteur est doublé. Garanties : rien sans CLAIRIERE_COMPTAGE ; une ligne par tour, jamais deux ; aucune colonne qui mène à quelqu'un
 * (structurelle : lue dans le schéma) ; le comptage ne touche jamais au solde, même table absente ; un signalement neuf compte une fois, par
 * thème rendu. Leviers : comptage_sans_variable, comptage_double, signalement_double (règle 9).
 */
import { createHmac } from "node:crypto"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
let suivant = 0
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

let recus: string[] = []
let signalement: () => Response = () => new Response(JSON.stringify({ id: "s-1", theme: "chances" }), { status: 201, headers: { "content-type": "application/json" } })
beforeEach(async () => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  delete process.env.ORIENTIA_API_KEY
  delete process.env.CLAIRIERE_COMPTAGE
  recus = []
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    if (!String(u).startsWith("http://moteur.test")) return vrai(u, init)
    if (String(u).endsWith("/v2/signalements")) return signalement()
    const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
    recus.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")).tour_id)
    return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
  }))
  await base().query("TRUNCATE comptages, comptages_signalements, plafonds_visiteurs")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_COMPTAGE
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  oublierAuth()
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)
const ouvrir = () => (process.env.CLAIRIERE_COMPTAGE = "on")

const COMPTAGE = { theme: "choisir", sante_ecartee: false, outils: ["trouver_formation", "lire_fiche", "lire_fiche"], fiches_lues: 2, rien_trouve: false, reformulation: true }
async function poserQuestion(cookie: string | null) {
  const ip = `203.0.113.${(++suivant % 250) + 1}`
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: "conversation-comptage-01", tour_cle: `tour-cle-${suivant}-000` }, cookie, { "x-vercel-forwarded-for": ip })
  await r.brut.text()
  return recus.at(-1)!
}
async function avis(champs: Record<string, unknown>) {
  const corps = JSON.stringify({ sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2v", latence_s: 1, ...champs })
  const t = Math.floor(Date.now() / 1000)
  const sig = createHmac("sha256", "secret-de-test-avis").update(`${t}.${corps}`).digest("hex")
  const { POST } = await import("@/app/api/[[...route]]/route")
  const r = await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": `t=${t},v1=${sig}` }, body: corps }))
  return { statut: r.status, corps: await r.json() }
}
const lignes = async () => (await base().query("SELECT * FROM comptages ORDER BY id")).rows
const etat = async (tourId: string) => (await base().query("SELECT etat FROM tours WHERE tour_id = $1", [tourId])).rows[0]?.etat
async function signaler(cookie: string | null) {
  const corps = { conversation_id: "conversation-comptage-01", tour_id: "tour-signale-01", motif: "fausse", detail: "", question: "Quelles licences ?", reponse: "Voici des licences.", version: "v2v" }
  return appeler("POST", "/v1/signalements", corps, cookie)
}

describe("comptage des tours", () => {
  it("sans CLAIRIERE_COMPTAGE : un avis v2 est soldé, rien n'est compté", async () => {
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    expect((await avis({ v: 2, tour_id: tour, ...COMPTAGE })).statut).toBe(200)
    expect(await etat(tour)).toBe("solde")
    expect(await lignes()).toEqual([])
  })

  it("ouvert : une ligne, la classe du profil, et rien qui mène à l'élève", async () => {
    ouvrir()
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    await avis({ v: 2, tour_id: tour, ...COMPTAGE })
    const [l, ...reste] = await lignes()
    expect(reste).toEqual([])
    expect(l).toMatchObject({ version: "v2v", classe: "Terminale", theme: "choisir", sante_ecartee: false, outils: ["trouver_formation", "lire_fiche", "lire_fiche"], fiches_lues: 2, rien_trouve: false, reformulation: true, fin: "normale", court_circuit: false, sensible: false })
    expect(JSON.stringify(l)).not.toContain(tour)
    expect(JSON.stringify(l)).not.toContain(c.id)
  })

  it("structurel : la table n'a aucune colonne pour un compte, un sujet, un tour, une conversation ou une heure", async () => {
    const { rows } = await base().query("SELECT column_name FROM information_schema.columns WHERE table_name = 'comptages' ORDER BY column_name")
    expect(rows.map((r) => r.column_name)).toEqual(["classe", "court_circuit", "fiches_lues", "fin", "id", "jour", "outils", "reformulation", "rien_trouve", "sante_ecartee", "sensible", "theme", "version"])
  })

  /** Les colonnes qui portent un ordre d'arrivée : séquence, identité, horodatage, ou entier en clé (relecture de Jarvis, 12/11). */
  const colonnesOrdonnees = async (table: string) =>
    (await base().query(
      `SELECT c.column_name FROM information_schema.columns c
       WHERE c.table_name = $1 AND (c.column_default LIKE 'nextval%' OR c.is_identity = 'YES' OR c.data_type LIKE 'timestamp%' OR c.data_type = 'time without time zone'
         OR (c.data_type IN ('integer', 'bigint', 'smallint') AND EXISTS (SELECT 1 FROM information_schema.key_column_usage k WHERE k.table_name = c.table_name AND k.column_name = c.column_name)))
       ORDER BY 1`,
      [table],
    )).rows.map((r) => r.column_name)

  it("structurel : aucune colonne ordonnée, ni dans comptages ni dans comptages_signalements ; témoin positif sur une table à bigserial", async () => {
    expect(await colonnesOrdonnees("comptages")).toEqual([])
    expect(await colonnesOrdonnees("comptages_signalements")).toEqual([])
    // Le témoin, dans le même passage : la forme d'avant la relecture (id bigserial) et une heure doivent être vues.
    await base().query("CREATE TEMP TABLE temoin_ordonne (id bigserial PRIMARY KEY, le timestamptz, theme text)")
    try {
      expect(await colonnesOrdonnees("temoin_ordonne")).toEqual(["id", "le"])
    } finally {
      await base().query("DROP TABLE temoin_ordonne")
    }
  })

  it("la clé d'une ligne est un uuid aléatoire, pas un compteur", async () => {
    ouvrir()
    const c = await inscrire()
    await avis({ v: 2, tour_id: await poserQuestion(c.cookie), ...COMPTAGE })
    await avis({ v: 2, tour_id: await poserQuestion(c.cookie), ...COMPTAGE })
    const ids = (await lignes()).map((l) => l.id as string)
    expect(ids).toHaveLength(2)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it("un visiteur est compté « sans_compte »", async () => {
    ouvrir()
    const tour = await poserQuestion(null)
    await avis({ v: 2, tour_id: tour, ...COMPTAGE })
    expect((await lignes()).map((l) => l.classe)).toEqual(["sans_compte"])
  })

  it("un avis rejoué ne compte pas deux fois", async () => {
    ouvrir()
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    await avis({ v: 2, tour_id: tour, ...COMPTAGE })
    expect((await avis({ v: 2, tour_id: tour, ...COMPTAGE })).corps.etat).toBe("deja")
    expect(await lignes()).toHaveLength(1)
  })

  it("un v1, ou un v2 aux champs illisibles : soldé, pas compté", async () => {
    ouvrir()
    const c = await inscrire()
    const t1 = await poserQuestion(c.cookie)
    const t2 = await poserQuestion(c.cookie)
    await avis({ v: 1, tour_id: t1 })
    await avis({ v: 2, tour_id: t2, ...COMPTAGE, theme: "sante" })
    expect([await etat(t1), await etat(t2)]).toEqual(["solde", "solde"])
    expect(await lignes()).toEqual([])
  })

  it("un tour sensible est compté avec sa classe, puis le tour est anonymisé comme avant", async () => {
    ouvrir()
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    await avis({ v: 2, tour_id: tour, ...COMPTAGE, sensible: true, court_circuit: true, theme: "hors_sujet", outils: [], fiches_lues: 0 })
    expect(await lignes()).toMatchObject([{ classe: "Terminale", sensible: true, court_circuit: true, theme: "hors_sujet" }])
    expect((await base().query("SELECT compte_id FROM tours WHERE tour_id = $1", [tour])).rows[0].compte_id).toBeNull()
  })

  it("variable posée avant la migration (table absente) : l'avis est soldé quand même", async () => {
    ouvrir()
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    await base().query("ALTER TABLE comptages RENAME TO comptages_cachee")
    try {
      expect((await avis({ v: 2, tour_id: tour, ...COMPTAGE })).statut).toBe(200)
      expect(await etat(tour)).toBe("solde")
    } finally {
      await base().query("ALTER TABLE comptages_cachee RENAME TO comptages")
    }
  })
})

describe("comptage des signalements (E1, choix b)", () => {
  it("sans CLAIRIERE_COMPTAGE : rien, et l'élève reçoit la réponse du moteur telle quelle", async () => {
    const c = await inscrire()
    const r = await signaler(c.cookie)
    expect(r.statut).toBe(201)
    expect((await base().query("SELECT * FROM comptages_signalements")).rows).toEqual([])
  })

  it("ouvert : un signalement neuf compte une fois, par thème rendu et classe ; un « déjà reçu » (200) ne recompte pas", async () => {
    ouvrir()
    const c = await inscrire()
    await signaler(c.cookie)
    signalement = () => new Response(JSON.stringify({ id: "s-1", theme: "chances" }), { status: 200, headers: { "content-type": "application/json" } })
    try {
      expect((await signaler(c.cookie)).statut).toBe(200)
    } finally {
      signalement = () => new Response(JSON.stringify({ id: "s-1", theme: "chances" }), { status: 201, headers: { "content-type": "application/json" } })
    }
    const { rows } = await base().query("SELECT theme, classe, nombre FROM comptages_signalements")
    expect(rows).toEqual([{ theme: "chances", classe: "Terminale", nombre: 1 }])
  })

  it("thème inconnu du moteur : compté « inconnu » ; réponse sans thème : rien", async () => {
    ouvrir()
    signalement = () => new Response(JSON.stringify({ id: "s-2", theme: "inconnu" }), { status: 201, headers: { "content-type": "application/json" } })
    await signaler(null)
    signalement = () => new Response(JSON.stringify({ id: "s-3" }), { status: 201, headers: { "content-type": "application/json" } })
    await signaler(null)
    signalement = () => new Response(JSON.stringify({ id: "s-1", theme: "chances" }), { status: 201, headers: { "content-type": "application/json" } })
    expect((await base().query("SELECT theme, classe, nombre FROM comptages_signalements")).rows).toEqual([{ theme: "inconnu", classe: "sans_compte", nombre: 1 }])
  })
})

describe("leviers (règle 9) : chaque garantie rougit sur son défaut", () => {
  it("comptage_sans_variable : sans la variable, une ligne s'écrit", async () => {
    saboter("comptage_sans_variable")
    const c = await inscrire()
    await avis({ v: 2, tour_id: await poserQuestion(c.cookie), ...COMPTAGE })
    expect(await lignes()).toHaveLength(1)
  })

  it("comptage_double : un avis rejoué écrit une seconde ligne", async () => {
    ouvrir()
    saboter("comptage_double")
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    await avis({ v: 2, tour_id: tour, ...COMPTAGE })
    await avis({ v: 2, tour_id: tour, ...COMPTAGE })
    expect(await lignes()).toHaveLength(2)
  })

  it("signalement_double : un « déjà reçu » recompte", async () => {
    ouvrir()
    saboter("signalement_double")
    const c = await inscrire()
    await signaler(c.cookie)
    signalement = () => new Response(JSON.stringify({ id: "s-1", theme: "chances" }), { status: 200, headers: { "content-type": "application/json" } })
    try {
      await signaler(c.cookie)
    } finally {
      signalement = () => new Response(JSON.stringify({ id: "s-1", theme: "chances" }), { status: 201, headers: { "content-type": "application/json" } })
    }
    expect((await base().query("SELECT nombre FROM comptages_signalements")).rows).toEqual([{ nombre: 2 }])
  })
})
