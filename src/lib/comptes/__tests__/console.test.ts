// @vitest-environment node
/**
 * Console d'administration (ordre 2026-11-08-1238, décisions 14668), sur un vrai PostgreSQL et par les vraies routes. Garanties :
 * - G1 : aucune route de la console ne rend une conversation ni un prénom, en clair ou chiffrés (leviers `console_fuite_prenom`, `console_fuite_conversation`) ;
 * - G2 : le secret seul n'ouvre rien, il faut une session de Matteo (levier `console_sans_session`) ;
 * - G3 : un geste et sa ligne de journal vont ensemble, un geste raté n'en laisse pas (levier `console_journal_hors_transaction`) ;
 * - les codes créés se revoient, ceux d'avant non, la désactivation bloque, la clé des codes n'est pas la clé maîtresse ; les actifs se comptent une fois par jour.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import type { StoredConversation } from "@/lib/storage/conversations"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { dechiffrer } from "../chiffre"
import { hacherCode } from "../codes"
import { consoleAdmin } from "../console/routes"
import { CLE_MAITRESSE_TEST, creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const SECRET = "secret-console-de-test"
const ADRESSE_MATTEO = "matteo-console@exemple.test"
const PRENOM = "Zephyrine"
const TEXTE_CONVERSATION = "PHRASE-DE-CONVERSATION-QUE-LA-CONSOLE-NE-VOIT-JAMAIS"
const NAISSANCE = "2008-03-14"

let supprimer: () => Promise<void>
let url: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())
beforeEach(() => {
  monterEnv(url)
  process.env.CLAIRIERE_CONSOLE_SECRET = SECRET
  process.env.CLAIRIERE_CONSOLE_EMAIL = ADRESSE_MATTEO
  process.env.CLAIRIERE_SUJET_SECRET = "secret-de-test-sujet"
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, i: RequestInit) =>
    String(u).startsWith("http://moteur.test") ? new Response(JSON.stringify({ outil: "trouver_formation", resultats: [] }), { status: 200 }) : vrai(u, i)))
})
afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  oublierAuth()
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  // La fenêtre de 3 codes par 10 minutes ne doit pas lier les tests entre eux.
  await base().query("DELETE FROM console_codes")
  await base().query("DELETE FROM envois_codes WHERE cle LIKE 'console-%'")
})

const C = (chemin: string) => `/v1/console${chemin}`
const avecSecret = (session?: string, ip?: string) => ({ authorization: `Bearer ${SECRET}`, ...(session ? { "x-console-session": session } : {}), ...(ip ? { "x-console-ip": ip } : {}) })

async function dernierCodeConsole(): Promise<string> {
  const r = await appeler("GET", `/dev/courriels?a=${encodeURIComponent(ADRESSE_MATTEO)}`)
  const m = /(\d{6})/.exec(r.corps.courriels[0]?.sujet ?? "")
  if (!m) throw new Error("aucun code de console")
  return m[1]
}

async function ouvrirSession(): Promise<string> {
  await appeler("POST", C("/connexion/demander"), {}, null, avecSecret())
  const r = await appeler("POST", C("/connexion/verifier"), { code: await dernierCodeConsole() }, null, avecSecret())
  if (r.statut !== 200) throw new Error(`session refusée : ${r.statut} ${JSON.stringify(r.corps)}`)
  return r.corps.session
}

let n = 0
function conversation(): StoredConversation {
  const le = "2026-11-08T10:00:00.000Z"
  return {
    id: `conversation-console-${++n}`, title: "Licences à Lille", createdAt: le, updatedAt: le,
    messages: [
      { id: "m1", role: "user", content: `Quelles licences ? ${TEXTE_CONVERSATION}`, createdAt: le },
      { id: "m2", role: "assistant", content: "Voici des licences.", createdAt: le, clairiere: { court_circuit: false } },
    ],
  } as StoredConversation
}

/** Un élève fictif avec tout ce que la console ne doit jamais rendre : un prénom, une date de naissance, une conversation, une adresse IP de session. */
async function eleveTemoin() {
  const c = await inscrire(NAISSANCE)
  const p = await appeler("PATCH", "/v1/profil", { prenom: PRENOM }, c.cookie)
  expect(p.statut).toBe(200)
  const conv = conversation()
  const e = await appeler("PUT", `/v1/conversations/${conv.id}`, { donnees: conv, modifie_le: conv.updatedAt }, c.cookie)
  expect(e.statut).toBe(200)
  // Prémisse : ce qu'on cherche existe vraiment en base. Une preuve sur zéro élément ne prouverait rien (règle 9).
  const { rows: pr } = await base().query("SELECT prenom_chiffre FROM profils WHERE compte_id = $1", [c.id])
  const { rows: cv } = await base().query("SELECT donnees_chiffrees FROM conversations WHERE compte_id = $1", [c.id])
  const { rows: ss } = await base().query("SELECT adresse FROM sessions WHERE compte_id = $1 AND adresse IS NOT NULL", [c.id])
  expect(pr[0]?.prenom_chiffre).toBeTruthy()
  expect(cv.length).toBeGreaterThan(0)
  expect(ss.length).toBeGreaterThan(0)
  return {
    ...c,
    interdits: [PRENOM, TEXTE_CONVERSATION, NAISSANCE, pr[0].prenom_chiffre as string, ...cv.map((r) => r.donnees_chiffrees as string), ...ss.map((r) => r.adresse as string)],
  }
}

