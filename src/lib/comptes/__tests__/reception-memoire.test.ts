// @vitest-environment node
/**
 * La réception de l'envoi signé de la mémoire (ordre 2026-11-14-1855, lot 3 ; CONTRAT v1.8, 5.1 à 5.4, 3.1 bis, 7 ; PLAN-SITE v4, 6.2), sur un
 * vrai PostgreSQL et par les vraies routes (question, avis, envoi) ; seuls le moteur et sa route des fiches sont doublés.
 *
 * Vecteurs du site joués ici (CONTRAT 8.3, 8.4, 8.5, 8.7, 8.8 ; le fichier des vecteurs ne porte ces cas qu'en texte, pas en données) :
 * M-E1, M-E2, M-E3, M-E4, M-E5, M-S3, M-S7, M-C2, M-PR16 (réception), M-F11 (forme stricte des 27), M-O1, M-O3, M-O4, et M-L3, M-L4 à la
 * réception. Chaque garantie a son levier (règle 9), et chaque levier doit faire rougir son test : `reception_sans_avis`,
 * `reception_sans_idempotence`, `eteinte_ecrit`, `reprise_apres_oubli_rangee`, `changements_apres_oubli`, `eleve_ecrase`,
 * `sensible_garde_memoire`, `sante_sans_marque`, `avis_sur_toujours`.
 */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { hacher } from "../compteur"
import { lireListe } from "../liste"
import { lireMemoire, type Fait } from "../memoire"
import { ecrireReprise, lireRepriseVerrou } from "../reprises"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const FICHES = JSON.parse(readFileSync("src/lib/api/__fixtures__/fiches_reelles.json", "utf8")) as { fiches: { id: string }[] }
const SECRET = "secret-de-test-memoire"

let supprimer: () => Promise<void>
let url: string
let suivant = 0
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

let journal: string[] = []
let fichesDemandees: string[] = []
beforeEach(async () => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  delete process.env.ORIENTIA_API_KEY
  process.env.CLAIRIERE_MEMOIRE = "on"
  process.env.CLAIRIERE_MEMOIRE_SECRET = SECRET
  process.env.CLAIRIERE_COPIE_SECRET = "secret-de-test-copie"
  journal = []
  fichesDemandees = []
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation((x: string) => void journal.push(String(x)))
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    const adresse = String(u)
    if (!adresse.startsWith("http://moteur.test")) return vrai(u, init)
    if (adresse.startsWith("http://moteur.test/v2/fiches")) {
      const ids = decodeURIComponent(new URL(adresse).searchParams.get("ids") ?? "").split(",")
      fichesDemandees.push(...ids)
      const fiches = FICHES.fiches.filter((f) => ids.includes(f.id))
      return Response.json({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) })
    }
    const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
    recus.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")))
    return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
  }))
  await base().query("TRUNCATE conversations_sensibles, conversations_sante, plafonds_visiteurs")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  for (const v of ["CLAIRIERE_MEMOIRE", "CLAIRIERE_MEMOIRE_SECRET", "CLAIRIERE_COPIE_SECRET", "CLAIRIERE_SABOTAGE_COMPTES"]) delete process.env[v]
  oublierAuth()
})
const recus: { tour_id: string }[] = []
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)
const MAJEUR = "1990-05-14"
type Eleve = Awaited<ReturnType<typeof inscrire>>
const q = (sql: string, v: unknown[] = []) => base().query(sql, v)
const nouvelleConversation = () => `conversation-memoire-${++suivant}-0000`

