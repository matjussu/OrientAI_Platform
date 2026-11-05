// @vitest-environment node
/**
 * L4 du chantier comptes, sur un vrai PostgreSQL et par les vraies routes (docs/comptes/CONTRACT.md, 7.2). Garanties : la détresse n'est jamais stockée, le texte n'est jamais en clair, l'effacement est réel.
 * Leviers : `sensible_stockee`, `effacement_partiel` (`CLAIRIERE_SABOTAGE_COMPTES`).
 */
import { execFileSync } from "node:child_process"
import { createHmac } from "node:crypto"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { StoredConversation } from "@/lib/storage/conversations"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { cleDuCompte, dechiffrer } from "../chiffre"
import { hacher } from "../compteur"
import { importable, PLAFOND_CONVERSATIONS, porteDetresse } from "../conversations"
import { rejouerEffacements } from "../profil"
import { effacerInactifs } from "../inactivite"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
let nom: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
  nom = new URL(url).pathname.slice(1)
}, 60_000)
afterAll(async () => supprimer())
beforeEach(() => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, i: RequestInit) => (String(u).startsWith("http://moteur.test") ? new Response('data: {"type":"done"}\n\n', { status: 200 }) : vrai(u, i))))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  oublierAuth()
})

let n = 0
const SECRET_TEXTE = "PHRASE-SECRETE-DE-LA-CONVERSATION"
// Les formes réelles de `done` (`CriseSchema`, `AideSchema`, moteur `src/api/clairiere.py`) : une forme inventée serait refusée par le schéma avant le contrôle testé.
const CRISE = { intro: "Je perçois une détresse importante.", titre: "Numéros d'écoute", numeros: [{ libelle: "Prévention du suicide", numero: "3114", detail: "24h/24", tel: "tel:3114" }], fin: "Parlez-en.", mention: "Je suis un outil d'orientation." }
const AIDE = (niveau: "leger" | "fort", type: "doux" | "complet") => ({ niveau, type, position: "fin", texte: "Besoin d'en parler ?" })
function conv(id = `conversation-test-${++n}`, extra: Record<string, unknown> = { court_circuit: false }, maj = "2026-11-05T10:00:00.000Z"): StoredConversation {
  return {
    id, title: "Licences à Lille", createdAt: maj, updatedAt: maj,
    messages: [
      { id: "m1", role: "user", content: `Quelles licences ? ${SECRET_TEXTE}`, createdAt: maj },
      { id: "m2", role: "assistant", content: "Voici des licences.", createdAt: maj, clairiere: extra },
    ],
  } as StoredConversation
}
const ecrire = (c: StoredConversation, cookie: string, modifie = c.updatedAt) => appeler("PUT", `/v1/conversations/${c.id}`, { donnees: c, modifie_le: modifie }, cookie)
const lister = async (cookie: string) => (await appeler("GET", "/v1/conversations", undefined, cookie)).corps.conversations as StoredConversation[]
async function tour(cookie: string, cid: string) {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: cid, tour_cle: `tour-cle-${++n}-0000` }, cookie)
  expect(r.statut).toBe(200)
  return r.brut.headers.get("x-request-id") as string
}
async function avis(tourId: string, s: Record<string, unknown> = {}) {
  const corps = JSON.stringify({ v: 1, tour_id: tourId, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, cout_usd: 0.2, ...s })
  const t = Math.floor(Date.now() / 1000)
  const { POST } = await import("@/app/api/[[...route]]/route")
  const r = await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "x-clairiere-avis": `t=${t},v1=${createHmac("sha256", "secret-de-test-avis").update(`${t}.${corps}`).digest("hex")}` }, body: corps }))
  expect(r.status).toBe(200)
}
const brutDeLaBase = () => execFileSync("docker", ["exec", "clairiere-dev", "pg_dump", "-U", "clairiere", "--data-only", nom], { encoding: "utf8", maxBuffer: 1 << 28 })
const dockerDisponible = !process.env.CLAIRIERE_TEST_BASE

