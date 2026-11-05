// @vitest-environment node
/**
 * L3 du chantier comptes, sur un vrai PostgreSQL et par la vraie route du relais ; seul le moteur est doublé (docs/comptes/CONTRACT.md, 3.4 et 4).
 * Le moteur doublé lit le vrai billet : ce test voit ce que le site lui envoie réellement. Levier de chaque garantie : `CLAIRIERE_SABOTAGE_COMPTES`.
 */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { avisSigneValide } from "../avis"
import { base } from "../base"
import { creerCode } from "../codes"
import { solde } from "../compteur"
import { ouvrirDroit } from "../droits"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, connecter, inscrire } from "./parcours"

const V = JSON.parse(readFileSync("docs/comptes/CONTRACT-vecteurs.json", "utf8"))
const CID = "conversation-de-test-01"
let supprimer: () => Promise<void>
let url: string
let suivant = 0

beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

type Billet = { tour_id: string; sujet: string; classe: string; mode: string; motif_pause?: string; cid: string }
let recus: Billet[] = []
let reponseMoteur: (b: Billet) => Response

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
    return reponseMoteur(b)
  }))
  await base().query("TRUNCATE plafonds_visiteurs")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  oublierAuth()
})

const sabotage = (s: string) => {
  process.env.CLAIRIERE_SABOTAGE_COMPTES = s
}
async function question(cookie: string | null, tourCle = `tour-cle-${++suivant}-000`, ip?: string) {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: CID, tour_cle: tourCle }, cookie, ip ? { "x-vercel-forwarded-for": ip } : {})
  const posee = r.brut.headers.getSetCookie().find((c) => c.startsWith("clairiere_visiteur="))
  return { ...r, billet: recus.at(-1), visiteur: posee ? posee.split(";")[0] : null, tourCle }
}
async function avis(tourId: string, s: Record<string, unknown> = {}, secret = "secret-de-test-avis") {
  const corps = JSON.stringify({ v: 1, tour_id: tourId, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, cout_usd: 0.2, version: "v2v", latence_s: 1, ...s })
  const t = Math.floor(Date.now() / 1000)
  const sig = createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")
  const r = new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": `t=${t},v1=${sig}` }, body: corps })
  const { POST } = await import("@/app/api/[[...route]]/route")
  const brut = await POST(r)
  return { statut: brut.status, corps: await brut.json() }
}
const moi = async (cookie: string | null) => (await appeler("GET", "/v1/moi", undefined, cookie)).corps
async function poserEtSolder(cookie: string, s: Record<string, unknown> = {}) {
  const q = await question(cookie)
  expect(q.statut).toBe(200)
  expect((await avis(q.billet!.tour_id, s)).statut).toBe(200)
  return q
}

describe("règles écrites dans le contrat", () => {
  it("le solde suit les 16 cas du vecteur", () => {
    expect(V.soldes).toHaveLength(16)
    for (const c of V.soldes) expect([c.cas, solde(c)]).toEqual([c.cas, { commercial: c.commercial, cout: c.cout }])
  })

  it("la signature de l'avis suit les vecteurs", () => {
    process.env.CLAIRIERE_AVIS_SECRET = V.secrets_de_test.avis
    expect(V.avis).toHaveLength(4)
    for (const a of V.avis) expect([a.id, avisSigneValide(a.corps, a.signature, V.maintenant)]).toEqual([a.id, a.valide])
  })

  it("levier avis_non_verifie : une signature fausse passe (la garantie sait échouer)", () => {
    process.env.CLAIRIERE_AVIS_SECRET = V.secrets_de_test.avis
    sabotage("avis_non_verifie")
    expect(avisSigneValide(V.avis[3].corps, V.avis[3].signature, V.maintenant)).toBe(true)
  })

  it("sans secret, aucun avis n'est valide", () => {
    delete process.env.CLAIRIERE_AVIS_SECRET
    expect(avisSigneValide(V.avis[0].corps, V.avis[0].signature, V.maintenant)).toBe(false)
  })
})

