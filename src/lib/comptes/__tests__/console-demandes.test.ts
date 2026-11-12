// @vitest-environment node
/**
 * « Ce qu'ils demandent » côté site (`GET /api/v1/console/demandes`, ordre 2026-11-12-1325), sur un vrai PostgreSQL et par la vraie route.
 * Garanties : des agrégats seulement (aucune ligne, aucun id, aucun ordre d'arrivée) ; les comptes justes par semaine, thème et version ; les
 * filtres classe et version ; les signalements à part ; la porte de la console (le secret seul n'ouvre rien : G2 de console.test.ts).
 */
import { randomUUID } from "node:crypto"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler } from "./parcours"

const SECRET = "secret-console-de-test"
const ADRESSE_MATTEO = "matteo-console@exemple.test"
let supprimer: () => Promise<void>
let url: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())
beforeEach(async () => {
  monterEnv(url)
  process.env.CLAIRIERE_CONSOLE_SECRET = SECRET
  process.env.CLAIRIERE_CONSOLE_EMAIL = ADRESSE_MATTEO
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  await base().query("TRUNCATE comptages, comptages_signalements")
})
afterEach(async () => {
  vi.restoreAllMocks()
  oublierAuth()
  await base().query("DELETE FROM console_codes")
  await base().query("DELETE FROM envois_codes WHERE cle LIKE 'console-%'")
})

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

type Ligne = { semainesAvant?: number; classe?: string; version?: string; theme: string; rien_trouve?: boolean; reformulation?: boolean; fin?: string; sante?: boolean; sensible?: boolean }
async function poser(l: Ligne) {
  await base().query(
    `INSERT INTO comptages (id, jour, version, classe, theme, sante_ecartee, outils, fiches_lues, rien_trouve, reformulation, fin, court_circuit, sensible)
     VALUES ($1, (now() AT TIME ZONE 'Europe/Paris')::date - ($2::int * 7), $3, $4, $5, $6, '{}', 0, $7, $8, $9, false, $10)`,
    [randomUUID(), l.semainesAvant ?? 0, l.version ?? "v2v", l.classe ?? "Terminale", l.theme, l.sante ?? false, l.rien_trouve ?? false, l.reformulation ?? false, l.fin ?? "normale", l.sensible ?? false],
  )
}
const lire = async (session: string, q = "") => (await appeler("GET", C(`/demandes${q}`), undefined, null, avecSecret(session))).corps

describe("« Ce qu'ils demandent »", () => {
  it("vide : douze semaines, aucun thème, aucune erreur", async () => {
    const r = await lire(await ouvrirSession())
    expect(r.semaines).toHaveLength(12)
    expect(r).toMatchObject({ themes: [], par_semaine: [], par_version: [], signalements: [], filtres: { classes: [], versions: [] } })
  })

  it("volume et échecs par thème : rien trouvé, reformulation et abandon comptent, une panne non", async () => {
    await poser({ theme: "bourses" })
    await poser({ theme: "bourses", rien_trouve: true })
    await poser({ theme: "bourses", reformulation: true })
    await poser({ theme: "bourses", fin: "quitte" })
    await poser({ theme: "bourses", fin: "erreur" })
    await poser({ theme: "parcoursup", sante: true })
    const r = await lire(await ouvrirSession())
    expect(r.themes).toEqual([
      { theme: "bourses", volume: 5, echecs: 3, rien_trouve: 1, reformulations: 1, abandons: 1, sensibles: 0, sante_ecartee: 0 },
      { theme: "parcoursup", volume: 1, echecs: 0, rien_trouve: 0, reformulations: 0, abandons: 0, sensibles: 0, sante_ecartee: 1 },
    ])
  })

  it("par semaine, sur la fenêtre demandée seulement", async () => {
    await poser({ theme: "cesure" })
    await poser({ theme: "cesure", semainesAvant: 1, rien_trouve: true })
    await poser({ theme: "cesure", semainesAvant: 20 })
    const s = await ouvrirSession()
    const r = await lire(s, "?semaines=4")
    expect(r.semaines).toHaveLength(4)
    expect(r.par_semaine.map((l: { semaine: string; volume: number; echecs: number }) => [l.semaine, l.volume, l.echecs])).toEqual([
      [r.semaines[2], 1, 1],
      [r.semaines[3], 1, 0],
    ])
    expect((await lire(s, "?semaines=26")).themes[0].volume).toBe(3)
  })

  it("filtres : classe et version ; la comparaison par version garde toutes les versions", async () => {
    await poser({ theme: "choisir", classe: "Terminale", version: "v2v" })
    await poser({ theme: "choisir", classe: "Licence 1", version: "v2w", rien_trouve: true })
    const s = await ouvrirSession()
    const tout = await lire(s)
    expect(tout.filtres).toEqual({ classes: ["Licence 1", "Terminale"], versions: ["v2v", "v2w"] })
    expect((await lire(s, "?classe=Terminale")).themes[0].volume).toBe(1)
    const v2w = await lire(s, "?version=v2w")
    expect(v2w.themes[0]).toMatchObject({ volume: 1, echecs: 1 })
    expect(v2w.par_version.map((l: { version: string }) => l.version)).toEqual(["v2v", "v2w"])
  })

  it("les signalements, à part, par semaine et thème, filtrés par classe", async () => {
    await base().query(
      `INSERT INTO comptages_signalements (semaine, theme, classe, nombre) VALUES
       (date_trunc('week', (now() AT TIME ZONE 'Europe/Paris'))::date, 'chances', 'Terminale', 2),
       (date_trunc('week', (now() AT TIME ZONE 'Europe/Paris'))::date, 'chances', 'sans_compte', 1)`,
    )
    const s = await ouvrirSession()
    expect((await lire(s)).signalements).toMatchObject([{ theme: "chances", nombre: 3 }])
    expect((await lire(s, "?classe=Terminale")).signalements).toMatchObject([{ theme: "chances", nombre: 2 }])
  })

  it("des agrégats seulement : aucune clé de ligne dans la réponse", async () => {
    for (let i = 0; i < 5; i++) await poser({ theme: "admission" })
    const texte = JSON.stringify(await lire(await ouvrirSession()))
    expect(texte).not.toMatch(/"id"|"jour"|"outils"|"court_circuit"/)
    const { rows } = await base().query("SELECT id FROM comptages")
    for (const r of rows) expect(texte).not.toContain(r.id)
  })
})