/** Le corps de requête d'une route d'écriture, pour qu'elle réponde vraiment et pas en 400. */
const CORPS: Record<string, unknown> = {
  "/v1/console/connexion/verifier": { code: "000000" },
  "/v1/console/comptes/:id/attribuer": { offre: "mois" },
  "/v1/console/codes": { offre: "mois", note: "témoin" },
}

/**
 * Toutes les routes déclarées par la console, lues sur l'application elle-même : une route ajoutée demain est couverte sans toucher ce test.
 * Rend, pour chaque route appelée, ce qu'elle a rendu d'interdit.
 */
async function fuites(session: string, compteId: string, codeHache: string, interdits: string[]) {
  const routes = consoleAdmin.routes.filter((r) => r.method !== "ALL").map((r) => ({ methode: r.method as "GET" | "POST", chemin: `/v1/console${r.path}` }))
  const vues: { route: string; statut: number; trouve: string[] }[] = []
  for (const r of routes) {
    if (r.chemin.endsWith("/deconnexion")) continue // fermerait la session au milieu du balayage ; elle ne rend que { ok }
    const chemin = r.chemin.replace(":id", compteId).replace(":hache", codeHache)
    const reponse = await appeler(r.methode, chemin.replace("/v1/console/formations/fiches", "/v1/console/formations/fiches?ids=psup:1").replace("/v1/console/formations/recherche", "/v1/console/formations/recherche?texte=but"), r.methode === "POST" ? (CORPS[r.chemin] ?? {}) : undefined, null, avecSecret(session))
    const texte = typeof reponse.corps === "string" ? reponse.corps : JSON.stringify(reponse.corps)
    vues.push({ route: `${r.methode} ${r.chemin}`, statut: reponse.statut, trouve: interdits.filter((x) => texte.includes(x)) })
  }
  return vues
}