describe("fenêtre du samedi, sur PostgreSQL", () => {
  it("chaque heure de deux ans, heure d'été comprise : dernier samedi 6 h à Paris, jamais dans le futur", async () => {
    const { rows } = await base().query(`
      WITH h AS (SELECT i, fenetre_samedi(i, 6) AS f FROM generate_series('2026-11-01T00:00:00Z'::timestamptz, '2028-11-01T00:00:00Z', interval '1 hour') i)
      SELECT count(*)::int AS total,
        count(*) FILTER (WHERE f > i)::int AS futur,
        count(*) FILTER (WHERE i - f >= interval '7 days 1 hour')::int AS trop_vieux,
        count(*) FILTER (WHERE extract(isodow from f AT TIME ZONE 'Europe/Paris') <> 6)::int AS pas_samedi,
        count(*) FILTER (WHERE extract(hour from f AT TIME ZONE 'Europe/Paris') <> 6 OR extract(minute from f AT TIME ZONE 'Europe/Paris') <> 0)::int AS pas_six_heures,
        count(DISTINCT f)::int AS semaines
      FROM h`)
    expect(rows[0]).toEqual({ total: 17_545, futur: 0, trop_vieux: 0, pas_samedi: 0, pas_six_heures: 0, semaines: 105 })
  })

  it("à la bascule : vendredi soir, ancienne semaine ; samedi 6 h pile, nouvelle", async () => {
    const f = async (t: string) => new Date((await base().query("SELECT fenetre_samedi($1::timestamptz, 6) AS f", [t])).rows[0].f).toISOString()
    expect(await f("2026-11-07T04:59:59Z")).toBe("2026-10-31T05:00:00.000Z") // samedi 5 h 59 à Paris, en hiver
    expect(await f("2026-11-07T05:00:00Z")).toBe("2026-11-07T05:00:00.000Z") // samedi 6 h
    expect(await f("2027-07-03T04:00:00Z")).toBe("2027-07-03T04:00:00.000Z") // samedi 6 h, en été
  })
})

describe("question sans compte", () => {
  it("une question complète, un cookie signé posé, puis l'invitation", async () => {
    const a = await question(null)
    expect(a.statut).toBe(200)
    expect(a.billet).toMatchObject({ classe: "sans_compte", mode: "complet" })
    expect(a.visiteur).toMatch(/^clairiere_visiteur=/)
    await avis(a.billet!.tour_id)
    expect((await moi(a.visiteur)).reste).toBe(0)
    const b = await question(a.visiteur)
    expect(b.billet).toMatchObject({ classe: "sans_compte", mode: "quota", sujet: a.billet!.sujet })
  })

  it("un cookie fabriqué vaut un nouveau visiteur, pas celui qu'il imite", async () => {
    const a = await question(null)
    const faux = `${a.visiteur!.split(".")[0]}.signature-fausse`
    const b = await question(faux)
    expect(b.billet!.sujet).not.toBe(a.billet!.sujet)
  })

  it("une salutation ne consomme pas la question", async () => {
    const a = await question(null)
    await avis(a.billet!.tour_id, { court_circuit: true })
    expect((await moi(a.visiteur)).reste).toBe(1)
    expect((await question(a.visiteur)).billet!.mode).toBe("complet")
  })

  it("plafond par adresse : un cookie effacé ne donne plus rien au-delà, une autre adresse si", async () => {
    process.env.CLAIRIERE_VISITEURS_PAR_ADRESSE = "2"
    try {
      const ip = "203.0.113.50"
      expect((await question(null, undefined, ip)).billet!.mode).toBe("complet")
      expect((await question(null, undefined, ip)).billet!.mode).toBe("complet")
      expect((await question(null, undefined, ip)).billet!.mode).toBe("quota")
      expect((await question(null, undefined, "203.0.113.51")).billet!.mode).toBe("complet")
    } finally {
      delete process.env.CLAIRIERE_VISITEURS_PAR_ADRESSE
    }
  })

  it("plafond global : mille adresses ne dépassent pas le plafond du jour, et rien ne fuit à l'échec", async () => {
    process.env.CLAIRIERE_VISITEURS_JOUR = "2"
    try {
      const modes: string[] = []
      for (let i = 0; i < 4; i++) modes.push((await question(null, undefined, `203.0.113.${60 + i}`)).billet!.mode)
      expect(modes).toEqual(["complet", "complet", "quota", "quota"])
      const { rows } = await base().query("SELECT count(*)::int AS n FROM plafonds_visiteurs WHERE cle LIKE 'adresse:%' AND tours > 0")
      expect(rows[0].n).toBe(2)
    } finally {
      delete process.env.CLAIRIERE_VISITEURS_JOUR
    }
  })

  it("l'adresse n'est jamais en clair", async () => {
    await question(null, undefined, "203.0.113.77")
    const { rows } = await base().query("SELECT adresse_hachee, sujet FROM tours ORDER BY cree_le DESC LIMIT 1")
    expect(JSON.stringify(rows)).not.toContain("203.0.113.77")
  })
})

