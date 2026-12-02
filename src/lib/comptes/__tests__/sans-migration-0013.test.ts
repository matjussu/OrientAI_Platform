// @vitest-environment node
/**
 * Le code du lot 3 sur une base SANS la migration 0013, variables de la relecture absentes (l'état de la prod au 12/11) : rien ne doit casser.
 * Demande de Jarvis (12/11). Mesuré d'abord sur dcc34c4, avant correction : avis sensible 500 et tour non soldé, avis santé 200 mais tour
 * NON soldé (COMMIT d'une transaction annulée), décocher 500, suppression du compte 500 avec le compte restant, étape `copies` de la tâche
 * en échec. La base est créée par toutes les migrations, puis 0013 est défaite à la main.
 */
import { createHmac } from "node:crypto"

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { solderToutesPannes } from "../compteur"
import { passerTacheQuotidienne } from "../taches"
import { creerBaseDeTest, DEFAIRE_0014, DEFAIRE_0015, DEFAIRE_0016, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let suivant = 0
const recus: string[] = []
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  monterEnv(b.url)
  // 0014 (mémoire) vient après 0013 et ne dépend d'aucun de ses objets : elle se défait d'abord, pour rester sur la base de la prod au 12/11.
  await base().query(DEFAIRE_0016)
  await base().query(DEFAIRE_0015)
  await base().query(DEFAIRE_0014)
  await base().query("DROP TABLE copies, conversations_ecartees, relecture_refus; ALTER TABLE tours DROP COLUMN copie; DELETE FROM _migrations WHERE nom = '0013_copies.sql'")
  for (const v of ["CLAIRIERE_RELECTURE", "CLAIRIERE_COPIE_SECRET", "CLAIRIERE_CLE_RELECTURE", "CLAIRIERE_RELECTURE_SECRET"]) delete process.env[v]
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    if (!String(u).startsWith("http://moteur.test")) return vrai(u, init)
    const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
    recus.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")).tour_id)
    return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
  }))
}, 60_000)
afterAll(async () => {
  vi.unstubAllGlobals()
  oublierAuth()
  await supprimer()
})

async function question(cookie: string) {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences ?", conversation_id: "conversation-sans-0013", tour_cle: `cle-sans-0013-${++suivant}` }, cookie)
  return { statut: r.statut, tour: (await r.brut.text(), recus.at(-1)!) }
}
async function avis(tourId: string, champs: Record<string, unknown>) {
  const corps = JSON.stringify({ tour_id: tourId, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2v", latence_s: 1, ...champs })
  const t = Math.floor(Date.now() / 1000)
  const sig = createHmac("sha256", "secret-de-test-avis").update(`${t}.${corps}`).digest("hex")
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": `t=${t},v1=${sig}` }, body: corps }))).status
}
const etat = async (tour: string) => (await base().query("SELECT etat FROM tours WHERE tour_id = $1", [tour])).rows[0]?.etat

describe("lot 3 sans la migration 0013, variables absentes", () => {
  it("1. une question part", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    expect((await question(c.cookie)).statut).toBe(200)
  })
  it("2. avis v1 normal", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    const { tour } = await question(c.cookie)
    expect(await avis(tour, { v: 1 })).toBe(200)
    expect(await etat(tour)).toBe("solde")
  })
  it("3. avis v1 sensible", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    const { tour } = await question(c.cookie)
    expect(await avis(tour, { v: 1, sensible: true })).toBe(200)
    expect(await etat(tour)).toBe("solde")
  })
  it("4. avis v2 santé", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    const { tour } = await question(c.cookie)
    expect(await avis(tour, { v: 2, theme: "choisir", sante_ecartee: true, outils: [], fiches_lues: 0, rien_trouve: false, reformulation: false })).toBe(200)
    expect(await etat(tour)).toBe("solde")
  })
  it("5. décocher", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    const r = await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)
    expect(r.statut).toBe(200)
  })
  it("6. supprimer son compte", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    const r = await appeler("DELETE", "/v1/compte", undefined, c.cookie)
    const reste = (await base().query("SELECT count(*)::int AS n FROM comptes WHERE id = $1", [c.id])).rows[0].n
    expect([r.statut, reste]).toEqual([200, 0])
  })
  it("7. panne sans avis", async () => {
    const c = await inscrire("1990-05-14", "Licence 3", "Droit")
    const { tour } = await question(c.cookie)
    await base().query("UPDATE tours SET cree_le = now() - interval '1 hour' WHERE tour_id = $1", [tour])
    expect(await solderToutesPannes()).toBe(1)
    expect(await etat(tour)).toBe("panne")
  })
  it("8. tâche quotidienne", async () => {
    process.env.CRON_SECRET = "x"
    const p = await passerTacheQuotidienne()
    expect("etapes" in p && p.etapes.copies).toEqual({ ok: true, valeur: { effacees: 0 } })
  })
  it("témoin : la base est bien à 0012", async () => {
    const { rows } = await base().query("SELECT to_regclass('copies') AS copies, (SELECT max(nom) FROM _migrations) AS derniere")
    expect(rows[0]).toEqual({ copies: null, derniere: "0012_comptages.sql" })
  })
})
