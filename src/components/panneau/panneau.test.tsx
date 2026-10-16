/**
 * Panneau de fiche et signets (lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md, sections 5.1, 5.4, 5.5).
 *
 * Données : la réponse réelle de la route sur la vraie base (`fiches_reelles.json`), servie par une doublure de
 * `fetch` qui ne rend que les ids demandés. Les blocs sont construits depuis ces fiches, sans chiffre : le panneau doit
 * donc les tirer de la route, jamais de la trame.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"

import { CartesFormations } from "@/components/clairiere/conversation/Cartes"
import { REQUETE_TELEPHONE } from "@/components/clairiere/fiche/largeur"
import { PossibilitesProvider } from "@/contexts/possibilites-context"
import { FichesReponseSchema, type Fiche } from "@/lib/api/fiches-schemas"
import type { FormationBloc, Formations } from "@/lib/api/forme-schemas"
import { CLE } from "@/lib/storage/possibilites"
import { nomLisible } from "@/lib/panneau/noms"
import { gardesBaseUIHorsSafari } from "@/test/a11y-harness"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }))

const BRUT = JSON.parse(readFileSync(join(__dirname, "../../lib/api/__fixtures__/fiches_reelles.json"), "utf-8"))
const FICHES = new Map(FichesReponseSchema.parse(BRUT).fiches.map((f) => [f.id, f]))

function bloc(f: Fiche): FormationBloc {
  return { id: f.id, espace: f.espace, nom: f.nom, specialite: f.specialite, etablissement: f.etablissement,
           commune: f.commune, apprentissage: f.apprentissage, lien: f.lien, chiffres: [],
           type: f.type, type_libelle: f.type_libelle, domaine: f.domaine }
}

const IDS = ["psup:5482", "psup:32042", "mm:1603218DIU47"]
const FORMATIONS: Formations = {
  tableaux_remplaces: [],
  blocs: [{ plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false,
            formations: IDS.map((i) => bloc(FICHES.get(i)!)) }],
}

type Mode = "ok" | "panne" | "inconnues"
let mode: Mode = "ok"
let appels: string[][] = []

function doublure(url: string) {
  const ids = decodeURIComponent(String(url).split("ids=")[1] ?? "").split(",")
  appels.push(ids)
  if (mode === "panne") return Promise.resolve(new Response("{}", { status: 503 }))
  const fiches = mode === "inconnues" ? [] : BRUT.fiches.filter((f: { id: string }) => ids.includes(f.id))
  const inconnus = mode === "inconnues" ? ids : ids.filter((i) => !fiches.some((f: { id: string }) => f.id === i))
  return Promise.resolve(new Response(JSON.stringify({ fiches, inconnus }), { status: 200 }))
}

function monter() {
  return render(
    <PossibilitesProvider>
      <CartesFormations formations={FORMATIONS} variante="tel" />
    </PossibilitesProvider>,
  )
}

/**
 * Le nom d'une carte : lien dont le nom accessible commence par le nom affiché de la formation (suivi du lieu). La carte
 * affiche le nom lisible (règle unique, 16/10) : l'intitulé brut passé ici est traduit par la même règle.
 */
const nomCarte = (brut: string) => {
  const f = FORMATIONS.blocs[0].formations.find((x) => x.nom === brut)
  const nom = f ? nomLisible(f) : brut
  return screen.getByRole("link", { name: new RegExp(`^${nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`) })
}

async function ouvrir(nom: string) {
  const bouton = nomCarte(nom)
  fireEvent.click(bouton)
  const dialogue = await screen.findByRole("dialog")
  return { bouton, dialogue }
}