describe("compte gratuit", () => {
  it("sans âge : aucune question ne part, et le moteur n'est pas appelé", async () => {
    const c = await connecter()
    const r = await question(c.cookie)
    expect([r.statut, r.corps.code]).toEqual([403, "ONBOARDING_REQUIS"])
    expect(recus).toHaveLength(0)
  })

  it("5 questions, puis le mur. La question sans compte ne compte pas", async () => {
    const c = await inscrire()
    expect(await moi(c.cookie)).toMatchObject({ reste: 5, offre: "gratuit" })
    for (let i = 0; i < 5; i++) expect((await poserEtSolder(c.cookie)).billet).toMatchObject({ classe: "gratuit", mode: "complet" })
    const m = await moi(c.cookie)
    expect(m.reste).toBe(0)
    expect(new Date(m.retour_le).getTime()).toBeGreaterThan(Date.now())
    expect((await question(c.cookie)).billet).toMatchObject({ classe: "gratuit", mode: "quota" })
  })

  it("ne comptent pas pour l'élève : salutation, crise, détresse, panne, secours, élève parti", async () => {
    const c = await inscrire()
    for (const s of [{ court_circuit: true }, { court_circuit: true, sensible: true }, { sensible: true }, { fin: "erreur", erreur: "MODELE_EN_PANNE" }, { secours: "echeance" }, { fin: "quitte" }]) await poserEtSolder(c.cookie, s)
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("élève parti une fois le texte envoyé : la question compte (décision 14329)", async () => {
    const c = await inscrire()
    await poserEtSolder(c.cookie, { fin: "quitte", texte_envoye: true })
    expect((await moi(c.cookie)).reste).toBe(4)
  })

  it("parti avant le texte, ou moteur qui ne dit rien : elle ne compte pas", async () => {
    const c = await inscrire()
    await poserEtSolder(c.cookie, { fin: "quitte", texte_envoye: false })
    await poserEtSolder(c.cookie, { fin: "quitte" })
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("parti après le texte : une panne de notre côté, une détresse, une salutation ne comptent toujours pas", async () => {
    const c = await inscrire()
    for (const s of [{ secours: "echeance" }, { sensible: true }, { court_circuit: true }, { erreur: "MODELE_EN_PANNE" }]) await poserEtSolder(c.cookie, { fin: "quitte", texte_envoye: true, ...s })
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("levier quitte_gratuit : le texte reçu ne compte plus (la garantie sait échouer)", async () => {
    const c = await inscrire()
    sabotage("quitte_gratuit")
    await poserEtSolder(c.cookie, { fin: "quitte", texte_envoye: true })
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("le compteur de coût, lui, garde ce qui a coûté : 4 sur 6", async () => {
    const c = await inscrire()
    const q = await question(c.cookie)
    for (const s of [{ court_circuit: true }, { sensible: true }, { fin: "erreur", erreur: "MODELE_EN_PANNE" }, { secours: "echeance" }]) await poserEtSolder(c.cookie, s)
    await avis(q.billet!.tour_id, { fin: "quitte" })
    const { rows } = await base().query("SELECT tours FROM couts_jour WHERE sujet = $1", [q.billet!.sujet])
    expect(rows[0].tours).toBe(4)
  })

  it("une nouvelle semaine rend le quota", async () => {
    const c = await inscrire()
    const q = await poserEtSolder(c.cookie)
    expect((await moi(c.cookie)).reste).toBe(4)
    await base().query("UPDATE quotas SET fenetre = fenetre - interval '7 days' WHERE sujet = $1", [q.billet!.sujet])
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("réservation atomique : 8 onglets à une question restante, un seul passe", async () => {
    const c = await inscrire()
    for (let i = 0; i < 4; i++) await poserEtSolder(c.cookie)
    const r = await Promise.all(Array.from({ length: 8 }, () => question(c.cookie)))
    expect(r.every((x) => x.statut === 200)).toBe(true)
    const modes = recus.slice(-8).map((b) => b.mode).sort()
    expect(modes.filter((m) => m === "complet")).toHaveLength(1)
    expect(modes.filter((m) => m === "quota")).toHaveLength(7)
  })

  it("levier quota_non_atomique : plusieurs passent (la garantie sait échouer)", async () => {
    const c = await inscrire()
    for (let i = 0; i < 4; i++) await poserEtSolder(c.cookie)
    sabotage("quota_non_atomique")
    await Promise.all(Array.from({ length: 8 }, () => question(c.cookie)))
    expect(recus.slice(-8).filter((b) => b.mode === "complet").length).toBeGreaterThan(1)
  }, 30_000)
})

describe("reprise et réservation", () => {
  const verrou = (code = "CONVERSATION_OCCUPEE") => () => new Response(JSON.stringify({ error: "occupé", code }), { status: 409 })

  it("un 409 rend la réservation, et la reprise garde le même tour sans consommer deux fois", async () => {
    const c = await inscrire()
    reponseMoteur = verrou()
    const cle = "tour-cle-reprise-01"
    for (let i = 0; i < 3; i++) {
      const r = await question(c.cookie, cle)
      expect([r.statut, r.corps.code]).toEqual([409, "CONVERSATION_OCCUPEE"])
      expect((await moi(c.cookie)).reste).toBe(5)
    }
    reponseMoteur = fluxOk
    const r = await question(c.cookie, cle)
    expect(r.statut).toBe(200)
    expect(new Set(recus.map((b) => b.tour_id)).size).toBe(1)
    expect((await moi(c.cookie)).reste).toBe(4)
    await avis(recus[0].tour_id)
    expect((await moi(c.cookie)).reste).toBe(4)
  })

  it("COMPTE_OCCUPE passe tel quel, et rend aussi", async () => {
    const c = await inscrire()
    reponseMoteur = verrou("COMPTE_OCCUPE")
    expect((await question(c.cookie)).corps.code).toBe("COMPTE_OCCUPE")
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("moteur en panne avant le flux : rien n'est consommé", async () => {
    const c = await inscrire()
    reponseMoteur = () => new Response("{}", { status: 500 })
    expect((await question(c.cookie)).statut).toBe(502)
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("un tour déjà lancé rejoué : refus, sans appeler le moteur", async () => {
    const c = await inscrire()
    const a = await question(c.cookie, "tour-cle-deja-lance")
    expect(a.statut).toBe(200)
    const n = recus.length
    const b = await question(c.cookie, "tour-cle-deja-lance")
    expect([b.statut, b.corps.code]).toEqual([409, "BILLET_DEJA_UTILISE"])
    expect(recus).toHaveLength(n)
    expect((await moi(c.cookie)).reste).toBe(4)
  })

  it("sans avis pendant 10 minutes : soldé en panne, en faveur de l'élève", async () => {
    const c = await inscrire()
    const q = await question(c.cookie)
    expect((await moi(c.cookie)).reste).toBe(4)
    await base().query("UPDATE tours SET cree_le = now() - interval '11 minutes' WHERE tour_id = $1", [q.billet!.tour_id])
    expect((await moi(c.cookie)).reste).toBe(5)
    const { rows } = await base().query("SELECT etat, commercial FROM tours WHERE tour_id = $1", [q.billet!.tour_id])
    expect(rows[0]).toEqual({ etat: "panne", commercial: 0 })
    // L'avis tardif met à jour le coût, jamais le compteur commercial.
    expect((await avis(q.billet!.tour_id, { cout_usd: 0.3 })).corps.etat).toBe("deja")
    expect((await moi(c.cookie)).reste).toBe(5)
    expect(Number((await base().query("SELECT cout_usd FROM tours WHERE tour_id = $1", [q.billet!.tour_id])).rows[0].cout_usd)).toBe(0.3)
  })
})

describe("avis de fin de tour", () => {
  it("idempotent : le second avis ne change rien", async () => {
    const c = await inscrire()
    const q = await question(c.cookie)
    expect((await avis(q.billet!.tour_id, { court_circuit: true })).corps.etat).toBe("solde")
    expect((await moi(c.cookie)).reste).toBe(5)
    expect((await avis(q.billet!.tour_id, { court_circuit: true })).corps.etat).toBe("deja")
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  describe("un tour rejoué ne compte qu'une fois", () => {
    const quitte = { fin: "quitte", texte_envoye: true }

    it("deux avis du même tour quitté après le texte", async () => {
      const c = await inscrire()
      const q = await question(c.cookie)
      expect((await avis(q.billet!.tour_id, quitte)).corps.etat).toBe("solde")
      expect((await avis(q.billet!.tour_id, quitte)).corps.etat).toBe("deja")
      expect((await moi(c.cookie)).reste).toBe(4)
    })

    it("la même question renvoyée après coup : refusée, sans compter de nouveau", async () => {
      const c = await inscrire()
      const q = await question(c.cookie)
      await avis(q.billet!.tour_id, quitte)
      const encore = await question(c.cookie, q.tourCle)
      expect(encore.corps.code).toBe("BILLET_DEJA_UTILISE")
      expect((await moi(c.cookie)).reste).toBe(4)
    })

    it("réservation rendue sur un 409, puis l'avis du tour que le moteur avait lancé quand même", async () => {
      const c = await inscrire()
      reponseMoteur = () => new Response(JSON.stringify({ code: "CONVERSATION_OCCUPEE", error: "x" }), { status: 409, headers: { "content-type": "application/json" } })
      const q = await question(c.cookie)
      expect((await moi(c.cookie)).reste).toBe(5)
      expect((await avis(q.billet!.tour_id, quitte)).corps.etat).toBe("solde")
      expect((await moi(c.cookie)).reste).toBe(4)
      expect((await avis(q.billet!.tour_id, quitte)).corps.etat).toBe("deja")
      expect((await moi(c.cookie)).reste).toBe(4)
    })

    it("un avis qui arrive après le solde de panne ne compte pas", async () => {
      const c = await inscrire()
      const q = await question(c.cookie)
      await base().query("UPDATE tours SET cree_le = now() - interval '11 minutes' WHERE tour_id = $1", [q.billet!.tour_id])
      expect((await moi(c.cookie)).reste).toBe(5)
      expect((await avis(q.billet!.tour_id, quitte)).corps.etat).toBe("deja")
      expect((await moi(c.cookie)).reste).toBe(5)
    })
  })

  it("levier solde_double : le second avis rend une seconde fois (la garantie sait échouer)", async () => {
    const c = await inscrire()
    await poserEtSolder(c.cookie)
    const q = await question(c.cookie)
    expect((await moi(c.cookie)).reste).toBe(3)
    await avis(q.billet!.tour_id, { court_circuit: true })
    expect((await moi(c.cookie)).reste).toBe(4)
    sabotage("solde_double")
    await avis(q.billet!.tour_id, { court_circuit: true })
    expect((await moi(c.cookie)).reste).toBe(5)
  })

  it("signature fausse : 401, rien n'est soldé", async () => {
    const c = await inscrire()
    const q = await question(c.cookie)
    expect((await avis(q.billet!.tour_id, { court_circuit: true }, "autre-secret")).statut).toBe(401)
    expect((await moi(c.cookie)).reste).toBe(4)
  })

  it("tour inconnu : 404, le moteur n'insiste pas", async () => expect((await avis("tour-inconnu-0000")).statut).toBe(404))

  it("corps illisible : 400, jamais 500", async () => expect((await avis("a b")).statut).toBe(400))
})

describe("premium et codes", () => {
  it("premium : mode complet, pas de compteur, et au-delà de 5", async () => {
    const c = await inscrire()
    await ouvrirDroit({ compteId: c.id, source: "attribution", offre: "mois", payeur: "eleve", cleIdempotence: `p-${c.id}` })
    for (let i = 0; i < 7; i++) expect((await poserEtSolder(c.cookie)).billet).toMatchObject({ classe: "premium", mode: "complet" })
    expect(await moi(c.cookie)).toMatchObject({ offre: "mois", reste: null, retour_le: null })
  })

  it("code : ouvre le droit une fois, jamais stocké en clair, et le mauvais code n'ouvre rien", async () => {
    const code = await creerCode({ offre: "pack", finLe: new Date(Date.now() + 86_400_000) })
    expect(JSON.stringify((await base().query("SELECT * FROM codes_premium")).rows)).not.toContain(code.replace(/-/g, ""))
    const a = await inscrire()
    const b = await inscrire()
    expect((await appeler("POST", "/v1/codes/utiliser", { code: "FAUX-FAUX-FAUX" }, a.cookie)).corps.code).toBe("CODE_INVALIDE")
    const ok = await appeler("POST", "/v1/codes/utiliser", { code: code.toLowerCase() }, a.cookie)
    expect(ok.statut).toBe(200)
    expect(ok.corps).toMatchObject({ offre: "pack", reste: null })
    expect((await appeler("POST", "/v1/codes/utiliser", { code }, b.cookie)).corps.code).toBe("CODE_INVALIDE")
  })

  it("un code à usage unique tiré par 8 comptes ensemble : un seul droit", async () => {
    const code = await creerCode({ offre: "mois" })
    const comptes = await Promise.all(Array.from({ length: 4 }, () => inscrire()))
    const r = await Promise.all(comptes.map((c) => appeler("POST", "/v1/codes/utiliser", { code }, c.cookie)))
    expect(r.filter((x) => x.statut === 200)).toHaveLength(1)
  })

  it("déjà premium : le code n'est pas consommé", async () => {
    const code = await creerCode({ offre: "mois" })
    const a = await inscrire()
    await ouvrirDroit({ compteId: a.id, source: "attribution", offre: "mois", payeur: "eleve", cleIdempotence: `d-${a.id}` })
    expect((await appeler("POST", "/v1/codes/utiliser", { code }, a.cookie)).statut).toBe(400)
    const b = await inscrire()
    expect((await appeler("POST", "/v1/codes/utiliser", { code }, b.cookie)).statut).toBe(200)
  })

  it("un code exige une session", async () => expect((await appeler("POST", "/v1/codes/utiliser", { code: "X" })).corps.code).toBe("SESSION_REQUISE"))
})

describe("pause", () => {
  it("seuil de 40 : pause jusqu'à minuit, écrite une fois, et le billet le dit. Les réponses de détresse restent au moteur", async () => {
    process.env.CLAIRIERE_SEUIL_JOUR = "2"
    try {
      const c = await inscrire()
      await ouvrirDroit({ compteId: c.id, source: "attribution", offre: "mois", payeur: "eleve", cleIdempotence: `s-${c.id}` })
      await poserEtSolder(c.cookie)
      await poserEtSolder(c.cookie)
      const q = await question(c.cookie)
      expect(q.billet).toMatchObject({ classe: "premium", mode: "pause", motif_pause: "quarante" })
      const q2 = await question(c.cookie)
      expect(q2.billet!.mode).toBe("pause")
      const { rows } = await base().query("SELECT motif, leve_le, extract(hour from leve_le AT TIME ZONE 'Europe/Paris')::int AS h FROM pauses WHERE sujet = $1", [q.billet!.sujet])
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ motif: "quarante", h: 0 })
      expect((await moi(c.cookie)).pause).toEqual({ motif: "quarante", leve_le: new Date(rows[0].leve_le).toISOString() })
      // Minuit passé : la pause se lève seule. Le lendemain, le compteur de coût repart.
      await base().query("UPDATE pauses SET leve_le = now() - interval '1 minute' WHERE sujet = $1", [q.billet!.sujet])
      await base().query("UPDATE couts_jour SET jour = jour - 1 WHERE sujet = $1", [q.billet!.sujet])
      expect((await moi(c.cookie)).pause).toBeNull()
      expect((await question(c.cookie)).billet!.mode).toBe("complet")
    } finally {
      delete process.env.CLAIRIERE_SEUIL_JOUR
    }
  })

  it("blocage de Matteo : pas de levée seule", async () => {
    const c = await inscrire()
    const q = await poserEtSolder(c.cookie)
    await base().query("INSERT INTO pauses (compte_id, sujet, motif) VALUES ($1, $2, 'blocage')", [c.id, q.billet!.sujet])
    expect((await question(c.cookie)).billet).toMatchObject({ mode: "pause", motif_pause: "blocage" })
    expect((await moi(c.cookie)).pause).toEqual({ motif: "blocage", leve_le: null })
  })
})

describe("base injoignable", () => {
  it("le filtre tourne encore : mode pause, motif indisponible, sans réservation", async () => {
    const { fermerBase } = await import("../base")
    await fermerBase()
    process.env.DATABASE_URL = "postgres://clairiere:clairiere@localhost:1/rien"
    oublierAuth()
    try {
      const r = await question(null)
      expect(r.statut).toBe(200)
      expect(r.billet).toMatchObject({ classe: "sans_compte", mode: "pause", motif_pause: "indisponible" })
    } finally {
      await fermerBase()
      process.env.DATABASE_URL = url
      oublierAuth()
    }
  }, 30_000)

  it("mesure : un compte connecté, base injoignable, `/moi` ne dit pas « pas de session »", async () => {
    const c = await inscrire()
    const { fermerBase } = await import("../base")
    await fermerBase()
    process.env.DATABASE_URL = "postgres://clairiere:clairiere@localhost:1/rien"
    oublierAuth()
    try {
      // Le navigateur efface l'appareil sur un `connecte: false` rendu en 200 (décision 14331) : une panne ne doit jamais le dire.
      expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).statut).toBeGreaterThanOrEqual(500)
    } finally {
      await fermerBase()
      process.env.DATABASE_URL = url
      oublierAuth()
    }
  }, 30_000)

  it("base distante sans `CLAIRIERE_BASE_CA` : même chemin qu'une panne, jamais en clair (mise en service sur Railway, 05/11)", async () => {
    const { fermerBase } = await import("../base")
    const c = await inscrire()
    await fermerBase()
    process.env.DATABASE_URL = "postgres://clairiere:clairiere@base.exemple.test:5432/rien"
    delete process.env.CLAIRIERE_BASE_CA
    oublierAuth()
    try {
      expect((await question(null)).billet).toMatchObject({ classe: "sans_compte", mode: "pause", motif_pause: "indisponible" })
      expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).statut).toBeGreaterThanOrEqual(500)
    } finally {
      await fermerBase()
      process.env.DATABASE_URL = url
      oublierAuth()
    }
  }, 30_000)

  it("sans `DATABASE_URL` : L1 seul, pas de compteur", async () => {
    const { fermerBase } = await import("../base")
    await fermerBase()
    delete process.env.DATABASE_URL
    try {
      expect((await question(null)).billet).toMatchObject({ classe: "gratuit", mode: "complet" })
    } finally {
      process.env.DATABASE_URL = url
    }
  })
})
