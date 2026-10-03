/**
 * « Mes possibilités » (P3 du lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md, sections 5.2 à 5.5). Les
 * états 0, 1, 6 et 30 de la maquette retenue, tirés des 30 fiches réelles du jeu de vérification (même ensembles que
 * `SETS` de la maquette), en ordinateur et en téléphone. La largeur du conteneur est donnée par une doublure de
 * ResizeObserver : jsdom n'en a pas, et ne calcule aucune mise en page.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"

import { PossibilitesProvider } from "@/contexts/possibilites-context"
import { FichesReponseSchema } from "@/lib/api/fiches-schemas"
import { CLE, instantaneDeLaFiche, type Possibilites } from "@/lib/storage/possibilites"
import { gardesBaseUIHorsSafari } from "@/test/a11y-harness"

import { MesPossibilites } from "./MesPossibilites"

const pousser = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pousser }), usePathname: () => "/mes-possibilites" }))

const BRUT = JSON.parse(readFileSync(join(__dirname, "../../lib/api/__fixtures__/fiches_reelles.json"), "utf-8"))
const FICHES = FichesReponseSchema.parse(BRUT).fiches
const PAR_ID = new Map(FICHES.map((f) => [f.id, f]))
const SIX = ["psup:5482", "psup:32042", "psup:5469", "psup:27984", "psup:23199", "mm:1603218DIU47"]

function stocker(ids: string[]) {
  const d: Possibilites = {
    version: 1,
    items: ids.map((id) => ({ id, ajoute_le: "2026-10-02T09:00:00Z", maj_le: "2026-10-02T09:00:00Z", instantane: instantaneDeLaFiche(PAR_ID.get(id)!) })),
  }
  window.localStorage.setItem(CLE, JSON.stringify(d))
}

type Mode = "ok" | "panne" | "inconnues"
let mode: Mode = "ok"
let appels: string[][] = []
function doublure(url: string) {
  const ids = decodeURIComponent(String(url).split("ids=")[1] ?? "").split(",")
  appels.push(ids)
  if (mode === "panne") return Promise.resolve(new Response("{}", { status: 503 }))
  const fiches = mode === "inconnues" ? [] : BRUT.fiches.filter((f: { id: string }) => ids.includes(f.id))
  const inconnus = mode === "inconnues" ? ids : []
  return Promise.resolve(new Response(JSON.stringify({ fiches, inconnus }), { status: 200 }))
}

let largeur = 1280
class Observateur {
  constructor(private rappel: ResizeObserverCallback) {}
  observe() {
    this.rappel([{ contentRect: { width: largeur } } as ResizeObserverEntry], this as unknown as ResizeObserver)
  }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  mode = "ok"
  appels = []
  largeur = 1280
  pousser.mockReset()
  window.localStorage.clear()
  vi.stubGlobal("fetch", vi.fn(doublure))
  vi.stubGlobal("ResizeObserver", Observateur)
})
afterEach(() => vi.unstubAllGlobals())

async function monter() {
  // Dans l'application, la page vit dans le <main> d'AppShell : sans lui, axe lève `region` sur tout le contenu.
  const r = render(
    <PossibilitesProvider>
      <main>
        <MesPossibilites />
      </main>
    </PossibilitesProvider>,
  )
  await screen.findByRole("heading", { level: 1, name: "Mes possibilités" })
  return r
}

const barre = (nom: RegExp | string) => screen.getAllByRole("button", { name: nom })[0]

describe("état 0", () => {
  it("état vide d'origine : pointillés, phrase d'aide, retour à la conversation, aucun appel", async () => {
    await monter()
    expect(await screen.findByRole("heading", { name: "Aucune formation enregistrée" })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Revenir à la conversation" }))
    expect(pousser).toHaveBeenCalledWith("/")
    expect(appels).toHaveLength(0)
  })

  it("valeur illisible : état vide avec la phrase, la valeur n'est pas écrasée", async () => {
    window.localStorage.setItem(CLE, "{pas du json")
    await monter()
    expect(await screen.findByText("Tes enregistrements n'ont pas pu être relus sur ce navigateur.")).toBeTruthy()
    expect(window.localStorage.getItem(CLE)).toBe("{pas du json")
  })
})

describe("état 1", () => {
  it("la formation, ses deux premières suites générales en pointillés, et la phrase d'aide", async () => {
    stocker(["psup:5482"])
    await monter()
    expect(await screen.findByText(/En pointillés : les suites générales/)).toBeTruthy()
    expect(screen.getAllByText("suite générale")).toHaveLength(2)
    expect(screen.getByText("Master")).toBeTruthy()
    expect(screen.queryByRole("group", { name: "Filtrer par domaine" })).toBeNull()
  })
})

describe("état 6", () => {
  it("deux domaines, filtres, rien de replié, durée dite dans le libellé", async () => {
    stocker(SIX)
    await monter()
    expect(await screen.findByRole("heading", { level: 2, name: "Informatique" })).toBeTruthy()
    expect(screen.getByRole("heading", { level: 2, name: "Santé" })).toBeTruthy()
    expect(screen.getByRole("group", { name: "Filtrer par domaine" })).toBeTruthy()
    expect(screen.queryByText(/^Voir les \d+ autres$/)).toBeNull()
    expect(barre(/^BUT Informatique, I\.U\.T\. Nantes, Carquefou, 3 ans\. Ouvrir la fiche$/)).toBeTruthy()
    expect(barre(/^Master Informatique, Université de Bordeaux, Talence, bac\+4 à bac\+5\. Ouvrir la fiche$/)).toBeTruthy()
  })

  it("rafraîchit les enregistrements par la route à l'ouverture, en un appel", async () => {
    stocker(SIX)
    await monter()
    await waitFor(() => expect(appels).toHaveLength(1))
    expect([...appels[0]].sort()).toEqual([...SIX].sort())
  })

  it("filtre : un seul domaine affiché", async () => {
    stocker(SIX)
    await monter()
    fireEvent.click(await screen.findByRole("button", { name: /^Santé/ }))
    expect(screen.queryByRole("heading", { level: 2, name: "Informatique" })).toBeNull()
    expect(screen.getByRole("heading", { level: 2, name: "Santé" })).toBeTruthy()
  })

  it("poursuites au focus : le BUT éclaire le master, estompe les autres", async () => {
    stocker(SIX)
    await monter()
    const but = barre(/^BUT Informatique/)
    act(() => but.focus())
    const li = (b: HTMLElement) => b.closest("li")!
    expect(li(barre(/bac\+4 à bac\+5/)).className).not.toContain("opacity-35")
    expect(li(barre(/^BTS/)).className).toContain("opacity-35")
    act(() => but.blur())
    expect(li(barre(/^BTS/)).className).not.toContain("opacity-35")
  })

  it("ouvrir une barre : panneau avec précédent/suivant sur les barres visibles", async () => {
    stocker(SIX)
    await monter()
    fireEvent.click(barre(/^BUT Informatique/))
    const dialogue = await screen.findByRole("dialog")
    expect(within(dialogue).getByText(/^\d+ \/ 6$/)).toBeTruthy()
    expect(within(dialogue).getByText("3 ans après le bac")).toBeTruthy()
    expect(within(dialogue).getByText(/déduit de 180 crédits/)).toBeTruthy()
    expect(within(dialogue).getByText(/elle peut mener à/)).toBeTruthy()
  })

  it("Retirer : la formation quitte la frise et le stockage", async () => {
    stocker(SIX)
    await monter()
    fireEvent.click(screen.getByRole("button", { name: "Retirer BUT Informatique" }))
    expect(screen.queryByRole("button", { name: "Retirer BUT Informatique" })).toBeNull()
    const d = JSON.parse(window.localStorage.getItem(CLE)!) as Possibilites
    expect(d.items.map((i) => i.id)).not.toContain("psup:5482")
  })
})

describe("état 30", () => {
  it("ordinateur : Informatique replié à 4 rangées, « Voir les N autres », puis « Réduire »", async () => {
    stocker(FICHES.map((f) => f.id))
    await monter()
    const info = (await screen.findByRole("heading", { level: 2, name: "Informatique" })).closest("section")!
    const voir = within(info).getByRole("button", { name: /^Voir les \d+ autres$/ })
    const n = Number(voir.textContent!.match(/\d+/)![0])
    const avant = within(info).getAllByRole("button", { name: /Ouvrir la fiche$/ }).length
    fireEvent.click(voir)
    expect(within(info).getAllByRole("button", { name: /Ouvrir la fiche$/ })).toHaveLength(avant + n)
    fireEvent.click(within(info).getByRole("button", { name: "Réduire" }))
    expect(within(info).getAllByRole("button", { name: /Ouvrir la fiche$/ })).toHaveLength(avant)
  })

  it("CUPGE sans durée : rangée « Durée non précisée », ouvrable", async () => {
    stocker(FICHES.map((f) => f.id))
    await monter()
    expect(await screen.findByText("Durée non précisée dans nos données")).toBeTruthy()
    expect(barre(/^Prépa universitaire \(CUPGE\).*durée non précisée dans nos données\. Ouvrir la fiche$/)).toBeTruthy()
  })

  it("téléphone : règle collante, une formation par ligne, 5 visibles par domaine replié", async () => {
    largeur = 390
    stocker(FICHES.map((f) => f.id))
    await monter()
    expect(await screen.findByTestId("regle-annees")).toBeTruthy()
    const info = screen.getByRole("heading", { level: 2, name: /^Informatique/ }).closest("section")!
    expect(within(info).getAllByRole("button", { name: /Ouvrir la fiche$/ })).toHaveLength(5)
    const voir = within(info).getByRole("button", { name: /^Voir les \d+ autres$/ })
    const n = Number(voir.textContent!.match(/\d+/)![0])
    fireEvent.click(voir)
    expect(within(info).getAllByRole("button", { name: /Ouvrir la fiche$/ })).toHaveLength(5 + n)
    // Pas de « Retirer » sur la ligne téléphone : il est dans la fiche (« Enregistrée »).
    expect(screen.queryByRole("button", { name: /^Retirer / })).toBeNull()
  })
})

describe("route", () => {
  it("formation disparue de la base : gardée, grisée, avec la phrase", async () => {
    mode = "inconnues"
    stocker(["psup:5482", "psup:32042"])
    await monter()
    await waitFor(() => expect(screen.getAllByText("Cette formation n'est plus dans nos données").length).toBe(2))
    const d = JSON.parse(window.localStorage.getItem(CLE)!) as Possibilites
    expect(d.items.every((i) => i.disparue_le)).toBe(true)
  })

  it("route en panne : la frise reste dessinée sur les instantanés", async () => {
    mode = "panne"
    stocker(SIX)
    await monter()
    await waitFor(() => expect(appels).toHaveLength(1))
    expect(barre(/^BUT Informatique/)).toBeTruthy()
  })
})

describe("accessibilité", () => {
  for (const [nom, ids, l] of [
    ["0, ordinateur", [], 1280],
    ["30, ordinateur", FICHES.map((f) => f.id), 1280],
    ["30, téléphone", FICHES.map((f) => f.id), 390],
  ] as const) {
    it(`axe, état ${nom}`, async () => {
      largeur = l
      stocker([...ids])
      const { container } = await monter()
      await waitFor(() => expect(container.querySelector('[role="status"].sr-only')).toBeNull())
      expect(await axe(document.body)).toHaveNoViolations()
    })
  }

  it("axe, panneau ouvert depuis la frise", async () => {
    stocker(SIX)
    await monter()
    fireEvent.click(barre(/^BUT Informatique/))
    const dialogue = await screen.findByRole("dialog")
    await within(dialogue).findByText("30 %")
    expect(gardesBaseUIHorsSafari()).toBeGreaterThan(0)
    expect(await axe(document.body)).toHaveNoViolations()
  })
})

describe("domaines (marche M2) : couloirs par domaine principal, double licence, panneau", () => {
  const CAS_BRUT = JSON.parse(readFileSync(join(__dirname, "../../lib/api/__fixtures__/fiches_domaines_cas.json"), "utf-8"))
  const CAS = FichesReponseSchema.parse(CAS_BRUT).fiches
  const DOUBLE = CAS.find((f) => f.domaines?.double_diplome)!

  beforeEach(() => {
    const d: Possibilites = {
      version: 1,
      items: CAS.map((f) => ({ id: f.id, ajoute_le: "2026-10-03T09:00:00Z", maj_le: "2026-10-03T09:00:00Z", instantane: instantaneDeLaFiche(f) })),
    }
    window.localStorage.setItem(CLE, JSON.stringify(d))
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(JSON.stringify(CAS_BRUT), { status: 200 }))))
  })

  it("un couloir par domaine principal, avec les libellés relus", async () => {
    await monter()
    const titres = (await screen.findAllByRole("heading", { level: 2 })).map((h) => h.textContent)
    expect(titres).toEqual(["Informatique", "Maths", "Sciences de l'ingénieur", "Santé", "Économie et gestion", "Arts, design et image"])
  })

  it("la double licence est dans ses deux couloirs, comptée une fois dans « Tous »", async () => {
    await monter()
    const groupe = await screen.findByRole("group", { name: "Filtrer par domaine" })
    expect(within(groupe).getByRole("button", { name: /^Tous/ }).textContent).toBe(`Tous${CAS.length}`)
    const libelles = (titre: string) => new Set(
      within(screen.getByRole("heading", { level: 2, name: titre }).closest("section")!)
        .getAllByRole("button", { name: /Ouvrir la fiche$/ }).map((b) => b.getAttribute("aria-label")),
    )
    const communs = [...libelles("Informatique")].filter((l) => libelles("Maths").has(l))
    // Témoin : un seul libellé en commun, celui de la double licence (son établissement est dans le libellé).
    expect(communs).toHaveLength(1)
    expect(communs[0]).toContain(DOUBLE.etablissement!.split(" ")[0])
    const ailleurs = ["Sciences de l'ingénieur", "Santé", "Économie et gestion", "Arts, design et image"]
      .filter((t) => libelles(t).has(communs[0]))
    expect(ailleurs).toEqual([])
  })

  it("panneau : « Double licence : A et B », et « Avec aussi » pour les secondaires", async () => {
    await monter()
    const section = (await screen.findByRole("heading", { level: 2, name: "Économie et gestion" })).closest("section")!
    fireEvent.click(within(section).getAllByRole("button", { name: /Ouvrir la fiche$/ })[0])
    let dialogue = await screen.findByRole("dialog")
    expect(within(dialogue).getByText("Économie et gestion")).toBeTruthy()
    expect(within(dialogue).getByText("Avec aussi : Informatique")).toBeTruthy()
    // Précédent/suivant : la double licence n'est lue qu'une fois.
    expect(within(dialogue).getByText(new RegExp(`^\\d+ / ${CAS.length}$`))).toBeTruthy()
    fireEvent.keyDown(dialogue, { key: "Escape" })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    const maths = screen.getByRole("heading", { level: 2, name: "Maths" }).closest("section")!
    const boutons = within(maths).getAllByRole("button", { name: /Ouvrir la fiche$/ })
    for (const b of boutons) {
      fireEvent.click(b)
      dialogue = await screen.findByRole("dialog")
      const double = within(dialogue).queryByText(/^Double licence : /)
      fireEvent.keyDown(dialogue, { key: "Escape" })
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
      if (double) {
        // Ordre de l'intitulé, « Mathématiques / Informatique » (Matteo 11313).
        expect(double.textContent).toBe("Double licence : Maths et Informatique")
        return
      }
    }
    throw new Error("aucun panneau de double licence trouvé dans le couloir Maths")
  })

  it("axe : aucune violation sur la frise des cas", async () => {
    const { container } = await monter()
    await screen.findAllByRole("heading", { level: 2 })
    expect(await axe(container)).toHaveNoViolations()
  })
})
