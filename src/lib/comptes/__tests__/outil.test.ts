// @vitest-environment node
/** L'outil de Matteo et les e-mails indispensables, sur un vrai PostgreSQL, par les vraies routes. */
import { createHmac } from "node:crypto"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import * as G from "../gabarits"
import * as P from "../gabarits-parent"
import { ouvrirDroit } from "../droits"
import { fermerDroitsExpires } from "../droits"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { adresse, appeler, inscrire } from "./parcours"

const SECRET = "secret-outil-de-test"
const OUTIL = { authorization: `Bearer ${SECRET}` }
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
  process.env.CLAIRIERE_OUTIL_SECRET = SECRET
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  oublierAuth()
  delete process.env.CLAIRIERE_ALERTE_EMAIL
})
const courriels = async (a: string) => (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(a)}`)).corps.courriels as { genre: string; sujet: string; texte: string; html: string }[]

describe("porte de l'outil", () => {
  it.each(["/v1/outil/compte?email=x@y.z", "/v1/outil/pauses", "/v1/outil/jour"])("%s refuse sans le secret", async (c) => {
    expect((await appeler("GET", c)).statut).toBe(401)
    expect((await appeler("GET", c, undefined, null, { authorization: "Bearer faux" })).statut).toBe(401)
  })

  it("secret non posé : tout est refusé, jamais ouvert", async () => {
    delete process.env.CLAIRIERE_OUTIL_SECRET
    expect((await appeler("GET", "/v1/outil/pauses", undefined, null, { authorization: "Bearer " })).statut).toBe(401)
    expect((await appeler("GET", "/v1/outil/pauses", undefined, null, { authorization: "Bearer undefined" })).statut).toBe(401)
  })

  it("une session d'élève n'ouvre pas l'outil", async () => {
    const c = await inscrire()
    expect((await appeler("GET", "/v1/outil/pauses", undefined, c.cookie)).statut).toBe(401)
  })
})

describe("gestes de Matteo", () => {
  it("attribuer ouvre le droit et prévient l'élève, retirer le ferme", async () => {
    const c = await inscrire()
    const r = await appeler("POST", "/v1/outil/attribuer", { email: c.email, offre: "pack", jusquau: "2027-09-09T23:59:59+02:00" }, null, OUTIL)
    expect(r.statut).toBe(200)
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps).toMatchObject({ offre: "pack", reste: null })
    expect((await courriels(c.email))[0].genre).toBe("droit_ouvert")
    expect((await courriels(c.email))[0].texte).toContain("Votre Pack Parcoursup est disponible")
    // Un accès donné n'est pas un achat : aucun remerciement (Matteo 14757).
    expect((await courriels(c.email)).filter((m) => m.genre === "merci_achat")).toEqual([])
    await appeler("POST", "/v1/outil/retirer", { email: c.email }, null, OUTIL)
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.offre).toBe("gratuit")
  })

  it("adresse inconnue : 404, rien d'écrit", async () => {
    expect((await appeler("POST", "/v1/outil/attribuer", { email: adresse(), offre: "mois" }, null, OUTIL)).statut).toBe(404)
  })

  it("le code créé par l'outil s'utilise une fois", async () => {
    const { corps } = await appeler("POST", "/v1/outil/code", { offre: "mois" }, null, OUTIL)
    expect(corps.code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    const a = await inscrire()
    const b = await inscrire()
    expect((await appeler("POST", "/v1/codes/utiliser", { code: corps.code }, a.cookie)).statut).toBe(200)
    expect((await appeler("POST", "/v1/codes/utiliser", { code: corps.code }, b.cookie)).statut).toBe(400)
  })

  it("bloquer tient sans limite, lever rouvre tout de suite, compteur du jour compris", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('data: {"type":"done"}\n\n', { status: 200 })))
    const c = await inscrire()
    await appeler("POST", "/v1/outil/bloquer", { email: c.email }, null, OUTIL)
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.pause).toEqual({ motif: "blocage", leve_le: null })
    expect((await appeler("GET", "/v1/outil/pauses", undefined, null, OUTIL)).corps.pauses.some((p: { email: string }) => p.email === c.email)).toBe(true)
    expect((await appeler("POST", "/v1/outil/lever", { email: c.email }, null, OUTIL)).corps.levees).toBe(1)
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.pause).toBeNull()
  })

  it("voir un compte : droit et usage, jamais la date de naissance ni le prénom", async () => {
    const c = await inscrire()
    await appeler("PATCH", "/v1/profil", { prenom: "Philomène" }, c.cookie)
    const r = await appeler("GET", `/v1/outil/compte?email=${encodeURIComponent(c.email)}`, undefined, null, OUTIL)
    expect(r.corps).toMatchObject({ email: c.email, droit: null, pause: null, usage: { tours_7j: 0 } })
    const brut = JSON.stringify(r.corps)
    expect(brut).not.toContain("Philomène")
    expect(brut).not.toContain("2008-03-14")
  })

  it("le jour : un relevé sans identité", async () => {
    const r = await appeler("GET", "/v1/outil/jour", undefined, null, OUTIL)
    expect(r.corps).toEqual(expect.objectContaining({ tours: expect.any(Number), cout_usd: expect.any(Number), sujets: expect.any(Number) }))
    // `chiffree` à faux ici : la base de test est locale, sans TLS. En prod, c'est le témoin qu'elle est vraie.
    expect((r.corps as { base: unknown }).base).toEqual({ aller_retour_ms: expect.any(Number), connexions: expect.any(Number), max_connexions: expect.any(Number), chiffree: false })
    expect((r.corps as { base: { connexions: number } }).base.connexions).toBeGreaterThan(0)
  })
})

describe("alertes à Matteo", () => {
  const alerte = async (corps: string, secret = "secret-de-test-avis") => {
    const t = Math.floor(Date.now() / 1000)
    return appeler("POST", "/v1/moteur/alerte", JSON.parse(corps), null, { "x-clairiere-avis": `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}` })
  }

  it("signée et adresse posée : un e-mail part, dans le mode d'affichage", async () => {
    process.env.CLAIRIERE_ALERTE_EMAIL = "matteo@exemple.test"
    const r = await alerte('{"seuil":"seuil:80","texte":"80 % du budget"}')
    expect(r.corps.envoyee).toBe(true)
    expect((await courriels("matteo@exemple.test"))[0]).toMatchObject({ genre: "alerte", sujet: "Clairière : seuil:80" })
  })

  it("signature fausse : 401, rien ne part", async () => {
    process.env.CLAIRIERE_ALERTE_EMAIL = "matteo2@exemple.test"
    expect((await alerte('{"seuil":"x","texte":"y"}', "autre")).statut).toBe(401)
    expect(await courriels("matteo2@exemple.test")).toEqual([])
  })

  it("sans adresse : journal seul, et rien ne casse", async () => expect((await alerte('{"seuil":"x","texte":"y"}')).corps.envoyee).toBe(false))
})

describe("fin d'accès", () => {
  it("ferme les droits passés, prévient une seule fois, et ne touche pas aux autres", async () => {
    const passe = await inscrire()
    const futur = await inscrire()
    await ouvrirDroit({ compteId: passe.id, source: "code", offre: "pack", payeur: "eleve", finLe: new Date(Date.now() - 1000), cleIdempotence: `x-${passe.id}` })
    await ouvrirDroit({ compteId: futur.id, source: "code", offre: "pack", payeur: "eleve", finLe: new Date(Date.now() + 86_400_000), cleIdempotence: `x-${futur.id}` })
    await fermerDroitsExpires()
    expect((await courriels(passe.email))[0].genre).toBe("fin_acces")
    // Nom réel de l'offre (passe des textes du 08/11) : un pack d'élève de Terminale est le Pack Parcoursup.
    expect((await courriels(passe.email))[0].texte).toContain("Votre Pack Parcoursup est arrivé à son terme.")
    expect((await courriels(futur.email))).toHaveLength(1)
    expect(await fermerDroitsExpires()).toBe(0)
    expect((await courriels(passe.email)).filter((m) => m.genre === "fin_acces")).toHaveLength(1)
    expect((await appeler("GET", "/v1/moi", undefined, futur.cookie)).corps.offre).toBe("pack")
  })
})

describe("gabarits", () => {
  const liste = [
    G.courrielCode("a@b.c", "123456"), G.courrielCodeNouvelleAdresse("a@b.c", "123456"), G.courrielAncienneAdresse("a@b.c"), G.courrielSuppression("a@b.c"), G.courrielParentSuppression("a@b.c"),
    G.courrielDroitOuvert("a@b.c", "pack_parcoursup"), G.courrielMerciAchat("a@b.c", "mois"), G.courrielResiliation("a@b.c", "05/12/2026"), G.courrielFinAcces("a@b.c", "mois"), G.courrielRefusRenouvellement("a@b.c"), G.courrielRefusRenouvellement("a@b.c", true), G.courrielParentRefus("a@b.c"), G.courrielParentResiliation("a@b.c", "05/12/2026"), G.courrielParentFin("a@b.c"),
    G.courrielAvantEffacement("a@b.c", "05/12/2027"),
  ]

  // Passe des textes du 08/11 : courrielLienParent et courrielParentConfirmation de gabarits.ts (jamais appelés) supprimés, remerciement ajouté.
  it("les 15 : sujet, texte et HTML, sans emoji ni tiret long", () => {
    expect(liste).toHaveLength(15)
    for (const m of liste) {
      expect(m.sujet.length).toBeGreaterThan(5)
      expect(m.texte).toContain("Clairière")
      expect(m.html).toContain('lang="fr"')
      expect(`${m.sujet}${m.texte}${m.html}`).not.toMatch(/[–—\u{1F300}-\u{1FAFF}]/u)
    }
  })

  it("le sujet du code permet de le lire sans ouvrir l'e-mail", () => expect(G.courrielCode("a@b.c", "123456").sujet).toContain("123456"))

  // Ces deux tests visaient courrielLienParent de gabarits.ts, jamais appelé et supprimé le 08/11 ; ils portent désormais sur la lettre
  // qui part (gabarits-parent.ts). Celle-ci nomme l'élève par son prénom depuis l'atelier (écran 13.5) : seule la conversation reste exclue.
  it("la lettre au parent ne dit rien de la conversation", () => {
    const m = P.courrielLienParent("a@b.c", "Léa", "mois", "https://clairiere.eu/parent/j")
    expect(m.texte).not.toMatch(/conversation|question/i)
    expect(m.html).toContain('href="https://clairiere.eu/parent/j"')
  })

  it("un lien hostile ne sort pas de son attribut", () => expect(P.courrielLienParent("a@b.c", null, "mois", 'x"><script>').html).not.toContain("<script>"))
})