async function poserQuestion(e: Eleve | null, cid: string): Promise<string> {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: cid, tour_cle: `tour-cle-m-${++suivant}-000` }, e?.cookie ?? null, { "x-vercel-forwarded-for": `198.51.100.${(suivant % 250) + 1}` })
  await r.brut.text()
  return recus.at(-1)!.tour_id
}
const signer = (corps: string, secret: string) => {
  const t = Math.floor(Date.now() / 1000)
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}`
}
const AVIS_SUR = { v: 2, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2w", latence_s: 1, theme: "chances", sante_ecartee: false, outils: [], fiches_lues: 0, rien_trouve: false, reformulation: false }
async function avis(tourId: string, champs: Record<string, unknown> = {}) {
  const corps = JSON.stringify({ ...AVIS_SUR, tour_id: tourId, ...champs })
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": signer(corps, "secret-de-test-avis") }, body: corps }))).status
}
const corpsEnvoi = (tourId: string, champs: Record<string, unknown> = {}) =>
  JSON.stringify({ v: 1, tour_id: tourId, le: new Date().toISOString(), depart: "memoire", profil: {}, changements: [], propositions: [], ecartes: [], liste: { ajouts: [], retraits: [] }, ...champs })
async function envoyer(tourId: string, champs: Record<string, unknown> = {}, o: { secret?: string; corps?: string } = {}) {
  const corps = o.corps ?? corpsEnvoi(tourId, champs)
  const { POST } = await import("@/app/api/[[...route]]/route")
  return (await POST(new Request("http://front.test/api/v1/moteur/memoire", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-copie": signer(corps, o.secret ?? SECRET) }, body: corps }))).status
}
/** Un tour posé dans `cid`, soldé par un avis sûr, puis son envoi. */
async function tour(e: Eleve, cid: string, champs: Record<string, unknown> = {}) {
  const t = await poserQuestion(e, cid)
  expect(await avis(t)).toBe(200)
  expect(await envoyer(t, champs)).toBe(204)
  return t
}

const aj = (champ: string, valeur: unknown, lies?: object) => ({ champ, type: "ajout", valeur, ...(lies ? { lies } : {}), avant: null, avant_de: null, confirme: null })
const ecrit = (champ: string, type: "modif" | "retrait", valeur: unknown, avant: unknown) => ({ champ, type, valeur, avant, avant_de: "memoire", confirme: "ecrit" })
const profil = async (e: Eleve) => (await lireMemoire(e.id)).profil
const valeurDe = async (e: Eleve, champ: string) => {
  const v = (await profil(e))[champ]
  return v === undefined ? undefined : "elements" in v ? v.elements.map((x) => x.valeur) : (v as Fait).valeur
}
const reprise = (e: Eleve, cid: string) => lireRepriseVerrou(base(), e.id, hacher(cid))
const idsListe = async (e: Eleve) => (await lireListe(e.id)).items.map((i) => i.id)
const refusJournal = () => journal.map((l) => JSON.parse(l)).filter((x) => x.route === "/api/v1/moteur/memoire" && x.refus).map((x) => x.refus)
const ecritJournal = () => journal.map((l) => JSON.parse(l)).filter((x) => x.route === "/api/v1/moteur/memoire" && x.ecrit)

describe("signature, forme, porte", () => {
  it("M-E1 : signé au secret des copies ou des avis, 401 ; au secret dédié, 204 et écrit", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const t = await poserQuestion(e, nouvelleConversation())
    await avis(t)
    const champs = { changements: [aj("projet", "développeur")] }
    expect(await envoyer(t, champs, { secret: "secret-de-test-copie" })).toBe(401)
    expect(await envoyer(t, champs, { secret: "secret-de-test-avis" })).toBe(401)
    expect(await valeurDe(e, "projet")).toBeUndefined()
    expect(await envoyer(t, champs)).toBe(204)
    expect(await valeurDe(e, "projet")).toBe("développeur")
  })

  it("forme stricte : clé inconnue, profil inconnu, 28 formations citées : 400 ; 27 : accepté (M-F11) ; trop gros : 413", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    const t = await poserQuestion(e, cid)
    await avis(t)
    const citees = (n: number) => Array.from({ length: n }, (_, i) => `psup:${1000 + i}`)
    expect(await envoyer(t, { compte_id: e.id })).toBe(400)
    expect(await envoyer(t, { profil: { lycee: "Lycée Victor Hugo" } })).toBe(400)
    expect(await envoyer(t, { profil: { formations_citees: citees(28) } })).toBe(400)
    expect(await envoyer(t, { propositions: [{ n: 1, champ: "commune", type: "modif", valeur: "A" }, { n: 1, champ: "projet", type: "modif", valeur: "B" }] })).toBe(400)
    expect(await envoyer(t, { liste: { ajouts: ["univ:abc def"], retraits: [] } })).toBe(400)
    expect(await envoyer(t, {}, { corps: "x".repeat(70_000) })).toBe(413)
    expect(await q("SELECT memoire FROM tours WHERE tour_id = $1", [t]).then((r) => r.rows[0].memoire)).toBe(false)
    expect(await envoyer(t, { profil: { formations_citees: citees(27) } })).toBe(204)
    expect((await reprise(e, cid))!.moteur!.profil.formations_citees).toHaveLength(27)
  })

  it("sans CLAIRIERE_MEMOIRE : 204, rien d'écrit ; tour inconnu, visiteur : 204, rien", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    const t = await poserQuestion(e, cid)
    await avis(t)
    delete process.env.CLAIRIERE_MEMOIRE
    expect(await envoyer(t, { changements: [aj("projet", "développeur")] })).toBe(204)
    process.env.CLAIRIERE_MEMOIRE = "on"
    expect(await reprise(e, cid)).toBeNull()
    expect(await envoyer("tour-qui-n-existe-pas")).toBe(204)
    const visiteur = await poserQuestion(null, nouvelleConversation())
    await avis(visiteur)
    expect(await envoyer(visiteur)).toBe(204)
    expect(refusJournal()).toEqual(["fermee", "tour_inconnu", "sans_compte"])
    expect(await valeurDe(e, "projet")).toBeUndefined()
  })
})

describe("ce qui s'écrit", () => {
  it("tout tient : ajout de Claire écrit et lié à la conversation, reprise rangée, propositions jamais appliquées, tour marqué", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    const t = await poserQuestion(e, cid)
    await avis(t)
    const proposition = { n: 1, champ: "interets", type: "retrait", valeur: "médecine" }
    expect(await envoyer(t, { profil: { commune: "Bordeaux", code_insee: "33063", projet: "développeur" }, changements: [aj("projet", "développeur"), aj("interets", "maths")], propositions: [proposition] })).toBe(204)
    const m = await lireMemoire(e.id)
    expect(m.profil.projet).toMatchObject({ valeur: "développeur", origine: "claire", conversation: hacher(cid) })
    expect(await valeurDe(e, "interets")).toEqual(["maths"])
    expect(m.trace.map((l) => [l.champ, l.type, l.origine, l.par])).toEqual([["projet", "ajout", "claire", "envoi"], ["interets", "ajout", "claire", "envoi"]])
    const r = (await reprise(e, cid))!
    const { rows } = await q("SELECT cree_le, memoire FROM tours WHERE tour_id = $1", [t])
    expect(r.moteur).toMatchObject({ tour_id: t, depart: "memoire", profil: { commune: "Bordeaux", code_insee: "33063", projet: "développeur" }, propositions: [proposition] })
    expect(r.livre_jusqu_a).toBe(rows[0].cree_le.toISOString())
    expect(rows[0].memoire).toBe(true)
    // La reprise est chiffrée sous la clé du compte : rien de lisible en base.
    const { rows: brut } = await q("SELECT donnees_chiffrees FROM reprises WHERE compte_id = $1", [e.id])
    expect(brut[0].donnees_chiffrees).not.toContain("Bordeaux")
  })

  it("M-E3 : un second envoi du même tour rend 204 et n'écrit rien ; levier `reception_sans_idempotence` : il écrit", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const t = await tour(e, nouvelleConversation(), { changements: [aj("projet", "développeur")] })
    expect(await envoyer(t, { changements: [aj("commune", "Lyon")] })).toBe(204)
    expect(await valeurDe(e, "commune")).toBeUndefined()
    expect(refusJournal()).toEqual(["deja_ecrit"])
    saboter("reception_sans_idempotence")
    expect(await envoyer(t, { changements: [aj("commune", "Lyon")] })).toBe(204)
    expect(await valeurDe(e, "commune")).toBe("Lyon")
  })

  it("oui écrit : `modif` confirmé, origine élève, ancienne valeur gardée ; `modif` sans confirmation : rien (c'est une proposition)", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    await tour(e, cid, { changements: [aj("commune", "Lyon")] })
    await tour(e, cid, { changements: [{ ...ecrit("commune", "modif", "Paris", "Lyon"), confirme: null }] })
    expect(await valeurDe(e, "commune")).toBe("Lyon")
    await tour(e, cid, { changements: [{ ...ecrit("commune", "modif", "Bordeaux", "Lyon"), lies: { code_insee: "33063" } }] })
    const m = await lireMemoire(e.id)
    expect(m.profil.commune).toMatchObject({ valeur: "Bordeaux", lies: { code_insee: "33063" }, origine: "eleve" })
    expect(m.trace.at(-1)).toMatchObject({ champ: "commune", type: "modif", valeur: "Bordeaux", avant: "Lyon", origine: "eleve", par: "ecrit" })
    await tour(e, cid, { changements: [aj("interets", "maths"), aj("interets", "médecine")] })
    await tour(e, cid, { changements: [ecrit("interets", "retrait", "médecine", ["maths", "médecine"])] })
    expect(await valeurDe(e, "interets")).toEqual(["maths"])
  })

  it("M-E5 : une adresse e-mail ou un téléphone dans le profil ou un changement : ce champ refusé, le reste rangé", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    await tour(e, cid, { profil: { commune: "lea.martin93@exemple.fr", projet: "infirmier" }, changements: [aj("commune", "appelez le 06 12 34 56 78"), aj("projet", "infirmier")] })
    expect((await reprise(e, cid))!.moteur!.profil).toEqual({ projet: "infirmier" })
    expect(await valeurDe(e, "commune")).toBeUndefined()
    expect(await valeurDe(e, "projet")).toBe("infirmier")
    expect(ecritJournal()[0]).toMatchObject({ profil_refuses: ["commune"], changements: { ecrits: 1, ignores: ["valeur"] } })
  })

  it("M-C2 : l'élève corrige pendant que Claire répond ; un retrait ou une modification de ce tour ne remplace pas sa correction ; levier `eleve_ecrase`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const cid = nouvelleConversation()
      await tour(e, cid, { changements: [aj("interets", "maths")] })
      const t = await poserQuestion(e, cid)
      expect((await appeler("POST", "/v1/memoire/gestes", { geste: "ajouter", champ: "interets", valeur: "médecine" }, e.cookie)).statut).toBe(200)
      expect((await appeler("POST", "/v1/memoire/gestes", { geste: "ajouter", champ: "commune", valeur: "Nantes" }, e.cookie)).statut).toBe(200)
      await avis(t)
      await envoyer(t, { changements: [ecrit("interets", "retrait", "médecine", ["maths"]), ecrit("commune", "modif", "Rennes", null), ecrit("interets", "retrait", "maths", ["maths"])] })
      return { interets: await valeurDe(e, "interets"), commune: await valeurDe(e, "commune") }
    }
    expect(await jouer()).toEqual({ interets: ["médecine"], commune: "Nantes" })
    saboter("eleve_ecrase")
    expect(await jouer()).toEqual({ interets: undefined, commune: "Rennes" })
  })

  it("une case remplie ailleurs depuis le départ du tour : un ajout ne la remplace pas", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    await tour(e, nouvelleConversation(), { changements: [aj("commune", "Lyon")] })
    await tour(e, nouvelleConversation(), { changements: [aj("commune", "Brest")] })
    expect(await valeurDe(e, "commune")).toBe("Lyon")
  })
})

describe("l'avis d'abord (M-E2, M-S7)", () => {
  it("M-E2 : avis v1, v2 avec santé vue ou illisible, tour pas encore soldé : 204, rien d'écrit, reprise comprise", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const champs = { changements: [aj("projet", "développeur")] }
    const cas: Record<string, unknown>[] = [{ v: 1, sante_ecartee: undefined }, { sante_ecartee: true }, { sante_ecartee: "peut-être" }]
    const cids: string[] = []
    for (const avisDuTour of cas) {
      const cid = nouvelleConversation()
      cids.push(cid)
      const t = await poserQuestion(e, cid)
      expect(await avis(t, avisDuTour)).toBe(200)
      expect(await envoyer(t, champs)).toBe(204)
    }
    const sansAvis = await poserQuestion(e, nouvelleConversation())
    expect(await envoyer(sansAvis, champs)).toBe(204)
    expect(await valeurDe(e, "projet")).toBeUndefined()
    for (const cid of cids) expect(await reprise(e, cid)).toBeNull()
    // Le tour refuse avant la marque (avis_sur faux) ; la marque santé est posée par l'avis, pour les deux avis qui ont vu la santé.
    expect(refusJournal()).toEqual(["avis", "avis", "avis", "avis"])
    expect((await q("SELECT count(*)::int AS n FROM conversations_sante")).rows[0].n).toBe(2)
  })

  it("levier `avis_sur_toujours` : un avis v1 vaut « sûr », l'envoi s'écrit (M-E2 rougit)", async () => {
    saboter("avis_sur_toujours")
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const t = await poserQuestion(e, nouvelleConversation())
    await avis(t, { v: 1, sante_ecartee: undefined })
    await envoyer(t, { changements: [aj("projet", "développeur")] })
    expect(await valeurDe(e, "projet")).toBe("développeur")
  })

  it("levier `reception_sans_avis` : un tour pas encore soldé s'écrit (M-E2 rougit)", async () => {
    saboter("reception_sans_avis")
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const t = await poserQuestion(e, nouvelleConversation())
    await envoyer(t, { changements: [aj("projet", "développeur")] })
    expect(await valeurDe(e, "projet")).toBe("développeur")
  })

  it("M-S7 : santé au tour 3, appris aux tours 1 et 2 gardé, rien du tour 3 ni des suivants ; levier `sante_sans_marque`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const cid = nouvelleConversation()
      await tour(e, cid, { changements: [aj("commune", "Lyon")] })
      await tour(e, cid, { changements: [aj("projet", "infirmier")] })
      const t3 = await poserQuestion(e, cid)
      await avis(t3, { sante_ecartee: true })
      await envoyer(t3, { changements: [aj("interets", "soins")] })
      const t4 = await poserQuestion(e, cid)
      await avis(t4)
      await envoyer(t4, { changements: [aj("a_eviter", "la nuit")] })
      return [await valeurDe(e, "commune"), await valeurDe(e, "projet"), await valeurDe(e, "interets"), await valeurDe(e, "a_eviter")]
    }
    expect(await jouer()).toEqual(["Lyon", "infirmier", undefined, undefined])
    saboter("sante_sans_marque")
    expect(await jouer()).toEqual(["Lyon", "infirmier", undefined, ["la nuit"]])
  })
})

describe("la détresse (M-S3)", () => {
  it("conversation devenue sensible au 3e tour : ce qu'elle a appris part (mémoire, trace, reprise, ajouts de Claire à Ma liste), le reste reste ; levier `sensible_garde_memoire`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const a = nouvelleConversation()
      const b = nouvelleConversation()
      await tour(e, a, { changements: [aj("commune", "Lyon"), aj("interets", "dessin")], liste: { ajouts: ["psup:5482"], retraits: [] } })
      await tour(e, b, { changements: [aj("projet", "architecte"), aj("interets", "maths")], liste: { ajouts: ["psup:32042"], retraits: [] } })
      await tour(e, a, { changements: [aj("voeux", "BUT MMI")] })
      expect((await appeler("POST", "/v1/liste/gestes", { geste: "ajouter", id: "psup:5469", instantane: { nom: "Licence", espace: "parcoursup" } }, e.cookie)).statut).toBe(200)
      const t3 = await poserQuestion(e, a)
      expect(await avis(t3, { sensible: true, theme: "hors_sujet" })).toBe(200)
      const m = await lireMemoire(e.id)
      return {
        champs: Object.keys(m.profil).sort(),
        interets: await valeurDe(e, "interets"),
        trace: [...new Set(m.trace.map((l) => l.conversation))],
        repriseA: await reprise(e, a),
        repriseB: Boolean(await reprise(e, b)),
        liste: await idsListe(e),
        b: hacher(b),
      }
    }
    const r = await jouer()
    expect(r).toMatchObject({ champs: ["interets", "projet"], interets: ["maths"], trace: [r.b], repriseA: null, repriseB: true, liste: ["psup:32042", "psup:5469"] })
    saboter("sensible_garde_memoire")
    const s = await jouer()
    expect(s.champs).toContain("commune")
    expect(s.liste).toContain("psup:5482")
  })
})

describe("l'interrupteur à la réception (M-E4)", () => {
  it("éteinte dès la question : reprise rangée, changements et Ma liste ignorés ; levier `eteinte_ecrit`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      expect((await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)).statut).toBe(200)
      const cid = nouvelleConversation()
      await tour(e, cid, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")], liste: { ajouts: ["psup:5482"], retraits: [] } })
      return { reprise: (await reprise(e, cid))?.moteur?.profil, commune: await valeurDe(e, "commune"), liste: await idsListe(e) }
    }
    expect(await jouer()).toEqual({ reprise: { commune: "Lyon" }, commune: undefined, liste: [] })
    saboter("eteinte_ecrit")
    expect(await jouer()).toEqual({ reprise: { commune: "Lyon" }, commune: "Lyon", liste: ["psup:5482"] })
  })

  it("éteinte entre la question et l'envoi : l'oubli passe avant (3.1 bis, point 3), la reprise n'est pas rangée, rien d'écrit", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    const t = await poserQuestion(e, cid)
    expect((await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)).statut).toBe(200)
    await avis(t)
    expect(await envoyer(t, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")] })).toBe(204)
    expect(await reprise(e, cid)).toBeNull()
    expect(await valeurDe(e, "commune")).toBeUndefined()
  })
})

describe("l'oubli (M-O1, M-O3, M-O4)", () => {
  const toutOublier = async (e: Eleve) => expect((await appeler("POST", "/v1/memoire/oublier", {}, e.cookie)).statut).toBe(200)

  it("M-O1 : A ouverte avec Lyon, « Tout oublier », tour suivant dans A qui porte encore Lyon : reprise jamais rangée ; levier `reprise_apres_oubli_rangee`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const a = nouvelleConversation()
      await tour(e, a, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")] })
      await toutOublier(e)
      expect(await reprise(e, a)).toBeNull()
      await tour(e, a, { depart: "etat", profil: { commune: "Lyon" } })
      return (await reprise(e, a))?.moteur?.profil ?? null
    }
    expect(await jouer()).toBeNull()
    saboter("reprise_apres_oubli_rangee")
    expect(await jouer()).toEqual({ commune: "Lyon" })
  })

  it("M-O3 : envoi d'un tour réservé avant l'oubli, arrivé après : changements ignorés, reprise non rangée ; `modif` d'après sur une case vide : un ajout, sans ancienne valeur", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = nouvelleConversation()
    const t = await poserQuestion(e, a)
    await toutOublier(e)
    await avis(t)
    await envoyer(t, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")] })
    expect([await reprise(e, a), await valeurDe(e, "commune")]).toEqual([null, undefined])
    const b = nouvelleConversation()
    await tour(e, b, { changements: [ecrit("commune", "modif", "Bordeaux", "Lyon")] })
    const m = await lireMemoire(e.id)
    expect(m.profil.commune).toMatchObject({ valeur: "Bordeaux", origine: "eleve" })
    expect(m.trace.at(-1)).toMatchObject({ champ: "commune", type: "ajout", avant: null, par: "ecrit" })
  })

  it("M-O4 : conversation d'avant l'oubli, tour d'après : le changement tiré de l'historique est ignoré, l'ajout à Ma liste appliqué ; levier `changements_apres_oubli`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const a = nouvelleConversation()
      await tour(e, a, { changements: [aj("projet", "pilote")] })
      await toutOublier(e)
      await tour(e, a, { depart: "memoire", changements: [aj("commune", "Lyon")], liste: { ajouts: ["psup:5482"], retraits: [] } })
      return { commune: await valeurDe(e, "commune"), liste: await idsListe(e) }
    }
    expect(await jouer()).toEqual({ commune: undefined, liste: ["psup:5482"] })
    saboter("changements_apres_oubli")
    expect((await jouer()).commune).toBe("Lyon")
  })
})

describe("la reprise et `livre_jusqu_a`", () => {
  it("`depart: etat` ne fait pas avancer `livre_jusqu_a` ; un envoi en retard d'un tour plus ancien ne remplace pas la reprise d'un plus récent", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    const t1 = await tour(e, cid, { depart: "memoire", profil: { commune: "Lyon" } })
    const livre1 = (await reprise(e, cid))!.livre_jusqu_a
    const t2 = await poserQuestion(e, cid)
    const t3 = await poserQuestion(e, cid)
    await avis(t2)
    await avis(t3)
    expect(await envoyer(t3, { depart: "etat", profil: { commune: "Paris" } })).toBe(204)
    expect((await reprise(e, cid))!).toMatchObject({ livre_jusqu_a: livre1, moteur: { tour_id: t3, profil: { commune: "Paris" } } })
    expect(await envoyer(t2, { depart: "reprise", profil: { commune: "Lyon" } })).toBe(204)
    const r = (await reprise(e, cid))!
    const { rows } = await q("SELECT cree_le FROM tours WHERE tour_id = $1", [t2])
    expect(r.moteur).toMatchObject({ tour_id: t3, profil: { commune: "Paris" } })
    expect(r.livre_jusqu_a).toBe(rows[0].cree_le.toISOString())
    expect(t1).not.toBe(t2)
  })

  it("M-PR16 (réception) : les réponses aux boutons, rangées à part, survivent à l'envoi du tour suivant", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    await tour(e, cid, { propositions: [{ n: 1, champ: "commune", type: "modif", valeur: "Bordeaux" }] })
    const avant = (await reprise(e, cid))!
    const reponse = { tour_id: avant.moteur!.tour_id, n: 1, reponse: "oui", le: new Date().toISOString() }
    await ecrireReprise(base(), e.id, hacher(cid), { ...avant, reponses: [reponse] })
    await tour(e, cid, { profil: { commune: "Lyon" } })
    const r = (await reprise(e, cid))!
    expect(r.reponses).toEqual([reponse])
    expect(r.moteur!.profil).toEqual({ commune: "Lyon" })
  })
})

describe("Ma liste par l'envoi (M-L3, M-L4)", () => {
  it("instantané construit par le site depuis la route des fiches ; fiche introuvable : ajout refusé et compté, le reste appliqué ; retrait appliqué", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = nouvelleConversation()
    await tour(e, cid, { liste: { ajouts: ["psup:5482", "psup:999999", "psup:32042"], retraits: [] } })
    expect(fichesDemandees).toEqual(["psup:5482", "psup:999999", "psup:32042"])
    const l = await lireListe(e.id)
    expect(l.items.map((i) => [i.id, i.origine, i.conversation])).toEqual([["psup:5482", "claire", hacher(cid)], ["psup:32042", "claire", hacher(cid)]])
    expect(l.items[0].instantane.nom).toBe((FICHES.fiches[0] as unknown as { nom: string }).nom)
    expect(ecritJournal()[0].liste).toEqual({ ajoutees: 2, pleine: 0, introuvables: 1, retirees: 0 })
    await tour(e, cid, { liste: { ajouts: [], retraits: ["psup:5482"] } })
    expect(await idsListe(e)).toEqual(["psup:32042"])
  })

  it("M-L3 : liste à 200, l'ajout de Claire est refusé et compté", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const items = Array.from({ length: 200 }, (_, i) => ({ id: `psup:${50000 + i}`, ajoute_le: "2026-11-01T10:00:00.000Z", maj_le: "2026-11-01T10:00:00.000Z", instantane: { nom: `F${i}`, espace: "parcoursup" } }))
    expect((await appeler("POST", "/v1/liste/import", { items }, e.cookie)).statut).toBe(200)
    await tour(e, nouvelleConversation(), { liste: { ajouts: ["psup:5482"], retraits: [] } })
    expect((await lireListe(e.id)).items).toHaveLength(200)
    expect(ecritJournal()[0].liste).toMatchObject({ ajoutees: 0, pleine: 1 })
  })

  it("route des fiches injoignable : les ajouts sont refusés, le reste de l'envoi s'écrit", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const t = await poserQuestion(e, nouvelleConversation())
    await avis(t)
    process.env.ORIENTIA_API_URL = "http://injoignable.test"
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () => {
      throw new Error("réseau")
    })
    expect(await envoyer(t, { changements: [aj("projet", "pilote")], liste: { ajouts: ["psup:5482"], retraits: [] } })).toBe(204)
    expect([await valeurDe(e, "projet"), await idsListe(e)]).toEqual(["pilote", []])
    expect(ecritJournal()[0]).toMatchObject({ fiches_indisponibles: true })
  })
})
