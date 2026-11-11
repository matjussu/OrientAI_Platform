/**
 * Le bandeau « En attente de votre parent » (ordre 2026-11-11-2130, casses 1 et 1 bis du rapport break-ui du 11/11). Il disait
 * « parent@exemple.fr » et « 7 jours » à tous. Le serveur rend maintenant l'adresse masquée et la vraie fin du lien, jamais l'adresse
 * en clair : ni dans la réponse, ni dans un journal. Vrai PostgreSQL ; leviers joués dans le même fichier (règle 9).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { DUREE_LIEN_MS, masquerAdresse } from "../paiement"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  url = b.url
  supprimer = b.supprimer
  monterEnv(url)
})
afterAll(async () => supprimer())
beforeEach(() => {
  monterEnv(url)
  process.env.STRIPE_SECRET_KEY = `sk_test_${"x".repeat(24)}`
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)
const MINEUR = `${new Date().getFullYear() - 16}-03-14`

describe("la règle de masquage", () => {
  it("première lettre, trois points, domaine entier", () => {
    expect(masquerAdresse("parent@gmail.com")).toBe("p•••@gmail.com")
  })
  it("une adresse d'une lettre : les trois points ne disent pas la longueur", () => {
    expect(masquerAdresse("a@free.fr")).toBe("a•••@free.fr")
    expect(masquerAdresse("a@free.fr").length).toBe(masquerAdresse("anne-sophie@free.fr").length)
  })
  it("sans point avant l'arobase, comme avec", () => {
    expect(masquerAdresse("jean@orange.fr")).toBe("j•••@orange.fr")
    expect(masquerAdresse("jean.dupont@orange.fr")).toBe("j•••@orange.fr")
  })
  it("sans point dans le domaine (le serveur n'en enverrait pas, la règle tient quand même)", () => {
    expect(masquerAdresse("jean@localhost")).toBe("j•••@localhost")
  })
  it("60 caractères : le domaine reste entier, le reste tient en quatre signes", () => {
    const longue = "jean-baptiste.de-la-tour-du-pin@lycee-international.ac-paris.fr"
    expect(longue.length).toBeGreaterThanOrEqual(60)
    expect(masquerAdresse(longue)).toBe("j•••@lycee-international.ac-paris.fr")
  })
  it("une première lettre accentuée n'est pas coupée en deux", () => {
    expect(masquerAdresse("élodie@exemple.fr")).toBe("é•••@exemple.fr")
  })
  it("illisible : trois points seuls, jamais l'adresse", () => {
    for (const a of ["", "sans-arobase", "@exemple.fr", "jean@"]) expect(masquerAdresse(a)).toBe("•••")
  })
  it("levier adresse_parent_en_clair : l'adresse sort entière", () => {
    saboter("adresse_parent_en_clair")
    expect(masquerAdresse("parent@gmail.com")).toBe("parent@gmail.com")
  })
})

describe("ce que le serveur rend à l'élève", () => {
  const ADRESSE = "jean-baptiste.durand@exemple.test"
  async function enAttente() {
    const e = await inscrire(MINEUR)
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: ADRESSE }, e.cookie)).statut).toBe(200)
    return e
  }

  it("l'adresse masquée et la vraie fin du lien", async () => {
    const e = await enAttente()
    const avant = Date.now()
    const r = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(r.statut).toBe(200)
    expect(r.corps).toMatchObject({ etat: "attente", parent: "j•••@exemple.test" })
    const fin = new Date((r.corps as { expire_le: string }).expire_le).getTime()
    expect(Math.abs(fin - (avant + DUREE_LIEN_MS))).toBeLessThan(60_000)
    // Elle se lit en base, pas recalculée : on la recule, la réponse suit.
    await base().query("UPDATE liens_parent SET expire_le = now() + interval '2 days' WHERE compte_id = $1", [e.id])
    const r2 = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(Math.abs(new Date((r2.corps as { expire_le: string }).expire_le).getTime() - (Date.now() + 2 * 86400_000))).toBeLessThan(60_000)
  })

  it("l'adresse en clair ne sort ni dans la réponse ni dans un journal", async () => {
    const journal: string[] = []
    for (const n of ["log", "info", "warn", "error", "debug"] as const) vi.spyOn(console, n).mockImplementation((...a: unknown[]) => void journal.push(a.map(String).join(" ")))
    const e = await enAttente()
    const r = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(JSON.stringify(r.corps)).not.toContain("jean-baptiste")
    expect(journal.join("\n")).not.toContain("jean-baptiste")
  })

  it("levier adresse_parent_en_clair : la réponse la porte (le contrôle ci-dessus sait rougir)", async () => {
    const e = await enAttente()
    saboter("adresse_parent_en_clair")
    const r = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(JSON.stringify(r.corps)).toContain(ADRESSE)
  })

  it("sans session : rien", async () => {
    expect((await appeler("GET", "/v1/paiement/etat")).statut).toBe(401)
  })

  it("un élève ne lit que son lien", async () => {
    await enAttente()
    const autre = await inscrire(MINEUR)
    const r = await appeler("GET", "/v1/paiement/etat", undefined, autre.cookie)
    expect(r.corps).toEqual({ etat: "" })
  })
})
