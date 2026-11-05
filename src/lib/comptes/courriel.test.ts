// @vitest-environment node
/** Le transport Brevo, contre un faux `fetch` : aucun vrai e-mail (forme lue dans `reference/send-transac-email`, 05/11). La forme réelle reste à voir au premier envoi. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { envoyerCourriel, oublierChezLeTransport } from "./courriel"

const M = { a: "eleve+1@exemple.test", sujet: "Votre code", texte: "123456", html: "<p>123456</p>", genre: "code" }
const appels: { url: string; init: RequestInit }[] = []
let statut = 201

beforeEach(() => {
  appels.length = 0
  statut = 201
  process.env.CLAIRIERE_COURRIEL = "brevo"
  process.env.BREVO_CLE_API = "cle-de-test"
  process.env.CLAIRIERE_COURRIEL_DE = "bonjour@clairiere.eu"
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    appels.push({ url, init })
    return new Response("{}", { status: statut })
  }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_COURRIEL
  delete process.env.BREVO_CLE_API
  delete process.env.CLAIRIERE_COURRIEL_DE
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})

describe("transport Brevo", () => {
  it("envoie la forme de sa référence, avec l'en-tête `api-key`", async () => {
    await envoyerCourriel(M)
    expect(appels[0].url).toBe("https://api.brevo.com/v3/smtp/email")
    expect((appels[0].init.headers as Record<string, string>)["api-key"]).toBe("cle-de-test")
    expect(JSON.parse(String(appels[0].init.body))).toEqual({ sender: { email: "bonjour@clairiere.eu", name: "Clairière" }, to: [{ email: M.a }], subject: M.sujet, textContent: M.texte, htmlContent: M.html })
  })

  it("un refus échoue, sans la clé ni le code dans le message", async () => {
    statut = 401
    const e = await envoyerCourriel(M).catch((x: Error) => x.message)
    expect(e).toBe("Brevo : 401")
  })

  it.each(["BREVO_CLE_API", "CLAIRIERE_COURRIEL_DE"])("sans %s : l'envoi échoue, rien ne part", async (v) => {
    delete process.env[v]
    await expect(envoyerCourriel(M)).rejects.toThrow(/non configuré/)
    expect(appels).toHaveLength(0)
  })
})

describe("oublier une adresse chez le transport", () => {
  const attendre = () => new Promise((r) => setTimeout(r, 0))

  it("demande la suppression des journaux de cette adresse, encodée", async () => {
    oublierChezLeTransport(M.a)
    await attendre()
    expect(appels[0].url).toBe("https://api.brevo.com/v3/smtp/log/eleve%2B1%40exemple.test")
    expect(appels[0].init.method).toBe("DELETE")
  })

  it("levier `transport_non_oublie` : plus rien ne part (la garantie sait échouer)", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "transport_non_oublie"
    oublierChezLeTransport(M.a)
    await attendre()
    expect(appels).toHaveLength(0)
  })

  it("un refus ne lève rien et ne journalise pas l'adresse : un effacement ne dépend jamais de Brevo", async () => {
    statut = 500
    const journal = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => oublierChezLeTransport(M.a)).not.toThrow()
    await attendre()
    await attendre()
    expect(journal).toHaveBeenCalledTimes(1)
    expect(String(journal.mock.calls[0][0])).not.toContain("eleve")
  })

  it("mode affiche : rien ne part", async () => {
    process.env.CLAIRIERE_COURRIEL = "affiche"
    oublierChezLeTransport(M.a)
    await attendre()
    expect(appels).toHaveLength(0)
  })
})