describe("écrire et relire", () => {
  it("écrit, relit, et chaque compte ne voit que les siennes", async () => {
    const a = await inscrire()
    const b = await inscrire()
    const c = conv()
    expect((await ecrire(c, a.cookie)).statut).toBe(200)
    expect(await lister(a.cookie)).toEqual([c])
    expect(await lister(b.cookie)).toEqual([])
    await appeler("DELETE", `/v1/conversations/${c.id}`, undefined, b.cookie)
    expect(await lister(a.cookie)).toHaveLength(1)
  })

  it("exige une session, et un id cohérent", async () => {
    const a = await inscrire()
    const c = conv()
    expect((await appeler("PUT", `/v1/conversations/${c.id}`, { donnees: c, modifie_le: c.updatedAt })).corps.code).toBe("SESSION_REQUISE")
    expect((await appeler("GET", "/v1/conversations")).statut).toBe(401)
    expect((await appeler("PUT", "/v1/conversations/autre-id-0000", { donnees: c, modifie_le: c.updatedAt }, a.cookie)).statut).toBe(400)
  })

  it("dernier écrit gagnant : une version plus ancienne ne remplace rien", async () => {
    const a = await inscrire()
    const c = conv()
    await ecrire(c, a.cookie, "2026-11-05T12:00:00.000Z")
    const ancienne = { ...c, title: "Ancienne" }
    expect((await ecrire(ancienne, a.cookie, "2026-11-05T11:00:00.000Z")).corps.etat).toBe("ignore")
    expect((await lister(a.cookie))[0].title).toBe(c.title)
    expect((await ecrire({ ...c, title: "Récente" }, a.cookie, "2026-11-05T13:00:00.000Z")).corps.etat).toBe("ok")
    expect((await lister(a.cookie))[0].title).toBe("Récente")
  })

  it("plafond de 50 : la plus ancienne part", async () => {
    const a = await inscrire()
    const debut = Date.UTC(2026, 0, 1)
    for (let i = 0; i < PLAFOND_CONVERSATIONS + 2; i++) await ecrire(conv(`conversation-plafond-${i}`), a.cookie, new Date(debut + i * 60_000).toISOString())
    const l = await lister(a.cookie)
    expect(l).toHaveLength(PLAFOND_CONVERSATIONS)
    expect(l.map((c) => c.id)).not.toContain("conversation-plafond-0")
    expect(l.map((c) => c.id)).toContain(`conversation-plafond-${PLAFOND_CONVERSATIONS + 1}`)
  }, 60_000)
})

describe("chiffrement", () => {
  it("jamais de texte en clair dans la table", async () => {
    const a = await inscrire()
    const c = conv()
    await ecrire(c, a.cookie)
    const { rows } = await base().query("SELECT * FROM conversations WHERE compte_id = $1", [a.id])
    const brut = JSON.stringify(rows)
    expect(brut).not.toContain(SECRET_TEXTE)
    expect(brut).not.toContain("Licences à Lille")
    expect(rows[0].donnees_chiffrees).toMatch(/^v1\./)
  })

  it.skipIf(!dockerDisponible)("ni dans un export complet de la base, sauvegarde logique comprise", async () => {
    const a = await inscrire()
    await ecrire(conv(), a.cookie)
    expect(brutDeLaBase()).not.toContain(SECRET_TEXTE)
  })

  it("le bloc d'un compte, recopié sur un autre, ne se relit pas", async () => {
    const a = await inscrire()
    const c = conv()
    await ecrire(c, a.cookie)
    const { rows } = await base().query("SELECT donnees_chiffrees FROM conversations WHERE compte_id = $1", [a.id])
    const b = await inscrire()
    await expect(cleDuCompte(base(), b.id).then((k) => dechiffrer(rows[0].donnees_chiffrees, k, `conversation:${b.id}:${c.id}`))).rejects.toThrow()
  })

  it("clé indisponible : l'historique tombe, le reste du compte répond", async () => {
    const a = await inscrire()
    await ecrire(conv(), a.cookie)
    delete process.env.CLAIRIERE_CLE_MAITRESSE
    expect((await appeler("GET", "/v1/conversations", undefined, a.cookie)).statut).toBe(500)
    monterEnv(url)
    expect((await lister(a.cookie))).toHaveLength(1)
  })
})

