/**
 * Rendu du lot B « forme » (OrientIA docs/forme/CONTRAT-forme-lotB.md, sections 2 et 5) : découpage autour des
 * tableaux, blocs (fiche, liste, tableau triable, groupement), ligne « Vérifié », masquage R7 dans un message, a11y.
 * Données : les trames réelles du palier 0 (v2f), rejouées par la route du back, et des blocs construits à la main.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { axe } from "vitest-axe"

import { Message, type MessageData } from "@/components/chat/Message"
import type { Bloc, FormationBloc, Formations, Verification } from "@/lib/api/forme-schemas"

import { decouper, formaterValeur } from "./decouper"
import { FormationsBlocs, trier } from "./FormationsBlocs"
import { libelleVerifie, VerifieLigne } from "./VerifieLigne"

const TOURS = readFileSync(join(__dirname, "../../../lib/api/__fixtures__/trames_palier0_v2f.jsonl"), "utf-8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l) as { id: string; turn: number; trames: Record<string, unknown>[] })

function tour(id: string, turn = 0) {
  const t = TOURS.find((x) => x.id === id && x.turn === turn)!
  const f = t.trames.find((x) => x.type === "formations") as (Formations & { type: string }) | undefined
  const fin = t.trames.find((x) => x.type === "done") as { verification: Verification }
  const token = t.trames.find((x) => x.type === "token") as { content: string }
  const formations = f ? { blocs: f.blocs, tableaux_remplaces: f.tableaux_remplaces } : undefined
  return { formations, verification: fin.verification, texte: token.content }
}

function message(id: string, turn = 0): MessageData {
  const t = tour(id, turn)
  return { id: `${id}.${turn}`, role: "assistant", content: t.texte, formations: t.formations,
           verification: t.verification, createdAt: "2026-10-01T18:00:00.000Z" }
}

function formation(id: string, etab: string, valeur: number | null): FormationBloc {
  return {
    id, espace: "psup", nom: `BTS SIO ${id}`, specialite: null, etablissement: etab, commune: "Rennes",
    apprentissage: false, lien: null,
    chiffres: valeur === null ? [] : [{ champ: "taux_acces", libelle: "Taux d'accès", session: "2025", valeur,
                                        unite: "pct", source: { id: "parcoursup_2025", libelle: "Parcoursup 2025", url: null } }],
  }
}

// ── découpage ──────────────────────────────────────────────────────────────────────────────
describe("decouper : même règle que designation.tableaux() du back", () => {
  it("rangs des tableaux, code ignoré, faux tableau laissé dans le texte", () => {
    const t = "Intro\n\n| A | B |\n|---|---|\n| x | 1 |\n\n```\n| C |\n|---|\n```\n\n| F | T |\n| :-- | --: |\n| y | 2 |\n\n| Faux |\n| pas un séparateur |"
    const s = decouper(t)
    expect(s.filter((x) => x.type === "tableau").map((x) => (x.type === "tableau" ? x.rang : -1))).toEqual([0, 1])
    expect(s.map((x) => x.texte).join("\n")).toBe(t)            // le texte n'est jamais réécrit
  })

  it("valeurs au format français", () => {
    expect(formaterValeur(49, "pct")).toBe("49 %")
    expect(formaterValeur(1187, "effectif")).toBe("1 187")
    expect(formaterValeur(3700, "eur")).toBe("3 700 €")
  })
})

// ── blocs ──────────────────────────────────────────────────────────────────────────────────
describe("FormationsBlocs : formes rendues sur des tours réels du palier 0", () => {
  it.each([
    ["F-HSAN-21", 0, "fiche"],
    ["F-R16", 0, "liste"],
    ["G5-08", 1, "tableau"],
  ])("%s.%s rend une %s, chaque nom est un lien officiel", (id, turn, forme) => {
    const { formations } = tour(id, turn)
    const { container } = render(<FormationsBlocs formations={formations!} />)
    expect(container.querySelector(`[data-forme="${forme}"]`)).not.toBeNull()
    const liens = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "")
    expect(liens.length).toBeGreaterThan(0)
    expect(liens.every((h) => /^https:\/\/(dossierappel\.parcoursup\.fr|monmaster\.gouv\.fr|[a-z.-]+\.gouv\.fr|data\.)/.test(h))).toBe(true)
  })

  it("deux plateformes : deux blocs titrés", () => {
    const f: Formations = {
      tableaux_remplaces: [],
      blocs: [
        { plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false, formations: [formation("a", "Lycée A", 50)] },
        { plateforme: "monmaster", forme: "liste", groupe_par_etablissement: false,
          formations: [{ ...formation("m", "Université", 30), espace: "mm" }] },
      ],
    }
    render(<FormationsBlocs formations={f} />)
    expect(screen.getByRole("heading", { name: "Parcoursup" })).toBeTruthy()
    expect(screen.getByRole("heading", { name: "MonMaster" })).toBeTruthy()
  })
})

describe("tableau triable (R3) et groupement (R4)", () => {
  const sept = [30, null, 55, 12, 80, 41, 66].map((v, k) => formation(`f${k}`, `Lycée ${k % 3}`, v))
  const bloc: Bloc = { plateforme: "parcoursup", forme: "tableau", groupe_par_etablissement: false, formations: sept }

  it("trier : numérique dans les deux sens, valeurs manquantes en bas", () => {
    expect(trier(sept, { champ: "taux_acces", sens: "desc" }).map((f) => f.id)).toEqual(["f4", "f6", "f2", "f5", "f0", "f3", "f1"])
    expect(trier(sept, { champ: "taux_acces", sens: "asc" }).map((f) => f.id)).toEqual(["f3", "f0", "f5", "f2", "f6", "f4", "f1"])
  })

  it("un clic trie et pose aria-sort ; un second clic inverse", () => {
    render(<FormationsBlocs formations={{ blocs: [bloc], tableaux_remplaces: [] }} />)
    const bouton = screen.getByRole("button", { name: /Taux d'accès/ })
    const th = bouton.closest("th")!
    expect(th.getAttribute("aria-sort")).toBe("none")
    fireEvent.click(bouton)
    expect(th.getAttribute("aria-sort")).toBe("descending")
    const premiere = () => within(screen.getAllByRole("row")[1]).getByText(/BTS SIO/).textContent
    expect(premiere()).toBe("BTS SIO f4")
    fireEvent.click(bouton)
    expect(th.getAttribute("aria-sort")).toBe("ascending")
    expect(premiere()).toBe("BTS SIO f3")
  })

  it("20 formations et plus : groupées par établissement, 10 visibles, puis « Voir les N autres »", () => {
    const vingt = Array.from({ length: 22 }, (_, k) => formation(`g${k}`, `Lycée ${String.fromCharCode(65 + (k % 4))}`, k))
    render(<FormationsBlocs formations={{ blocs: [{ ...bloc, formations: vingt, groupe_par_etablissement: true }], tableaux_remplaces: [] }} />)
    expect(screen.getAllByText(/^BTS SIO g/)).toHaveLength(10)
    expect(screen.getAllByRole("columnheader", { name: /^Lycée [A-D]$/ }).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole("button", { name: "Voir les 12 autres formations" }))
    expect(screen.getAllByText(/^BTS SIO g/)).toHaveLength(22)
  })
})

// ── Vérifié ────────────────────────────────────────────────────────────────────────────────
describe("ligne « Vérifié » (5.2)", () => {
  it("libellés : fiches, sinon pages, sinon recherches, sinon rien", () => {
    const v = { etapes: [], chiffres_verifies: 0, fiches: 0, pages_procedure: 0, ouvrir: false }
    expect(libelleVerifie({ ...v, fiches: 5 })).toBe("Vérifié sur 5 fiches officielles")
    expect(libelleVerifie({ ...v, fiches: 1 })).toBe("Vérifié sur 1 fiche officielle")
    expect(libelleVerifie({ ...v, pages_procedure: 2 })).toBe("Vérifié sur 2 pages officielles")
    expect(libelleVerifie({ ...v, etapes: [{ n: 1, outil: "x", texte: "y" }] })).toBe("1 recherche faite")
    expect(libelleVerifie(v)).toBeNull()
  })

  it("repliée par défaut, dépliée au clic, avec l'étape en erreur dite comme telle (F-R10 réel)", () => {
    render(<VerifieLigne verification={tour("F-R10").verification} />)
    const bouton = screen.getByRole("button", { name: /Vérifié sur/ })
    expect(bouton.getAttribute("aria-expanded")).toBe("false")
    fireEvent.click(bouton)
    expect(bouton.getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByText(/recherche refusée, je la reformule/i)).toBeTruthy()
  })

  it("ouverte d'office sur une absence affirmée (R6, G5-08.2 réel)", () => {
    const v = tour("G5-08", 2).verification
    expect(v.ouvrir).toBe(true)
    render(<VerifieLigne verification={v} />)
    expect(screen.getByRole("button", { name: /Vérifié sur/ }).getAttribute("aria-expanded")).toBe("true")
  })
})

// ── Message : R7 et a11y ───────────────────────────────────────────────────────────────────
describe("Message avec formations", () => {
  it("R7 (F-HSAN-02 réel) : le tableau écrit par le modèle disparaît, le bloc prend sa place", () => {
    const m = message("F-HSAN-02")
    expect(m.formations?.tableaux_remplaces).toEqual([0])
    const { container } = render(<Message message={m} />)
    const bloc = container.querySelector('[data-testid="formations"]')!
    expect(bloc).not.toBeNull()
    expect(container.querySelectorAll("table")).toHaveLength(bloc.querySelectorAll("table").length)
    const texte = container.textContent ?? ""
    expect(texte.indexOf(m.content.split("\n")[0].slice(0, 30))).toBeLessThan(texte.indexOf(bloc.textContent!.slice(0, 20)))
  })

  it("sans tableau désigné : le bloc suit le texte ; pas de « Vérifié » hors absence (ordre 2026-10-02-1541)", () => {
    const { container } = render(<Message message={message("F-R16")} />)
    const enfants = [...container.querySelectorAll('[data-testid="formations"], [data-testid="verifie"]')]
    expect(enfants.map((e) => e.getAttribute("data-testid"))).toEqual(["formations"])
  })

  it("R6 : une réponse qui affirme une absence garde « Vérifié », ouvert d'office, après le bloc", () => {
    const m = message("F-R16")
    const { container } = render(<Message message={{ ...m, verification: { ...m.verification!, ouvrir: true } }} />)
    const enfants = [...container.querySelectorAll('[data-testid="formations"], [data-testid="verifie"]')]
    expect(enfants.map((e) => e.getAttribute("data-testid"))).toEqual(["formations", "verifie"])
    expect(screen.getByRole("button", { name: /^Vérifié sur/ }).getAttribute("aria-expanded")).toBe("true")
  })

  it("un message d'avant le lot (sans formations) se rend comme avant", () => {
    const ancien: MessageData = { ...message("F-R16"), formations: undefined, verification: undefined }
    const { container } = render(<Message message={ancien} />)
    expect(container.querySelector('[data-testid="formations"]')).toBeNull()
    expect(container.querySelector('[data-testid="verifie"]')).toBeNull()
  })

  it.each([["F-HSAN-21", 0], ["F-R16", 0], ["G5-08", 1], ["F-HSAN-02", 0]])(
    "a11y : aucune violation axe (%s.%s)",
    async (id, turn) => {
      const { container } = render(<Message message={message(id, turn)} />)
      expect(await axe(container)).toHaveNoViolations()
    },
    20_000,      // axe sur un tableau de 13 lignes : 7,4 s mesurées le 01/10 en jsdom
  )
})