describe("G1 : aucune route de la console ne rend une conversation ni un prénom", () => {
  async function preparer() {
    const eleve = await eleveTemoin()
    const session = await ouvrirSession()
    const code = await appeler("POST", C("/codes"), { offre: "mois" }, null, avecSecret(session))
    expect(code.statut).toBe(200)
    // Le code est utilisé par l'élève : la fiche et la liste des codes le relient au compte, donc passent par ses lignes.
    await appeler("POST", "/v1/codes/utiliser", { code: code.corps.code }, eleve.cookie)
    return { eleve, session, codeHache: hacherCode(code.corps.code) }
  }

  it("toutes les routes, balayées une par une : rien d'interdit, et chacune a vraiment répondu", async () => {
    const { eleve, session, codeHache } = await preparer()
    const vues = await fuites(session, eleve.id, codeHache, eleve.interdits)
    // Le compte des routes : sans lui, un balayage vide passerait (règle 9). 20 routes déclarées au 08/11, moins la déconnexion.
    expect(vues.length).toBeGreaterThanOrEqual(19)
    expect(vues.filter((v) => v.statut >= 500)).toEqual([])
    // La fiche du compte a bien rendu le compte : sinon l'absence de prénom ne dirait rien.
    const fiche = await appeler("GET", C(`/comptes/${eleve.id}`), undefined, null, avecSecret(session))
    expect(fiche.corps.compte.email).toBe(eleve.email)
    expect(vues.filter((v) => v.trouve.length)).toEqual([])
  })

  it.each(["console_fuite_prenom", "console_fuite_conversation"])("levier %s : le balayage trouve la fuite (la garantie sait échouer)", async (levier) => {
    const { eleve, session, codeHache } = await preparer()
    process.env.CLAIRIERE_SABOTAGE_COMPTES = levier
    const vues = await fuites(session, eleve.id, codeHache, eleve.interdits)
    expect(vues.filter((v) => v.trouve.length).map((v) => v.route)).toContain("GET /v1/console/comptes/:id")
  })

  it("rien dans le code de la console n'ouvre la clé d'un compte", async () => {
    const { readFileSync, readdirSync } = await import("node:fs")
    const { join } = await import("node:path")
    const dossier = join(process.cwd(), "src/lib/comptes/console")
    const interdits = /cleDuCompte|prenomDe|lireProfil|lireConversations|exporterDonnees|CLAIRIERE_CLE_MAITRESSE|cleMaitresse/
    const sources = readdirSync(dossier).filter((f) => f.endsWith(".ts"))
    expect(sources.length).toBeGreaterThanOrEqual(3)
    expect(sources.filter((f) => interdits.test(readFileSync(join(dossier, f), "utf8")))).toEqual([])
    // Le motif sait trouver : posé sur une ligne qui ouvre la clé, il la voit.
    expect(interdits.test('const cle = await cleDuCompte(base(), id)')).toBe(true)
  })
})