describe("détresse hors stockage", () => {
  it.each([
    ["crise", { crise: CRISE }],
    ["aide complète", { aide: AIDE("fort", "complet") }],
    ["aide douce", { aide: AIDE("leger", "doux") }],
  ])("le contenu suffit : %s", async (_n, extra) => {
    const a = await inscrire()
    const c = conv(undefined, extra as Record<string, unknown>)
    expect(porteDetresse(c)).toBe(true)
    const r = await ecrire(c, a.cookie)
    expect([r.statut, r.corps.code]).toEqual([409, "CONVERSATION_SENSIBLE"])
    expect(await lister(a.cookie)).toEqual([])
  })

  it("un tour sans avis fait patienter : on n'écrit pas avant de savoir", async () => {
    const a = await inscrire()
    const c = conv()
    const t = await tour(a.cookie, c.id)
    const r = await ecrire(c, a.cookie)
    expect([r.statut, r.corps.code]).toEqual([423, "TOUR_EN_ATTENTE"])
    await avis(t)
    expect((await ecrire(c, a.cookie)).statut).toBe(200)
  })

  it("un tour sensible retire toute la conversation, et refuse les écritures suivantes", async () => {
    const a = await inscrire()
    const c = conv()
    await avis(await tour(a.cookie, c.id))
    await ecrire(c, a.cookie)
    expect(await lister(a.cookie)).toHaveLength(1)
    await avis(await tour(a.cookie, c.id), { sensible: true })
    expect(await lister(a.cookie)).toEqual([])
    expect((await ecrire(c, a.cookie, "2027-01-01T00:00:00.000Z")).corps.code).toBe("CONVERSATION_SENSIBLE")
    // La clé ne redonne ni le compte, ni la conversation, ni le hachage de son id (revue du 05/11).
    const { rows } = await base().query("SELECT * FROM conversations_sensibles")
    expect(rows.length).toBeGreaterThan(0)
    expect(Object.keys(rows[0]).sort()).toEqual(["cle", "depuis"])
    for (const interdit of [c.id, hacher(c.id), a.id]) expect(JSON.stringify(rows)).not.toContain(interdit)
  })

  it("un avis sensible arrivé après le solde de panne retire quand même", async () => {
    const a = await inscrire()
    const c = conv()
    await avis(await tour(a.cookie, c.id))
    await ecrire(c, a.cookie)
    const t = await tour(a.cookie, c.id)
    await base().query("UPDATE tours SET etat = 'panne' WHERE tour_id = $1", [t])
    await avis(t, { sensible: true })
    expect(await lister(a.cookie)).toEqual([])
  })

  it("levier sensible_stockee : la conversation reste en base (la garantie sait échouer)", async () => {
    const a = await inscrire()
    const c = conv()
    await avis(await tour(a.cookie, c.id))
    await ecrire(c, a.cookie)
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "sensible_stockee"
    await avis(await tour(a.cookie, c.id), { sensible: true })
    expect(await lister(a.cookie)).toHaveLength(1)
    expect((await ecrire(conv(undefined, { crise: CRISE }), a.cookie)).statut).toBe(200)
  })

  it("un visiteur sans compte : l'avis n'échoue pas, et aucune ligne ne dit qui il était", async () => {
    const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences ?", conversation_id: "conversation-visiteur", tour_cle: "tour-cle-visiteur" })
    const tourId = r.brut.headers.get("x-request-id") as string
    await avis(tourId, { sensible: true })
    expect((await base().query("SELECT sujet, conversation_hache FROM tours WHERE tour_id = $1", [tourId])).rows[0]).toEqual({ sujet: `anonyme:${tourId}`, conversation_hache: null })
  })
})

