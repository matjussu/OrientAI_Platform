// @vitest-environment node
/**
 * Revue à froid du serveur des comptes (ordre 2026-11-05-0415), sur un vrai PostgreSQL et par les vraies routes ; seul le moteur est doublé.
 * Chaque test a d'abord été joué sur le code d'avant la correction (`origin/chantier/comptes` cdb2f19) et y a rougi : le relevé est dans RAPPORT-revue-froid.md.
 * C'est la falsification de ces garanties (mémoire `feedback_falsify_by_replay_on_faulty_commit`) : un levier reproduirait seulement l'ancien code.
 */
import { createHmac } from "node:crypto"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { StoredConversation } from "@/lib/storage/conversations"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { hacher } from "../compteur"
import { sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { adresse, appeler, connecter, dernierCode, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
let suivant = 0

beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

type Billet = { tour_id: string; sujet: string; classe: string; mode: string; cid: string; sans_cerveau?: boolean }
let recus: Billet[] = []
let reponseMoteur: (b: Billet, chemin: string) => Response | Promise<Response>

const lireBillet = (brut: string): Billet => JSON.parse(Buffer.from(brut.split(".")[1], "base64url").toString("utf8"))
const fluxOk = () => new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })

beforeEach(async () => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  delete process.env.ORIENTIA_API_KEY
  recus = []
  reponseMoteur = fluxOk
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    if (!String(u).startsWith("http://moteur.test")) return vrai(u, init)
    const b = lireBillet((init.headers as Record<string, string>)["x-clairiere-billet"])
    recus.push(b)
    return reponseMoteur(b, new URL(String(u)).pathname)
  }))
  await base().query("TRUNCATE plafonds_visiteurs")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  oublierAuth()
})

const CID = "conversation-de-revue-01"
const nouvelleCle = () => `tour-cle-${++suivant}-000`
const nouvelleIp = () => `203.0.113.${(++suivant % 250) + 1}`
async function question(cookie: string | null, o: { cle?: string; cid?: string; ip?: string; texte?: string; signal?: AbortSignal } = {}) {
  return appeler("POST", "/v1/ask/stream", { question: o.texte ?? "Quelles licences à Lille ?", conversation_id: o.cid ?? CID, tour_cle: o.cle ?? nouvelleCle() }, cookie, o.ip ? { "x-vercel-forwarded-for": o.ip } : {})
}
async function avis(tourId: string, s: Record<string, unknown> = {}) {
  const corps = JSON.stringify({ v: 1, tour_id: tourId, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, cout_usd: 0.2, version: "v2v", latence_s: 1, ...s })
  const t = Math.floor(Date.now() / 1000)
  const sig = createHmac("sha256", "secret-de-test-avis").update(`${t}.${corps}`).digest("hex")
  const { POST } = await import("@/app/api/[[...route]]/route")
  const brut = await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": `t=${t},v1=${sig}` }, body: corps }))
  return { statut: brut.status, corps: await brut.json() }
}
const moi = async (cookie: string | null) => (await appeler("GET", "/v1/moi", undefined, cookie)).corps
const couts = async (sujet: string) => (await base().query("SELECT coalesce(sum(tours), 0)::int AS n FROM couts_jour WHERE sujet = $1", [sujet])).rows[0].n as number
const plafond = async (cle: string) => (await base().query("SELECT coalesce(sum(tours), 0)::int AS n FROM plafonds_visiteurs WHERE cle = $1", [cle])).rows[0].n as number

const maj = "2026-10-01T10:00:00.000Z"
function conv(id: string, extra: Record<string, unknown> = { court_circuit: false }, creee = maj): StoredConversation {
  return {
    id, title: "Licences à Lille", createdAt: creee, updatedAt: creee,
    messages: [
      { id: "m1", role: "user", content: "Quelles licences ?", createdAt: creee },
      { id: "m2", role: "assistant", content: "Voici des licences.", createdAt: creee, clairiere: extra },
    ],
  } as StoredConversation
}
const ecrire = (c: StoredConversation, cookie: string) => appeler("PUT", `/v1/conversations/${c.id}`, { donnees: c, modifie_le: c.updatedAt }, cookie)
const lister = async (cookie: string) => (await appeler("GET", "/v1/conversations", undefined, cookie)).corps.conversations as StoredConversation[]

