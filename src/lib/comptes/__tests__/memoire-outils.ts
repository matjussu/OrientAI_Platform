/**
 * Les outils communs aux tests de la mémoire qui passent par la vraie route de la question (lots 3, 4 et 6) : base de test, moteur doublé
 * (flux, route des fiches), avis et envoi signés. Le moteur doublé garde le billet et le corps de chaque question, pour lire ce que le site
 * lui envoie.
 */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { expect, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, type inscrire } from "./parcours"

export const SECRET_MEMOIRE = "secret-de-test-memoire"
export const MAJEUR = "1990-05-14"
export type Eleve = Awaited<ReturnType<typeof inscrire>>
export const FICHES = JSON.parse(readFileSync("src/lib/api/__fixtures__/fiches_reelles.json", "utf8")) as { fiches: { id: string; nom: string }[] }

export const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)
export const signer = (corps: string, secret: string) => {
  const t = Math.floor(Date.now() / 1000)
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}`
}

const etat = {
  billets: [] as { tour_id: string }[],
  corps: [] as Record<string, unknown>[],
  journal: [] as string[],
  fiches: [] as string[],
  suivant: 0,
  /** Ce que rend `/v2/court` (usage `memoire`), et les appels reçus avec la charge de leur billet. */
  court: { statut: 200, texte: "Cherchait un BUT informatique près de Lyon." as string | null },
  courts: [] as { corps: Record<string, unknown>; billet: { tour_id: string } | null }[],
}

/** Les crochets d'un fichier de tests : base neuve, variables, moteur doublé, ménage des marques entre deux tests. */
export function monterMemoire() {
  let supprimer: () => Promise<void> = async () => {}
  let url = ""
  return {
    avant: async () => {
      const b = await creerBaseDeTest()
      supprimer = b.supprimer
      url = b.url
    },
    apres: async () => supprimer(),
    avantChaque: async () => {
      monterEnv(url)
      process.env.ORIENTIA_API_URL = "http://moteur.test"
      delete process.env.ORIENTIA_API_KEY
      process.env.CLAIRIERE_MEMOIRE = "on"
      process.env.CLAIRIERE_MEMOIRE_SECRET = SECRET_MEMOIRE
      process.env.CLAIRIERE_COPIE_SECRET = "secret-de-test-copie"
      etat.billets = []
      etat.corps = []
      etat.journal = []
      etat.fiches = []
      etat.courts = []
      etat.court = { statut: 200, texte: "Cherchait un BUT informatique près de Lyon." }
      vi.spyOn(console, "error").mockImplementation(() => {})
      vi.spyOn(console, "warn").mockImplementation(() => {})
      vi.spyOn(console, "info").mockImplementation((x: string) => void etat.journal.push(String(x)))
      const vrai = globalThis.fetch
      vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
        const adresse = String(u)
        if (!adresse.startsWith("http://moteur.test")) return vrai(u, init)
        if (adresse.startsWith("http://moteur.test/v2/court")) {
          const b = (init.headers as Record<string, string>)["x-clairiere-billet"]
          etat.courts.push({ corps: JSON.parse(String(init.body)), billet: b ? JSON.parse(Buffer.from(b.split(".")[1], "base64url").toString("utf8")) : null })
          return Response.json(etat.court.statut === 200 ? { texte: etat.court.texte, modele: "doublure", cout_usd: 0 } : { code: "MEMOIRE_COUPEE" }, { status: etat.court.statut })
        }
        if (adresse.startsWith("http://moteur.test/v2/fiches")) {
          const ids = decodeURIComponent(new URL(adresse).searchParams.get("ids") ?? "").split(",")
          etat.fiches.push(...ids)
          const fiches = FICHES.fiches.filter((f) => ids.includes(f.id))
          return Response.json({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) })
        }
        const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
        etat.billets.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")))
        etat.corps.push(JSON.parse(String(init.body)))
        return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
      }))
      await base().query("TRUNCATE conversations_sensibles, conversations_sante, plafonds_visiteurs")
    },
    apresChaque: () => {
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
      for (const v of ["CLAIRIERE_MEMOIRE", "CLAIRIERE_MEMOIRE_SECRET", "CLAIRIERE_COPIE_SECRET", "CLAIRIERE_SABOTAGE_COMPTES"]) delete process.env[v]
      oublierAuth()
    },
    /** Le corps de chaque question reçue par le moteur doublé, dans l'ordre. */
    corps: () => etat.corps,
    journal: () => etat.journal,
    fichesDemandees: () => etat.fiches,
    courts: () => etat.courts,
    rendreCourt: (statut: number, texte: string | null) => (etat.court = { statut, texte }),
  }
}

/** Une question posée par la vraie route ; rend l'identifiant du tour (lu dans le billet reçu par le moteur doublé). */
export async function poserQuestion(e: Eleve | null, cid: string): Promise<string> {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: cid, tour_cle: `tour-cle-m-${++etat.suivant}-${Date.now()}` }, e?.cookie ?? null, { "x-vercel-forwarded-for": `198.51.100.${(etat.suivant % 250) + 1}` })
  await r.brut.text()
  return etat.billets.at(-1)!.tour_id
}

export const AVIS_SUR = { v: 2, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2w", latence_s: 1, theme: "chances", sante_ecartee: false, outils: [], fiches_lues: 0, rien_trouve: false, reformulation: false }
export async function avis(tourId: string, champs: Record<string, unknown> = {}) {
  const corps = JSON.stringify({ ...AVIS_SUR, tour_id: tourId, ...champs })
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": signer(corps, "secret-de-test-avis") }, body: corps }))).status
}

export const corpsEnvoi = (tourId: string, champs: Record<string, unknown> = {}) =>
  JSON.stringify({ v: 1, tour_id: tourId, le: new Date().toISOString(), depart: "memoire", profil: {}, changements: [], propositions: [], ecartes: [], liste: { ajouts: [], retraits: [] }, ...champs })
export async function envoyer(tourId: string, champs: Record<string, unknown> = {}, o: { secret?: string; corps?: string } = {}) {
  const corps = o.corps ?? corpsEnvoi(tourId, champs)
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/memoire", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-copie": signer(corps, o.secret ?? SECRET_MEMOIRE) }, body: corps }))).status
}

/** Un tour posé, soldé par un avis sûr, puis son envoi. */
export async function tour(e: Eleve, cid: string, champs: Record<string, unknown> = {}) {
  const t = await poserQuestion(e, cid)
  expect(await avis(t)).toBe(200)
  expect(await envoyer(t, champs)).toBe(204)
  return t
}

export const aj = (champ: string, valeur: unknown, lies?: object) => ({ champ, type: "ajout", valeur, ...(lies ? { lies } : {}), avant: null, avant_de: null, confirme: null })
export const ecrit = (champ: string, type: "modif" | "retrait", valeur: unknown, avant: unknown) => ({ champ, type, valeur, avant, avant_de: "memoire", confirme: "ecrit" })
export { appeler }