describe("G2 : la porte", () => {
  const LECTURES = ["/tableau", "/comptes", "/codes", "/journal", "/courbes", "/sante", "/demandes", "/relecture"]

  it.each(LECTURES)("%s : refusée sans le secret, et avec le secret seul", async (r) => {
    expect((await appeler("GET", C(r))).statut).toBe(401)
    expect((await appeler("GET", C(r), undefined, null, { authorization: "Bearer faux" })).statut).toBe(401)
    expect((await appeler("GET", C(r), undefined, null, avecSecret())).statut).toBe(401)
    expect((await appeler("GET", C(r), undefined, null, avecSecret("session-inventee"))).statut).toBe(401)
  })

  it("le secret de l'outil n'ouvre pas la console, et le secret de la console n'ouvre pas l'outil", async () => {
    process.env.CLAIRIERE_OUTIL_SECRET = "secret-outil-de-test"
    expect((await appeler("POST", C("/connexion/demander"), {}, null, { authorization: "Bearer secret-outil-de-test" })).statut).toBe(401)
    expect((await appeler("GET", "/v1/outil/pauses", undefined, null, avecSecret())).statut).toBe(401)
    delete process.env.CLAIRIERE_OUTIL_SECRET
  })

  it("secret non posé : tout est refusé", async () => {
    delete process.env.CLAIRIERE_CONSOLE_SECRET
    expect((await appeler("POST", C("/connexion/demander"), {}, null, { authorization: "Bearer " })).statut).toBe(401)
    expect((await appeler("POST", C("/connexion/demander"), {}, null, { authorization: "Bearer undefined" })).statut).toBe(401)
  })

  it("une session d'élève n'ouvre pas la console", async () => {
    const c = await inscrire()
    expect((await appeler("GET", C("/tableau"), undefined, c.cookie, avecSecret())).statut).toBe(401)
  })

  it("le code part à la seule adresse posée chez le site, jamais à une adresse demandée", async () => {
    await appeler("POST", C("/connexion/demander"), { email: "intrus@exemple.test" }, null, avecSecret())
    expect((await appeler("GET", `/dev/courriels?a=${encodeURIComponent("intrus@exemple.test")}`)).corps.courriels).toEqual([])
    expect(await dernierCodeConsole()).toMatch(/^\d{6}$/)
  })

  it("adresse non posée : même réponse, aucun code", async () => {
    delete process.env.CLAIRIERE_CONSOLE_EMAIL
    const r = await appeler("POST", C("/connexion/demander"), {}, null, avecSecret())
    expect(r.statut).toBe(200)
    expect((await base().query("SELECT count(*)::int AS n FROM console_codes")).rows[0].n).toBe(0)
  })

  it("connexion : la session ouvre les lectures, se ferme à la déconnexion, et le code ne sert qu'une fois", async () => {
    await appeler("POST", C("/connexion/demander"), {}, null, avecSecret())
    const code = await dernierCodeConsole()
    const r = await appeler("POST", C("/connexion/verifier"), { code }, null, avecSecret())
    expect(r.statut).toBe(200)
    expect((await appeler("POST", C("/connexion/verifier"), { code }, null, avecSecret())).statut).toBe(401)
    expect((await appeler("GET", C("/tableau"), undefined, null, avecSecret(r.corps.session))).statut).toBe(200)
    await appeler("POST", C("/deconnexion"), {}, null, avecSecret(r.corps.session))
    expect((await appeler("GET", C("/tableau"), undefined, null, avecSecret(r.corps.session))).statut).toBe(401)
  })

  it("cinq essais faux depuis une adresse : même le bon code n'y passe plus", async () => {
    await appeler("POST", C("/connexion/demander"), {}, null, avecSecret())
    const code = await dernierCodeConsole()
    const faux = code === "000000" ? "111111" : "000000"
    for (let i = 0; i < 5; i++) expect((await appeler("POST", C("/connexion/verifier"), { code: faux }, null, avecSecret())).statut).toBe(401)
    expect((await appeler("POST", C("/connexion/verifier"), { code }, null, avecSecret())).statut).toBe(401)
  })

  it("trois codes par fenêtre de dix minutes, pas un de plus", async () => {
    for (let i = 0; i < 5; i++) await appeler("POST", C("/connexion/demander"), {}, null, avecSecret())
    expect((await base().query("SELECT count(*)::int AS n FROM console_codes")).rows[0].n).toBe(3)
  })

  const nbCourriels = async () => (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(ADRESSE_MATTEO)}`)).corps.courriels.length as number

  it("un code ne sert que depuis l'adresse qui l'a demandé", async () => {
    await appeler("POST", C("/connexion/demander"), {}, null, avecSecret(undefined, "198.51.100.10"))
    const code = await dernierCodeConsole()
    expect((await appeler("POST", C("/connexion/verifier"), { code }, null, avecSecret(undefined, "198.51.100.66"))).statut).toBe(401)
    expect((await appeler("POST", C("/connexion/verifier"), { code }, null, avecSecret(undefined, "198.51.100.10"))).statut).toBe(200)
  })

  it("un autre visiteur, même acharné, n'empêche pas Matteo d'entrer", async () => {
    // L'inconnu remplit ce qu'il peut : ses codes, puis des essais faux.
    for (let i = 0; i < 5; i++) await appeler("POST", C("/connexion/demander"), {}, null, avecSecret(undefined, "203.0.113.9"))
    for (let i = 0; i < 6; i++) await appeler("POST", C("/connexion/verifier"), { code: String(100000 + i) }, null, avecSecret(undefined, "203.0.113.9"))
    const avant = await nbCourriels()
    await appeler("POST", C("/connexion/demander"), {}, null, avecSecret(undefined, "198.51.100.10"))
    expect(await nbCourriels()).toBe(avant + 1)
    const r = await appeler("POST", C("/connexion/verifier"), { code: await dernierCodeConsole() }, null, avecSecret(undefined, "198.51.100.10"))
    expect(r.statut).toBe(200)
  })

  it("plafond commun : 10 codes par fenêtre, toutes adresses confondues", async () => {
    for (let i = 1; i <= 12; i++) await appeler("POST", C("/connexion/demander"), {}, null, avecSecret(undefined, `192.0.2.${i}`))
    expect((await base().query("SELECT count(*)::int AS n FROM console_codes")).rows[0].n).toBe(10)
  })

  it("l'adresse du visiteur n'est gardée nulle part en clair", async () => {
    await appeler("POST", C("/connexion/demander"), {}, null, avecSecret(undefined, "198.51.100.77"))
    const { rows } = await base().query("SELECT cle FROM envois_codes WHERE cle LIKE 'console-%'")
    expect(rows.length).toBeGreaterThan(0)
    expect(JSON.stringify(rows)).not.toContain("198.51.100.77")
  })

  it("session expirée : refusée", async () => {
    const s = await ouvrirSession()
    await base().query("UPDATE console_sessions SET expire_le = now() - interval '1 second'")
    expect((await appeler("GET", C("/tableau"), undefined, null, avecSecret(s))).statut).toBe(401)
  })

  it("levier console_sans_session : le secret seul ouvre (la garantie sait échouer)", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "console_sans_session"
    expect((await appeler("GET", C("/tableau"), undefined, null, avecSecret())).statut).toBe(200)
  })
})

describe("G3 : le journal", () => {
  const lignes = async () => (await base().query("SELECT action, compte_id, code_hache, details FROM journal_console ORDER BY id")).rows

  it("chaque geste écrit une ligne, sans adresse ni code en clair", async () => {
    const eleve = await inscrire()
    const s = await ouvrirSession()
    await base().query("DELETE FROM journal_console")
    const cree = await appeler("POST", C("/codes"), { offre: "pack", utilisations: 3, note: "lycée témoin" }, null, avecSecret(s))
    const h = hacherCode(cree.corps.code)
    for (const g of ["attribuer", "retirer", "bloquer", "lever"]) expect((await appeler("POST", C(`/comptes/${eleve.id}/${g}`), g === "attribuer" ? { offre: "mois" } : {}, null, avecSecret(s))).statut).toBe(200)
    expect((await appeler("POST", C(`/codes/${h}/revoir`), {}, null, avecSecret(s))).statut).toBe(200)
    expect((await appeler("POST", C(`/codes/${h}/desactiver`), {}, null, avecSecret(s))).statut).toBe(200)
    expect((await appeler("GET", C(`/comptes/${eleve.id}`), undefined, null, avecSecret(s))).statut).toBe(200)
    const j = await lignes()
    expect(j.map((l) => l.action)).toEqual(["creer_code", "attribuer", "retirer", "bloquer", "lever", "revoir_code", "desactiver_code", "lecture_compte"])
    expect(j.filter((l) => l.compte_id).every((l) => l.compte_id === eleve.id)).toBe(true)
    expect(j.filter((l) => l.code_hache).every((l) => l.code_hache === h)).toBe(true)
    const texte = JSON.stringify(j)
    expect(texte).not.toContain(eleve.email)
    expect(texte).not.toContain(cree.corps.code)
    expect(texte).not.toContain(normaliser(cree.corps.code))
  })

  it("ouvrir un accès sur un compte qui en a déjà un : refusé, sans ligne, l'accès existant intact", async () => {
    const eleve = await inscrire()
    const s = await ouvrirSession()
    expect((await appeler("POST", C(`/comptes/${eleve.id}/attribuer`), { offre: "mois" }, null, avecSecret(s))).statut).toBe(200)
    await base().query("DELETE FROM journal_console")
    const r = await appeler("POST", C(`/comptes/${eleve.id}/attribuer`), { offre: "pack" }, null, avecSecret(s))
    expect(r.statut).toBe(409)
    expect(r.corps.code).toBe("DEJA_OUVERT")
    expect(await lignes()).toEqual([])
    expect((await appeler("GET", "/v1/moi", undefined, eleve.cookie)).corps.offre).toBe("mois")
  })

  it("un geste raté ne laisse pas de ligne", async () => {
    const s = await ouvrirSession()
    await base().query("DELETE FROM journal_console")
    expect((await appeler("POST", C("/codes/inconnu/desactiver"), {}, null, avecSecret(s))).statut).toBe(404)
    expect((await appeler("POST", C("/comptes/inconnu/attribuer"), { offre: "mois" }, null, avecSecret(s))).statut).toBe(404)
    expect((await appeler("POST", C("/comptes/inconnu/bloquer"), {}, null, avecSecret(s))).statut).toBe(404)
    expect(await lignes()).toEqual([])
  })

  it("levier console_journal_hors_transaction : le geste raté laisse sa ligne (la garantie sait échouer)", async () => {
    const s = await ouvrirSession()
    await base().query("DELETE FROM journal_console")
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "console_journal_hors_transaction"
    expect((await appeler("POST", C("/codes/inconnu/desactiver"), {}, null, avecSecret(s))).statut).toBe(404)
    expect((await lignes()).map((l) => l.action)).toContain("desactiver_code")
  })
})

const normaliser = (code: string) => code.replace(/-/g, "")

describe("codes", () => {
  it("un code créé par la console se revoit, sert à un élève, et ne se déchiffre pas avec la clé maîtresse", async () => {
    const s = await ouvrirSession()
    const cree = await appeler("POST", C("/codes"), { offre: "mois", note: "témoin" }, null, avecSecret(s))
    const h = hacherCode(cree.corps.code)
    const { rows } = await base().query("SELECT code_chiffre FROM codes_premium WHERE code_hache = $1", [h])
    expect(rows[0].code_chiffre).toBeTruthy()
    expect(rows[0].code_chiffre).not.toContain(normaliser(cree.corps.code))
    expect(() => dechiffrer(rows[0].code_chiffre, Buffer.from(CLE_MAITRESSE_TEST, "base64"), `code:${h}`)).toThrow()
    expect((await appeler("POST", C(`/codes/${h}/revoir`), {}, null, avecSecret(s))).corps.code).toBe(cree.corps.code)
    const eleve = await inscrire()
    expect((await appeler("POST", "/v1/codes/utiliser", { code: cree.corps.code }, eleve.cookie)).statut).toBe(200)
    const liste = await appeler("GET", C("/codes"), undefined, null, avecSecret(s))
    const ligne = liste.corps.codes.find((c: { code_hache: string }) => c.code_hache === h)
    expect(ligne.comptes.map((c: { email: string }) => c.email)).toEqual([eleve.email])
    expect(ligne.etat).toBe("epuise")
  })

  it("désactivé : plus aucune utilisation, le droit déjà ouvert reste", async () => {
    const s = await ouvrirSession()
    const cree = await appeler("POST", C("/codes"), { offre: "mois", utilisations: 5 }, null, avecSecret(s))
    const premier = await inscrire()
    expect((await appeler("POST", "/v1/codes/utiliser", { code: cree.corps.code }, premier.cookie)).statut).toBe(200)
    await appeler("POST", C(`/codes/${hacherCode(cree.corps.code)}/desactiver`), {}, null, avecSecret(s))
    const second = await inscrire()
    expect((await appeler("POST", "/v1/codes/utiliser", { code: cree.corps.code }, second.cookie)).statut).toBe(400)
    expect((await appeler("GET", "/v1/moi", undefined, premier.cookie)).corps.offre).toBe("mois")
  })

  it("un code d'avant la console (haché seulement) ne se revoit pas, et la liste le dit", async () => {
    const s = await ouvrirSession()
    const h = hacherCode("ANCI-ENCO-DE00")
    await base().query("INSERT INTO codes_premium (code_hache, offre) VALUES ($1, 'mois')", [h])
    expect((await appeler("POST", C(`/codes/${h}/revoir`), {}, null, avecSecret(s))).corps.code).toBeNull()
    const ligne = (await appeler("GET", C("/codes"), undefined, null, avecSecret(s))).corps.codes.find((c: { code_hache: string }) => c.code_hache === h)
    expect(ligne.revisible).toBe(false)
  })

  it("sans clé des codes : aucun code ne se crée, jamais de repli sur le hachage seul", async () => {
    const s = await ouvrirSession()
    delete process.env.CLAIRIERE_CLE_CODES
    const avant = (await base().query("SELECT count(*)::int AS n FROM codes_premium")).rows[0].n
    expect((await appeler("POST", C("/codes"), { offre: "mois" }, null, avecSecret(s))).statut).toBe(500)
    expect((await base().query("SELECT count(*)::int AS n FROM codes_premium")).rows[0].n).toBe(avant)
  })
})

describe("actifs par jour", () => {
  const actifs = async () => (await base().query("SELECT coalesce((SELECT comptes FROM activite_jours WHERE jour = (now() AT TIME ZONE 'Europe/Paris')::date), 0) AS n")).rows[0].n as number

  it("un compte compte une fois par jour, le jour même de sa création compris", async () => {
    const avant = await actifs()
    const a = await inscrire()
    await appeler("GET", "/v1/moi", undefined, a.cookie)
    await appeler("GET", "/v1/moi", undefined, a.cookie)
    const b = await inscrire()
    await appeler("GET", "/v1/moi", undefined, b.cookie)
    expect(await actifs()).toBe(avant + 2)
  })

  it("vu hier, revu aujourd'hui : compté aujourd'hui, même à moins de 24 h d'écart", async () => {
    const a = await inscrire()
    await appeler("GET", "/v1/moi", undefined, a.cookie)
    await base().query("UPDATE profils SET compte_le = compte_le - 1, derniere_activite = now() - interval '1 hour' WHERE compte_id = $1", [a.id])
    const avant = await actifs()
    await appeler("GET", "/v1/moi", undefined, a.cookie)
    expect(await actifs()).toBe(avant + 1)
  })

  it("aucune ligne par élève : la table ne porte qu'un jour et un nombre", async () => {
    const { rows } = await base().query("SELECT column_name FROM information_schema.columns WHERE table_name = 'activite_jours' ORDER BY ordinal_position")
    expect(rows.map((r) => r.column_name)).toEqual(["jour", "comptes"])
  })
})

describe("lectures", () => {
  it("tableau, liste filtrée et fiche : les chiffres suivent la base", async () => {
    const s = await ouvrirSession()
    const mineur = await inscrire("2010-06-01")
    const majeur = await inscrire("1999-05-05")
    await appeler("POST", C(`/comptes/${majeur.id}/attribuer`), { offre: "pack" }, null, avecSecret(s))
    const t = (await appeler("GET", C("/tableau"), undefined, null, avecSecret(s))).corps
    const { rows } = await base().query("SELECT count(*)::int AS n FROM comptes")
    expect(t.comptes).toBe(rows[0].n)
    expect(t.mineurs).toBeGreaterThanOrEqual(1)
    const liste = (await appeler("GET", C(`/comptes?q=${encodeURIComponent(majeur.email)}`), undefined, null, avecSecret(s))).corps
    expect(liste.comptes.map((c: { email: string }) => c.email)).toEqual([majeur.email])
    expect(liste.comptes[0]).toMatchObject({ offre: "pack", source: "attribution", mineur: false })
    const packs = (await appeler("GET", C("/comptes?offre=pack"), undefined, null, avecSecret(s))).corps
    expect(packs.comptes.every((c: { offre: string }) => c.offre === "pack")).toBe(true)
    const m = (await appeler("GET", C(`/comptes/${mineur.id}`), undefined, null, avecSecret(s))).corps
    expect(m.compte.mineur).toBe(true)
    expect(Object.keys(m.compte)).not.toContain("prenom_chiffre")
    expect((await appeler("GET", C("/comptes?offre=autre"), undefined, null, avecSecret(s))).statut).toBe(400)
  })

  it("un % tapé dans la recherche est cherché tel quel, pas comme un joker", async () => {
    const s = await ouvrirSession()
    await inscrire()
    expect((await appeler("GET", C("/comptes?q=%25"), undefined, null, avecSecret(s))).corps.total).toBe(0)
  })

  it("recherche de formations : relayée au moteur avec le bearer du site, jamais celui de la console", async () => {
    const s = await ouvrirSession()
    process.env.ORIENTIA_API_KEY = "cle-moteur-de-test"
    await appeler("GET", C("/formations/recherche?texte=but%20informatique&commune=Lens"), undefined, null, avecSecret(s))
    const appel = vi.mocked(globalThis.fetch).mock.calls.find(([u]) => String(u).startsWith("http://moteur.test"))
    expect(String(appel?.[0])).toBe("http://moteur.test/v2/recherche?texte=but%20informatique&commune=Lens")
    expect((appel?.[1] as RequestInit).headers).toMatchObject({ authorization: "Bearer cle-moteur-de-test" })
    delete process.env.ORIENTIA_API_KEY
  })
})