describe("quota : un tour que le moteur a lancé ne se rend jamais", () => {
  it("même clé envoyée deux fois ensemble : le perdant reçoit 409 et ne rend pas la réservation du gagnant", async () => {
    const c = await inscrire()
    const cle = nouvelleCle()
    // Le premier appel est accepté par le moteur, mais le relais n'a pas encore marqué le tour lancé quand le second reçoit son 409.
    let libererPremier = () => {}
    const premierRetenu = new Promise<void>((r) => { libererPremier = r })
    let n = 0
    reponseMoteur = async () => {
      if (++n === 1) {
        await premierRetenu
        return fluxOk()
      }
      return new Response(JSON.stringify({ error: "déjà", code: "BILLET_DEJA_UTILISE" }), { status: 409 })
    }
    const premier = question(c.cookie, { cle })
    await vi.waitFor(() => expect(n).toBe(1))
    const second = await question(c.cookie, { cle })
    expect(second.statut).toBe(409)
    libererPremier()
    const r = await premier
    expect(r.statut).toBe(200)
    expect((await avis(recus[0].tour_id)).statut).toBe(200)
    expect((await moi(c.cookie)).reste).toBe(4)
  })

  it("l'élève coupe pendant que le relais attend le moteur : le tour lancé compte quand même", async () => {
    const c = await inscrire()
    const coupe = new AbortController()
    reponseMoteur = async () => {
      coupe.abort()
      throw new DOMException("coupé", "AbortError")
    }
    const { POST } = await import("@/app/api/[[...route]]/route")
    const cle = nouvelleCle()
    await POST(new Request("http://front.test/api/v1/ask/stream", {
      method: "POST", signal: coupe.signal,
      headers: { origin: "http://front.test", "content-type": "application/json", cookie: c.cookie, "x-vercel-forwarded-for": nouvelleIp() },
      body: JSON.stringify({ question: "Quelles licences à Lille ?", conversation_id: CID, tour_cle: cle }),
    }))
    expect((await avis(recus[0].tour_id)).corps.etat).toBe("solde")
    expect((await moi(c.cookie)).reste).toBe(4)
    expect(await couts(recus[0].sujet)).toBe(1)
  })

  it("parti avant l'appel au moteur : rien n'est lancé, la réservation revient", async () => {
    const c = await inscrire()
    const coupe = new AbortController()
    coupe.abort()
    const { POST } = await import("@/app/api/[[...route]]/route")
    await POST(new Request("http://front.test/api/v1/ask/stream", {
      method: "POST", signal: coupe.signal,
      headers: { origin: "http://front.test", "content-type": "application/json", cookie: c.cookie, "x-vercel-forwarded-for": nouvelleIp() },
      body: JSON.stringify({ question: "Quelles licences à Lille ?", conversation_id: CID, tour_cle: nouvelleCle() }),
    }))
    expect(recus).toHaveLength(0)
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("secret du billet absent, base présente : aucun tour ne part sans billet", async () => {
    delete process.env.CLAIRIERE_BILLET_SECRET
    const r = await question(null, { ip: nouvelleIp() })
    expect(recus).toHaveLength(0)
    expect(JSON.parse(String(r.corps).replace(/^data: /, "").trim())).toMatchObject({ type: "mur", aide: true })
  })

  it("rafale sur un tour déjà réservé : rien n'est rendu deux fois", async () => {
    process.env.CLAIRIERE_VISITEURS_PAR_MINUTE = "1"
    try {
      const ip = nouvelleIp()
      const cle = nouvelleCle()
      const visiteur = (await question(null, { ip, cle })).brut.headers.getSetCookie().find((x) => x.startsWith("clairiere_visiteur="))!.split(";")[0]
      const t = recus[0]
      await base().query("UPDATE tours SET etat = 'reserve' WHERE tour_id = $1", [t.tour_id])
      const avant = (await base().query("SELECT utilises FROM quotas WHERE sujet = $1", [t.sujet])).rows[0].utilises
      const r = await appeler("POST", "/v1/ask/stream", { question: "Encore une question ?", conversation_id: CID, tour_cle: cle }, visiteur, { "x-vercel-forwarded-for": ip })
      expect(r.brut.headers.get("content-type")).toContain("text/event-stream")
      expect(r.brut.headers.getSetCookie()).toEqual([])
      expect((await base().query("SELECT utilises FROM quotas WHERE sujet = $1", [t.sujet])).rows[0].utilises).toBe(avant)
    } finally {
      delete process.env.CLAIRIERE_VISITEURS_PAR_MINUTE
    }
  })

  it("réponse perdue entre le moteur et le relais : l'avis qui arrive fait foi, y compris sur un tour rendu", async () => {
    const c = await inscrire()
    reponseMoteur = () => new Response("{}", { status: 500 })
    await question(c.cookie)
    expect((await moi(c.cookie)).reste).toBe(5)
    expect((await avis(recus[0].tour_id)).statut).toBe(200)
    expect((await moi(c.cookie)).reste).toBe(4)
    expect(await couts(recus[0].sujet)).toBe(1)
    // Rejoué, il ne compte pas deux fois.
    await avis(recus[0].tour_id)
    expect((await moi(c.cookie)).reste).toBe(4)
  })

  it("avis perdu sur un tour lancé : l'élève ne paie rien, mais le compteur de coût garde le tour", async () => {
    const c = await inscrire()
    await question(c.cookie)
    const t = recus[0]
    expect((await base().query("SELECT etat FROM tours WHERE tour_id = $1", [t.tour_id])).rows[0].etat).toBe("lance")
    await base().query("UPDATE tours SET cree_le = now() - interval '11 minutes' WHERE tour_id = $1", [t.tour_id])
    expect((await moi(c.cookie)).reste).toBe(5)
    expect(await couts(t.sujet)).toBe(1)
  })

  it("visiteur parti en plein tour : sa question revient, le plafond qui borne la dépense ne revient pas", async () => {
    const ip = nouvelleIp()
    await question(null, { ip })
    const t = recus[0]
    const { rows } = await base().query("SELECT adresse_hachee FROM tours WHERE tour_id = $1", [t.tour_id])
    expect(await plafond(`adresse:${rows[0].adresse_hachee}`)).toBe(1)
    await avis(t.tour_id, { fin: "quitte" })
    expect(await plafond(`adresse:${rows[0].adresse_hachee}`)).toBe(1)
    expect(await plafond("global")).toBe(1)
    // Un tour qui n'a rien coûté rend tout.
    const ip2 = nouvelleIp()
    await question(null, { ip: ip2 })
    await avis(recus[1].tour_id, { court_circuit: true })
    expect(await plafond("global")).toBe(1)
  })

  it("visiteur au mur : au-delà du plafond de l'adresse, plus de cerveau, même avec un mal-être", async () => {
    process.env.CLAIRIERE_VISITEURS_PAR_ADRESSE = "2"
    try {
      const ip = nouvelleIp()
      for (let i = 0; i < 2; i++) expect((await question(null, { ip })).statut).toBe(200)
      expect(recus.map((b) => b.mode)).toEqual(["complet", "complet"])
      for (let i = 0; i < 3; i++) expect((await question(null, { ip })).statut).toBe(200)
      expect(recus.slice(2).map((b) => [b.mode, Boolean(b.sans_cerveau)])).toEqual([["quota", false], ["quota", false], ["quota", true]])
    } finally {
      delete process.env.CLAIRIERE_VISITEURS_PAR_ADRESSE
    }
  })

  it("rafale sans cookie : au-delà du plafond par minute, le moteur n'est plus appelé et l'aide reste à l'écran", async () => {
    process.env.CLAIRIERE_VISITEURS_PAR_MINUTE = "3"
    try {
      const ip = nouvelleIp()
      for (let i = 0; i < 3; i++) expect((await question(null, { ip })).statut).toBe(200)
      expect(recus).toHaveLength(3)
      const r = await question(null, { ip, texte: "Je n'ai plus envie de vivre" })
      expect(r.statut).toBe(200)
      expect(recus).toHaveLength(3)
      expect(r.brut.headers.get("content-type")).toContain("text/event-stream")
      expect(JSON.parse(String(r.corps).replace(/^data: /, "").trim())).toMatchObject({ type: "mur", code: "PAUSE", motif: "indisponible", aide: true })
      // Une autre adresse n'en souffre pas.
      expect((await question(null, { ip: nouvelleIp() })).statut).toBe(200)
      expect(recus).toHaveLength(4)
    } finally {
      delete process.env.CLAIRIERE_VISITEURS_PAR_MINUTE
    }
  })

  it("résumé sans cookie : le sujet est celui de l'adresse, pas un visiteur neuf à chaque appel", async () => {
    reponseMoteur = () => new Response(JSON.stringify({ texte: "Un résumé assez long pour passer le contrôle de longueur.", modele: "m" }), { status: 200 })
    const ip = nouvelleIp()
    const messages = [{ role: "user", content: "Bonjour, quelles études ?" }, { role: "assistant", content: "Voici." }]
    for (let i = 0; i < 2; i++) expect((await appeler("POST", "/v1/summarize", { messages }, null, { "x-vercel-forwarded-for": ip })).statut).toBe(200)
    expect(recus).toHaveLength(2)
    expect(recus[0].sujet).toBe(recus[1].sujet)
  })

  it("résumé avec des cookies de visiteur différents : c'est encore l'adresse qui compte", async () => {
    reponseMoteur = (_b, chemin) => (chemin === "/v2/court" ? new Response(JSON.stringify({ texte: "Un résumé assez long pour passer le contrôle de longueur.", modele: "m" }), { status: 200 }) : fluxOk())
    const ip = nouvelleIp()
    const un = (await question(null, { ip })).brut.headers.getSetCookie().find((x) => x.startsWith("clairiere_visiteur="))!.split(";")[0]
    const deux = (await question(null, { ip })).brut.headers.getSetCookie().find((x) => x.startsWith("clairiere_visiteur="))!.split(";")[0]
    recus = []
    const messages = [{ role: "user", content: "Bonjour, quelles études ?" }, { role: "assistant", content: "Voici." }]
    for (const cookie of [un, deux]) await appeler("POST", "/v1/summarize", { messages }, cookie, { "x-vercel-forwarded-for": ip })
    expect(recus).toHaveLength(2)
    expect(recus[0].sujet).toBe(recus[1].sujet)
  })

  it("une reprise sur une autre conversation suit la conversation réellement servie", async () => {
    const c = await inscrire()
    const cle = nouvelleCle()
    reponseMoteur = () => new Response(JSON.stringify({ code: "COMPTE_OCCUPE" }), { status: 409 })
    await question(c.cookie, { cle, cid: "conversation-premiere" })
    reponseMoteur = fluxOk
    await question(c.cookie, { cle, cid: "conversation-seconde" })
    const { rows } = await base().query("SELECT conversation_hache FROM tours WHERE tour_id = $1", [recus.at(-1)!.tour_id])
    expect(rows[0].conversation_hache).toBe(hacher("conversation-seconde"))
  })
})

describe("détresse : rien en base ne dit qu'un élève en a exprimé une", () => {
  const compteLie = async (id: string) => {
    const { rows } = await base().query("SELECT table_name FROM information_schema.columns WHERE table_name = 'conversations_sensibles' AND column_name = 'compte_id'")
    const lien = rows.length ? (await base().query("SELECT 1 FROM conversations_sensibles WHERE compte_id = $1", [id])).rows.length : 0
    const tours = (await base().query("SELECT 1 FROM tours WHERE compte_id = $1 AND sensible", [id])).rows.length
    return { lien, tours }
  }

  it("après un avis sensible : aucune ligne ne relie le compte à la détresse, et les écritures restent refusées", async () => {
    const c = await inscrire()
    const cid = `conversation-sensible-${++suivant}`
    await question(c.cookie, { cid })
    const t = recus.at(-1)!
    await avis(t.tour_id, { sensible: true })
    expect(await compteLie(c.id)).toEqual({ lien: 0, tours: 0 })
    const { rows } = await base().query("SELECT compte_id, sujet = $2 AS sujet_du_compte, conversation_hache, tour_cle, adresse_hachee FROM tours WHERE tour_id = $1", [t.tour_id, t.sujet])
    expect(rows[0]).toMatchObject({ compte_id: null, sujet_du_compte: false, conversation_hache: null, adresse_hachee: null })
    expect(rows[0].tour_cle).not.toContain("tour-cle")
    expect((await ecrire(conv(cid), c.cookie)).statut).toBe(409)
    expect(await lister(c.cookie)).toEqual([])
  })

  it("la ligne de coût survit : le rejeu du tour reste refusé, et la dépense se lit encore", async () => {
    const c = await inscrire()
    const cle = nouvelleCle()
    await question(c.cookie, { cle })
    const t = recus.at(-1)!
    await avis(t.tour_id, { sensible: true, cout_usd: 0.3 })
    expect((await question(c.cookie, { cle })).corps.code).toBe("BILLET_DEJA_UTILISE")
    expect(Number((await base().query("SELECT cout_usd FROM tours WHERE tour_id = $1", [t.tour_id])).rows[0].cout_usd)).toBe(0.3)
  })

  it("avis sensible tardif, après le solde de panne : même chose", async () => {
    const c = await inscrire()
    const cid = `conversation-sensible-${++suivant}`
    await question(c.cookie, { cid })
    const t = recus.at(-1)!
    await base().query("UPDATE tours SET cree_le = now() - interval '11 minutes' WHERE tour_id = $1", [t.tour_id])
    await moi(c.cookie)
    expect((await avis(t.tour_id, { sensible: true })).corps.etat).toBe("deja")
    expect(await compteLie(c.id)).toEqual({ lien: 0, tours: 0 })
    expect((await ecrire(conv(cid), c.cookie)).statut).toBe(409)
  })

  it("détresse posée en visiteur, puis inscription : l'import est refusé par le serveur, sans dépendre des marques du navigateur", async () => {
    const cid = `conversation-visiteur-${++suivant}`
    await question(null, { cid, ip: nouvelleIp() })
    await avis(recus.at(-1)!.tour_id, { sensible: true })
    const c = await inscrire()
    const r = await appeler("POST", "/v1/conversations/import", { conversations: [conv(cid)] }, c.cookie)
    expect(r.corps.exclues).toEqual([cid])
    expect(await lister(c.cookie)).toEqual([])
  })

  it("tour de visiteur encore en vol, puis inscription : l'écriture attend", async () => {
    const cid = `conversation-visiteur-${++suivant}`
    await question(null, { cid, ip: nouvelleIp() })
    const c = await inscrire()
    expect((await ecrire(conv(cid), c.cookie)).statut).toBe(423)
  })

  it("une question sans réponse, qui n'a peut-être jamais vu le filtre, ne part jamais en base", async () => {
    const c = await inscrire()
    const cid = `conversation-sans-reponse-${++suivant}`
    const secret = "PHRASE-JAMAIS-FILTREE"
    const d = conv(cid)
    d.messages = [{ id: "m0", role: "user", content: secret, createdAt: maj } as StoredConversation["messages"][number], ...d.messages]
    expect((await ecrire(d, c.cookie)).statut).toBe(200)
    const lu = await lister(c.cookie)
    expect(JSON.stringify(lu)).not.toContain(secret)
    expect(lu[0].messages.map((m) => m.id)).toEqual(["m1", "m2"])
  })

  it("filtre muet (`done.sensible`) : la marque seule suffit à refuser", async () => {
    const c = await inscrire()
    expect((await ecrire(conv(`conversation-muette-${++suivant}`, { sensible: true }), c.cookie)).statut).toBe(409)
    expect(await lister(c.cookie)).toEqual([])
  })

  it("le tour d'un autre compte sur le même id ne fait pas patienter", async () => {
    const a = await inscrire()
    const b = await inscrire()
    const cid = `conversation-partagee-${++suivant}`
    await question(a.cookie, { cid })
    expect((await ecrire(conv(cid), b.cookie)).statut).toBe(200)
  })

  it("avis tardif et non sensible : la conversation s'écrit", async () => {
    const c = await inscrire()
    const cid = `conversation-tardive-${++suivant}`
    await question(c.cookie, { cid })
    await base().query("UPDATE tours SET cree_le = now() - interval '11 minutes' WHERE tour_id = $1", [recus.at(-1)!.tour_id])
    await moi(c.cookie)
    await avis(recus.at(-1)!.tour_id)
    expect((await ecrire(conv(cid), c.cookie)).statut).toBe(200)
  })
})

describe("effacement : ce qui est effacé ne revient pas", () => {
  it("un second appareil ne fait pas revenir une conversation effacée", async () => {
    const c = await inscrire()
    const id = `conversation-effacee-${++suivant}`
    expect((await ecrire(conv(id), c.cookie)).statut).toBe(200)
    expect((await appeler("DELETE", `/v1/conversations/${id}`, undefined, c.cookie)).statut).toBe(200)
    const r = await ecrire(conv(id), c.cookie)
    expect(r.statut).toBe(410)
    expect(r.corps.code).toBe("CONVERSATION_EFFACEE")
    expect(await lister(c.cookie)).toEqual([])
    expect((await appeler("POST", "/v1/conversations/import", { conversations: [conv(id)] }, c.cookie)).corps.exclues).toEqual([id])
  })

  it("effacée alors qu'un envoi était encore en route : il n'écrit rien", async () => {
    const c = await inscrire()
    const id = `conversation-en-route-${++suivant}`
    expect((await appeler("DELETE", `/v1/conversations/${id}`, undefined, c.cookie)).statut).toBe(200)
    expect((await ecrire(conv(id), c.cookie)).statut).toBe(410)
  })

  it("« tout effacer » : ce qui existait avant ne revient pas, ce qui commence après s'écrit", async () => {
    const c = await inscrire()
    const avant = `conversation-avant-${++suivant}`
    expect((await ecrire(conv(avant), c.cookie)).statut).toBe(200)
    expect((await appeler("DELETE", "/v1/conversations", undefined, c.cookie)).statut).toBe(200)
    expect((await ecrire(conv(avant), c.cookie)).statut).toBe(410)
    const apres = `conversation-apres-${++suivant}`
    const futur = new Date(Date.now() + 60_000).toISOString()
    expect((await ecrire(conv(apres, { court_circuit: false }, futur), c.cookie)).statut).toBe(200)
    expect((await lister(c.cookie)).map((x) => x.id)).toEqual([apres])
  })

  it("la suppression du compte retire l'adresse de « Me prévenir », même laissée sans être connecté", async () => {
    const email = adresse()
    expect((await appeler("POST", "/v1/rendez-vous/prevenir", { email })).statut).toBe(200)
    const c = await connecter(email)
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14" }, c.cookie)
    expect((await appeler("DELETE", "/v1/compte", undefined, c.cookie)).statut).toBe(200)
    expect((await base().query("SELECT 1 FROM me_prevenir WHERE email = $1", [email])).rows).toEqual([])
  })

  it("l'effacement ne touche pas au code d'une autre adresse (le _ d'un e-mail n'est pas un joker)", async () => {
    const stamp = Date.now()
    const a = `a_b${stamp}@exemple.test`
    const b = `axb${stamp}@exemple.test`
    const c = await connecter(a)
    await appeler("POST", "/auth/email-otp/send-verification-otp", { email: b, type: "sign-in" })
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14" }, c.cookie)
    expect((await base().query("SELECT 1 FROM codes WHERE identifiant LIKE $1", [`%${b}%`])).rows).toHaveLength(1)
    await appeler("DELETE", "/v1/compte", undefined, c.cookie)
    expect((await base().query("SELECT 1 FROM codes WHERE identifiant LIKE $1", [`%${b}%`])).rows).toHaveLength(1)
  })

  it("la tâche de nettoyage ne garde ni adresse, ni IP, ni code au-delà de leur usage", async () => {
    process.env.CRON_SECRET = "secret-taches-assez-long"
    const vieux = "ancienne@exemple.test"
    await base().query("INSERT INTO envois_codes (cle, fenetre) VALUES ($1, now() - interval '2 days')", [vieux])
    await base().query("INSERT INTO codes (id, identifiant, valeur, expire_le) VALUES ('code-perime', $1, 'x', now() - interval '2 days')", [`sign-in-otp-${vieux}`])
    await base().query("INSERT INTO limites (id, cle, compte, dernier_appel) VALUES ('limite-perimee', '198.51.100.9|/x', 1, $1)", [Date.now() - 3 * 86_400_000])
    await base().query("INSERT INTO plafonds_visiteurs (cle, jour, tours) VALUES ('adresse:vieille', (now() - interval '3 days')::date, 1)")
    const r = await appeler("GET", "/v1/taches/quotidienne", undefined, null, { authorization: "Bearer secret-taches-assez-long" })
    expect(r.statut).toBe(200)
    expect((await base().query("SELECT 1 FROM envois_codes WHERE cle = $1", [vieux])).rows).toEqual([])
    expect((await base().query("SELECT 1 FROM codes WHERE id = 'code-perime'")).rows).toEqual([])
    expect((await base().query("SELECT 1 FROM limites WHERE id = 'limite-perimee'")).rows).toEqual([])
    expect((await base().query("SELECT 1 FROM plafonds_visiteurs WHERE cle = 'adresse:vieille'")).rows).toEqual([])
    delete process.env.CRON_SECRET
  })
})

describe("date de naissance : une fuite de la base ne la donne pas", () => {
  it("`majeur_le` n'en est plus la copie au jour près, et `mineur` reste exact", async () => {
    const d = new Date()
    const y = d.getUTCFullYear() - 18
    const m = String(d.getUTCMonth() + 1).padStart(2, "0")
    // Le 1er du mois courant, il y a 18 ans : majeur aujourd'hui, quel que soit le jour où le test tourne.
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: `${y}-${m}-01` }, c.cookie)
    const { rows } = await base().query("SELECT majeur_le FROM profils WHERE compte_id = $1", [c.id])
    expect(rows[0].majeur_le.slice(8)).toBe("01")
    expect(rows[0].majeur_le > `${d.getUTCFullYear()}-${m}-01`).toBe(true)
    expect((await moi(c.cookie)).mineur).toBe(false)
  })

  it("au jour près, la date de naissance ne se relit plus", async () => {
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14" }, c.cookie)
    expect((await base().query("SELECT majeur_le FROM profils WHERE compte_id = $1", [c.id])).rows[0].majeur_le).toBe("2026-04-01")
    const decembre = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: "2009-12-31" }, decembre.cookie)
    expect((await base().query("SELECT majeur_le FROM profils WHERE compte_id = $1", [decembre.id])).rows[0].majeur_le).toBe("2028-01-01")
    expect((await moi(decembre.cookie)).mineur).toBe(true)
  })

  it("l'outil de Matteo ne donne que mineur ou majeur", async () => {
    process.env.CLAIRIERE_OUTIL_SECRET = "secret-outil"
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14" }, c.cookie)
    const r = await appeler("GET", `/v1/outil/compte?email=${encodeURIComponent(c.email)}`, undefined, null, { authorization: "Bearer secret-outil" })
    expect(r.statut).toBe(200)
    expect(JSON.stringify(r.corps)).not.toContain("majeur_le")
    expect(r.corps.profil.mineur).toBe(false)
    delete process.env.CLAIRIERE_OUTIL_SECRET
  })
})