beforeEach(() => {
  mode = "ok"
  appels = []
  window.localStorage.clear()
  vi.stubGlobal("fetch", vi.fn(doublure))
  // Depuis la fiche 2.4 (16/10), l'ancien panneau ne sert plus que de pont au téléphone (possibilites-context.tsx) : ces
  // tests le jouent donc en largeur de téléphone, cartes du téléphone. À retirer avec le pont.
  const vrai = window.matchMedia
  vi.spyOn(window, "matchMedia").mockImplementation((q: string) => ({ ...vrai(q), matches: q === REQUETE_TELEPHONE || vrai(q).matches }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("ouverture depuis une carte de la conversation", () => {
  it("le nom ouvre le panneau, titré par la formation, focus sur Fermer ; un seul appel pour tout le bloc", async () => {
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    // Titre : le nom lisible (voie b, 11169) ; l'intitulé officiel reste écrit juste dessous.
    expect(within(dialogue).getByRole("heading", { level: 2 }).textContent).toBe("BUT Informatique")
    expect(within(dialogue).getByText("BUT - Informatique")).toBeTruthy()
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Fermer la fiche"))
    expect(appels).toEqual([IDS])
  })

  it("chiffres de la route, avec source et session ; rubriques admis, coût, suites", async () => {
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    const d = within(dialogue)
    await d.findByText("30 %")
    expect(d.getByText("78")).toBeTruthy()
    expect(d.getAllByText(/session 2025|2025/).length).toBeGreaterThan(0)
    expect(d.getByRole("img", { name: /Mention au bac des admis/ })).toBeTruthy()
    expect(d.getByRole("img", { name: /Type de bac des admis/ })).toBeTruthy()
    expect(d.getByText(/de droits d'inscription par an, plus .* de CVEC/)).toBeTruthy()
    expect(d.getByText("Master")).toBeTruthy()
    expect(d.getByText("Repères généraux, à vérifier sur la fiche officielle.")).toBeTruthy()
  })

  it("aucun débouché dans le panneau (hors du lot, Matteo 11140)", async () => {
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    await within(dialogue).findByText("30 %")
    expect(dialogue.textContent).not.toMatch(/insertion|emploi|poursuiv|salaire/i)
  })
})

describe("clavier : précédent, suivant, Échap", () => {
  it("flèches et boutons parcourent le bloc ; Échap ferme et rend le focus au nom", async () => {
    monter()
    const { bouton, dialogue } = await ouvrir("BUT - Informatique")
    const d = within(dialogue)
    expect(d.getByText("1 / 3")).toBeTruthy()
    expect((d.getByRole("button", { name: "Formation précédente" }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(dialogue, { key: "ArrowRight" })
    expect(d.getByRole("heading", { level: 2 }).textContent).toBe(nomLisible(FICHES.get("psup:32042")!))
    fireEvent.click(d.getByRole("button", { name: "Formation suivante" }))
    expect(d.getByText("3 / 3")).toBeTruthy()
    fireEvent.keyDown(dialogue, { key: "ArrowLeft" })
    expect(d.getByText("2 / 3")).toBeTruthy()
    fireEvent.keyDown(document.activeElement ?? dialogue, { key: "Escape" })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(bouton))
  })
})

describe("MonMaster : ce que la plateforme ne publie pas est dit", () => {
  it("pas de profil des admis, coût non renseigné", async () => {
    monter()
    const { dialogue } = await ouvrir(FICHES.get("mm:1603218DIU47")!.nom)
    const d = within(dialogue)
    await d.findByText("MonMaster ne publie pas le profil des admis.")
    expect(d.getByText(/Non renseigné dans nos données/)).toBeTruthy()
    expect(d.getByText("Capacité d'accueil")).toBeTruthy()
  })
})

describe("états de la fiche", () => {
  it("route en panne : le panneau garde ce qu'il sait et le dit", async () => {
    mode = "panne"
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    await within(dialogue).findByText(/Fiche complète indisponible pour l'instant/)
    expect(within(dialogue).queryByText("30 %")).toBeNull()                 // aucun chiffre sans la route
    expect(within(dialogue).getByRole("link", { name: /Fiche officielle/ })).toBeTruthy()
  })

  it("formation inconnue de la base : dite comme telle", async () => {
    mode = "inconnues"
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    await within(dialogue).findByText(/n'est plus dans nos données/)
  })
})

describe("enregistrer", () => {
  it("le bouton du panneau et le signet du bloc partagent l'état, stocké avec type et domaine", async () => {
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    await within(dialogue).findByText("30 %")
    const enregistrer = within(dialogue).getByRole("button", { name: "Enregistrer" })
    fireEvent.click(enregistrer)
    expect(enregistrer.getAttribute("aria-pressed")).toBe("true")
    expect(enregistrer.textContent).toContain("Enregistrée")
    const stocke = JSON.parse(window.localStorage.getItem(CLE)!)
    expect(stocke.items.map((i: { id: string }) => i.id)).toEqual(["psup:5482"])
    expect([stocke.items[0].instantane.type, stocke.items[0].instantane.domaine]).toEqual(["but", "informatique"])
    fireEvent.keyDown(dialogue, { key: "Escape" })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    const signet = screen.getByRole("button", { name: /^Retirer BUT Informatique/ })
    expect(signet.getAttribute("aria-pressed")).toBe("true")
  })

  it("signet depuis la conversation, sans appel réseau ; retirer puis annuler remet à sa place", async () => {
    monter()
    fireEvent.click(screen.getByRole("button", { name: /^Sauvegarder BUT Informatique/ }))
    fireEvent.click(screen.getByRole("button", { name: /^Sauvegarder Licence/ }))
    expect(appels).toEqual([])
    expect(JSON.parse(window.localStorage.getItem(CLE)!).items).toHaveLength(2)
  })

  it("stockage bloqué : l'enregistrement marche le temps de la visite, sans erreur console", async () => {
    const erreurs = vi.spyOn(console, "error")
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("bloqué", "SecurityError")
    })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("bloqué", "SecurityError")
    })
    monter()
    const signet = screen.getByRole("button", { name: /^Sauvegarder BUT Informatique/ })
    act(() => signet.click())
    expect(screen.getByRole("button", { name: /^Retirer BUT Informatique/ }).getAttribute("aria-pressed")).toBe("true")
    expect(erreurs).not.toHaveBeenCalled()
  })
})

describe("accessibilité", () => {
  it("axe : panneau ouvert, chargé", async () => {
    monter()
    const { dialogue } = await ouvrir("BUT - Informatique")
    await within(dialogue).findByText("30 %")
    expect(gardesBaseUIHorsSafari()).toBeGreaterThan(0)
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it("le nom annonce un dialogue, le signet son état", () => {
    monter()
    expect(nomCarte("BUT - Informatique").getAttribute("aria-haspopup")).toBe("dialog")
    expect(screen.getByRole("button", { name: /^Sauvegarder BUT Informatique/ }).getAttribute("aria-pressed")).toBe("false")
  })
})