describe("import à la première connexion", () => {
  it("prend ce qui est sûr, écarte la détresse et les messages d'avant la refonte", async () => {
    const a = await inscrire()
    const bonne = conv()
    const crise = conv(undefined, { crise: CRISE })
    const ancienne = { ...conv(), messages: conv().messages.map((m) => ({ ...m, clairiere: undefined })) } as StoredConversation
    const vide = { ...conv(), messages: [conv().messages[0]] } as StoredConversation
    const r = await appeler("POST", "/v1/conversations/import", { conversations: [bonne, crise, ancienne, vide] }, a.cookie)
    expect(r.corps.importees).toEqual([bonne.id])
    expect(r.corps.exclues.sort()).toEqual([crise.id, ancienne.id, vide.id].sort())
    expect((await lister(a.cookie)).map((c) => c.id)).toEqual([bonne.id])
  })

  it("refuse un lot trop grand : le navigateur découpe", async () => {
    const a = await inscrire()
    expect((await appeler("POST", "/v1/conversations/import", { conversations: Array.from({ length: 11 }, () => conv()) }, a.cookie)).statut).toBe(400)
  })

  it("importable : les trois cas", () => {
    expect(importable(conv())).toBe(true)
    expect(importable(conv(undefined, { aide: AIDE("fort", "complet") }))).toBe(false)
    expect(importable({ ...conv(), messages: [] } as StoredConversation)).toBe(false)
  })
})