describe("journaux", () => {
  it("un refus 422 du moteur n'écrit jamais le texte de l'élève", async () => {
    const espion = vi.spyOn(console, "error").mockImplementation(() => {})
    const c = await inscrire()
    const texte = "PHRASE-DE-DETRESSE-DANS-LE-JOURNAL"
    reponseMoteur = () => new Response(JSON.stringify({ detail: [{ type: "string_too_long", loc: ["body", "question"], input: texte }] }), { status: 422 })
    expect((await question(c.cookie, { texte })).statut).toBe(400)
    reponseMoteur = () => new Response(JSON.stringify({ detail: texte }), { status: 500 })
    expect((await question(c.cookie, { texte })).statut).toBe(502)
    expect(JSON.stringify(espion.mock.calls)).not.toContain(texte)
  })
})

describe("e-mails : aucune route n'envoie de code hors de la limite", () => {
  const nombre = async (a: string) => (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a)}`)).corps.courriels.length as number

  it("le changement d'adresse ne bombarde pas une boîte tierce", async () => {
    const c = await inscrire()
    const cible = adresse()
    const statuts: number[] = []
    for (let i = 0; i < 5; i++) statuts.push((await appeler("POST", "/v1/compte/email", { email: cible }, c.cookie)).statut)
    expect(await nombre(cible)).toBe(3)
    expect(statuts.slice(3)).toEqual([429, 429])
  })

  it("les routes de mot de passe du greffon sont fermées : aucun mot de passe ici", async () => {
    const c = await connecter()
    for (const chemin of ["/auth/email-otp/request-password-reset", "/auth/forget-password/email-otp"]) {
      expect((await appeler("POST", chemin, { email: c.email })).statut).toBe(404)
    }
    expect(await nombre(c.email)).toBe(1)
    await dernierCode(c.email)
    expect((await appeler("POST", "/auth/update-user", { name: "Texte libre en clair" }, c.cookie)).statut).toBe(404)
    expect((await base().query("SELECT nom FROM comptes WHERE id = $1", [c.id])).rows[0].nom).toBe("")
  })
})

describe("leviers de falsification", () => {
  it("jamais actifs en production, même posés par erreur", () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "age_ignore"
    expect(sabotage("age_ignore")).toBe(true)
    process.env.VERCEL_ENV = "production"
    const vitest = process.env.VITEST
    delete process.env.VITEST
    try {
      expect(sabotage("age_ignore")).toBe(false)
    } finally {
      process.env.VITEST = vitest
      delete process.env.VERCEL_ENV
      delete process.env.CLAIRIERE_SABOTAGE_COMPTES
    }
  })
})