describe("effacement réel", () => {
  it("efface toutes les conversations du compte, et lui seulement", async () => {
    const a = await inscrire()
    const b = await inscrire()
    await ecrire(conv(), a.cookie)
    await ecrire(conv(), a.cookie)
    await ecrire(conv(), b.cookie)
    expect((await appeler("DELETE", "/v1/conversations", undefined, a.cookie)).corps.effacees).toBe(2)
    expect(await lister(a.cookie)).toEqual([])
    expect(await lister(b.cookie)).toHaveLength(1)
  })

  it("levier effacement_partiel : les conversations restent (la garantie sait échouer)", async () => {
    const a = await inscrire()
    await ecrire(conv(), a.cookie)
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "effacement_partiel"
    await appeler("DELETE", "/v1/conversations", undefined, a.cookie)
    expect(await lister(a.cookie)).toHaveLength(1)
  })

  it("supprimer le compte détruit aussi la clé : un bloc sauvegardé devient illisible", async () => {
    const a = await inscrire()
    const c = conv()
    await ecrire(c, a.cookie)
    const { rows } = await base().query("SELECT donnees_chiffrees FROM conversations WHERE compte_id = $1", [a.id])
    const sauvegarde = rows[0].donnees_chiffrees as string
    await appeler("DELETE", "/v1/compte", undefined, a.cookie)
    expect((await base().query("SELECT count(*)::int AS n FROM conversations WHERE compte_id = $1", [a.id])).rows[0].n).toBe(0)
    expect((await base().query("SELECT count(*)::int AS n FROM cles_comptes WHERE compte_id = $1", [a.id])).rows[0].n).toBe(0)
    // Une nouvelle clé pour le même identifiant ne relit rien : l'ancienne n'existe plus nulle part en base.
    await base().query("INSERT INTO comptes (id, email) VALUES ($1, $2)", [a.id, `${a.id}@exemple.test`])
    const nouvelle = await cleDuCompte(base(), a.id)
    expect(() => dechiffrer(sauvegarde, nouvelle, `conversation:${a.id}:${c.id}`)).toThrow()
    await base().query("DELETE FROM comptes WHERE id = $1", [a.id])
  })

  it.skipIf(!dockerDisponible)("après suppression, ni l'adresse ni l'identifiant ne restent nulle part en base, tours compris", async () => {
    const a = await inscrire()
    const c = conv()
    await avis(await tour(a.cookie, c.id))
    await ecrire(c, a.cookie)
    expect(brutDeLaBase()).toContain(a.email)
    await appeler("DELETE", "/v1/compte", undefined, a.cookie)
    await base().query("DELETE FROM courriels_affiches WHERE a = $1", [a.email])
    const brut = brutDeLaBase()
    expect(brut).not.toContain(a.email)
    expect(brut).not.toContain(a.id)
  })

  it("après une restauration de sauvegarde, rejouer l'effacement retire le compte revenu", async () => {
    const a = await inscrire()
    const { rows } = await base().query("SELECT * FROM comptes WHERE id = $1", [a.id])
    await appeler("DELETE", "/v1/compte", undefined, a.cookie)
    await base().query("INSERT INTO comptes (id, email, nom) VALUES ($1, $2, $3)", [rows[0].id, rows[0].email, rows[0].nom])
    const temoin = await inscrire()
    expect(await rejouerEffacements()).toBe(1)
    expect((await base().query("SELECT count(*)::int AS n FROM comptes WHERE id = $1", [a.id])).rows[0].n).toBe(0)
    expect((await base().query("SELECT count(*)::int AS n FROM comptes WHERE id = $1", [temoin.id])).rows[0].n).toBe(1)
  })

  it("inactivité : e-mail à 11 mois, effacement à 12, et une connexion remet à zéro", async () => {
    const vieux = await inscrire()
    const revenu = await inscrire()
    const actif = await inscrire()
    await base().query("UPDATE profils SET derniere_activite = now() - interval '11 months 2 days' WHERE compte_id = ANY($1)", [[vieux.id, revenu.id]])
    expect((await effacerInactifs()).prevenus).toBe(2)
    expect((await effacerInactifs()).prevenus).toBe(0)
    const { corps } = await appeler("GET", `/dev/courriels?a=${encodeURIComponent(vieux.email)}`)
    expect(corps.courriels[0].genre).toBe("avant_effacement")
    await appeler("GET", "/v1/moi", undefined, revenu.cookie)
    await base().query("UPDATE profils SET derniere_activite = now() - interval '12 months 1 day', avis_effacement_le = now() - interval '30 days' WHERE compte_id = $1", [vieux.id])
    expect((await effacerInactifs()).effaces).toBe(1)
    for (const [c, attendu] of [[vieux, 0], [revenu, 1], [actif, 1]] as const) expect((await base().query("SELECT count(*)::int AS n FROM comptes WHERE id = $1", [c.id])).rows[0].n).toBe(attendu)
  })
})

describe("export et me prévenir", () => {
  it("rend ce que le serveur garde, déchiffré, pour ce compte seulement", async () => {
    const a = await inscrire("2008-03-14")
    await appeler("PATCH", "/v1/profil", { prenom: "Léa" }, a.cookie)
    const c = conv()
    await ecrire(c, a.cookie)
    const r = await appeler("GET", "/v1/donnees/export", undefined, a.cookie)
    expect(r.corps).toMatchObject({ email: a.email, profil: { prenom: "Léa", naissance: "2008-03-14", classe: "Terminale" } })
    expect(r.corps.conversations).toEqual([c])
    expect((await appeler("GET", "/v1/donnees/export")).statut).toBe(401)
  })

  it("me prévenir : une adresse une fois, adresse invalide refusée", async () => {
    expect((await appeler("POST", "/v1/rendez-vous/prevenir", { email: "pas-une-adresse" })).statut).toBe(400)
    expect((await appeler("POST", "/v1/rendez-vous/prevenir", { email: "prevenir@exemple.test" })).statut).toBe(200)
    expect((await appeler("POST", "/v1/rendez-vous/prevenir", { email: "prevenir@exemple.test" })).statut).toBe(200)
    expect((await base().query("SELECT count(*)::int AS n FROM me_prevenir WHERE email = 'prevenir@exemple.test'")).rows[0].n).toBe(1)
  })
})
