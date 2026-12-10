/**
 * M1 sur la fiche du site (ordre 2026-12-05-1405) : la fiche affiche, mot pour mot, les phrases que le moteur fabrique
 * (OrientIA `src/v2/insertion_m1.py`, `GET /v2/fiches`, #390 7fd16ec2, en prod le 05/12), celles que Claire reçoit.
 *
 * Données : réponses réelles de la route de prod, sans appel de modèle.
 *   - `fiches_m1_prod_2026-12-05.json` : les 4 fiches témoins après la mise en prod du moteur (ref/m1-prod-2026-12-05/apres.json) ;
 *   - `fiches_m1_prod_2026-12-05_avant.json` : les mêmes, lues avant (moteur sans M1), pour le repli ;
 *   - `fiches_m1_limites_2026-12-05.json` : 7 cas limites relevés le 05/12 (sous le seuil, personne ne poursuit, deux
 *     promotions, « 1 954 », « 1 sur 29 poursuit », BUT sans aucune donnée, apprentissage sans note).
 *
 *   - `fiches_m1_bts_contrat_2026-12-10.json` (M1 BTS, ordre 2026-12-10-1755) : 5 fiches de BTS relevées sur la prod le
 *     10/12, plus les phrases du contrat de la PR moteur #394 et des sorties réelles de son code (ref/m1-bts-site-2026-12-10,
 *     `fixtures_contrat.py`) ; une, deux et trois séries. À remplacer par un relevé de prod après la mise en prod du moteur.
 *
 * Leviers (règle 9) : `phrase_recomposee` (le site refait la phrase à partir du taux), `series_suivantes_ignorees`
 * (seule la première série d'un BTS), `apprentissage_ignore`.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { Fiche as VueFiche } from "@/components/clairiere/fiche/Fiche"
import { FichesReponseSchema, type Fiche } from "@/lib/api/fiches-schemas"
import type { FormationBloc } from "@/lib/api/forme-schemas"

import { faits as faitsCarte } from "./cartes"
import { __sabotage, admission, apres, autresPhrasesInsertion, morceaux, phrasesApprentissage, phrasesInsertion } from "./fiche"

const lire = (nom: string) =>
  FichesReponseSchema.parse(JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__", nom), "utf8"))).fiches
const APRES = lire("fiches_m1_prod_2026-12-05.json")
const AVANT = lire("fiches_m1_prod_2026-12-05_avant.json")
const LIMITES = lire("fiches_m1_limites_2026-12-05.json")
const BTS = lire("fiches_m1_bts_contrat_2026-12-10.json")
const TOUTES = [...APRES, ...LIMITES]
const par = (id: string) => TOUTES.find((f) => f.id === id)!
const bts = (id: string) => BTS.find((f) => f.id === id)!

type Serie = { phrase: string; precision: string | null; perimetre: string | null }
type Brut = { insertion?: { dispositif?: string; phrases?: Serie; autres_phrases?: Serie[] }; apprentissage_phrases?: { phrase: string; note: string | null } }
const brut = (f: Fiche) => f as unknown as Brut

/** Ce que l'élève lit dans une section de la fiche rendue : le texte de chaque paragraphe et petit texte, dans l'ordre. */
function textesRendus(f: Fiche, section: "insertion" | "apprentissage", vue: "ordi" | "tel" = "tel"): string[] {
  const { container } = render(
    <VueFiche vue={vue} entree={{ id: f.id, instantane: {} as never }} etat={{ statut: "ok", fiche: f }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />,
  )
  // Toutes les séries de la section, dans l'ordre de la page (M1 BTS : une par bloc `.f-phrases`).
  const els = container.querySelectorAll(section === "insertion" ? '[data-section="insertion"] .f-phrases' : '[data-bloc="apprentissage"]')
  return [...els].flatMap((el) => [...el.querySelectorAll("p, small")].map((x) => x.textContent ?? ""))
}

/** Écarts entre ce que le moteur a écrit et ce que la fiche affiche, à l'octet ; vide = la garde tient. */
function ecarts(fiches: Fiche[]): string[] {
  const out: string[] = []
  for (const f of fiches) {
    const m = brut(f).insertion?.phrases
    if (m) {
      const series = [m, ...(brut(f).insertion?.autres_phrases ?? [])]
      const attendu = series.flatMap((s) => [s.phrase, s.precision, s.perimetre]).filter((x): x is string => !!x)
      const vu = textesRendus(f, "insertion")
      if (JSON.stringify(vu) !== JSON.stringify(attendu)) out.push(`${f.id} insertion : ${JSON.stringify(vu)}`)
    }
    const a = brut(f).apprentissage_phrases
    if (a) {
      const attendu = [a.phrase, a.note].filter((x): x is string => !!x)
      const vu = textesRendus(f, "apprentissage")
      if (JSON.stringify(vu) !== JSON.stringify(attendu)) out.push(`${f.id} apprentissage : ${JSON.stringify(vu)}`)
    }
    cleanup()
  }
  return out
}

afterEach(() => {
  __sabotage(null)
  cleanup()
})

describe("M1, garde : la fiche affiche la phrase du moteur à l'octet", () => {
  it("les relevés portent bien des phrases (une garde sur zéro phrase ne prouverait rien)", () => {
    expect(APRES.map((f) => f.id)).toEqual(["psup:2032", "mm:1801081AVB4N", "psup_app:46220", "mm:1402045MUZX6"])
    expect(TOUTES.filter((f) => brut(f).insertion?.phrases).length).toBe(8)
    expect(TOUTES.filter((f) => brut(f).apprentissage_phrases).length).toBe(2)
  })

  it("4 fiches témoins de prod et 7 cas limites : 0 écart", () => {
    expect(ecarts(TOUTES)).toEqual([])
  })

  it("témoin : le site qui refait la phrase à partir du taux (levier phrase_recomposee) fait rougir la garde", () => {
    __sabotage("phrase_recomposee")
    const e = ecarts(APRES)
    expect(e.length).toBe(2) // psup:2032 et mm:1801081AVB4N ont un taux ; « tous poursuivent » n'en a pas
    expect(e[0]).toContain("59 % en emploi 12 mois après.")
  })

  it("témoin : la phrase de l'apprentissage absente (levier apprentissage_ignore) fait rougir la garde", () => {
    __sabotage("apprentissage_ignore")
    expect(ecarts(TOUTES).filter((x) => x.includes("apprentissage"))).toHaveLength(2)
  })

  it("les morceaux recollés redonnent la phrase reçue, sur toutes les chaînes des relevés", () => {
    const chaines = TOUTES.flatMap((f) => {
      const m = brut(f).insertion?.phrases
      const a = brut(f).apprentissage_phrases
      return [m?.phrase, m?.precision, m?.perimetre, a?.phrase, a?.note].filter((x): x is string => !!x)
    })
    expect(chaines.length).toBe(25)
    for (const c of chaines) expect(morceaux(c).map((m) => m.texte).join("")).toBe(c)
  })

  it("un nombre et son unité, ou un rapport, restent d'un tenant (« 59 % », « 1 954 », « 2 sur 32 »), sans toucher à l'espace du moteur", () => {
    expect(morceaux("59 % de ceux qui arrêtent leurs études sont en emploi ; 7 sur 10 poursuivent.").filter((m) => m.lie).map((m) => m.texte)).toEqual(["59 %", "emploi ;", "7 sur 10"])
    // « : » ne commence jamais une ligne (note de l'apprentissage, 05/12 : « en 2025 » / « : le contrat » à l'ordinateur).
    expect(morceaux(phrasesApprentissage(par("psup_app:46220"))!.note!).filter((m) => m.lie).map((m) => m.texte)).toEqual(["2025 :"])
    expect(morceaux(phrasesInsertion(par("mm:1801081AVB4N"))!.phrase).filter((m) => m.lie).map((m) => m.texte)).toEqual(["40 %", "emploi ;", "2 sur 32"])
    const p = phrasesInsertion(par("psup:10326"))!.precision!
    expect(p).toContain("sur 1 954 diplômés") // espace ordinaire, celle du moteur (son vérificateur lit l'insécable comme 954)
    expect(morceaux(p).filter((m) => m.lie).map((m) => m.texte)).toEqual(["1 954", "suivis :"])
  })
})

describe("M1, insertion : la phrase, puis précision et périmètre en petit ; plus aucune tuile InserSup", () => {
  it("Théo (psup:2032) : les trois chaînes, et plus de « 59 % en emploi 12 mois après »", () => {
    const f = par("psup:2032")
    const a = apres(f)
    expect(a.faits).toEqual([])
    expect(a.vide).toBeNull()
    expect(a.autres).toEqual([])
    expect(a.phrases).toEqual({
      phrase: "59 % de ceux qui arrêtent leurs études sont en emploi ; 7 sur 10 poursuivent.",
      precision: "Un an après le diplôme, sur 141 diplômés suivis : 44 ont arrêté leurs études, dont 26 ont un emploi salarié en France.",
      perimetre: "Chiffres de toute l'université Claude Bernard - Lyon 1, tous sites confondus.",
    })
    const { container } = render(<VueFiche vue="ordi" entree={{ id: f.id, instantane: {} as never }} etat={{ statut: "ok", fiche: f }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />)
    expect(container.textContent).not.toContain("en emploi 12 mois après")
    expect(container.querySelector('[data-section="insertion"] .fait')).toBeNull()
  })

  it("aucun taux d'emploi seul sur une fiche InserSup qui porte ses phrases (8 fiches)", () => {
    for (const f of TOUTES.filter((x) => brut(x).insertion?.phrases)) {
      const { container } = render(<VueFiche vue="tel" entree={{ id: f.id, instantane: {} as never }} etat={{ statut: "ok", fiche: f }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />)
      expect(container.textContent, f.id).not.toMatch(/en emploi 12 mois après|entrés dans la vie active|ont poursuivi leurs études/)
      cleanup()
    }
  })

  it("cas rares, rendus tels quels : tous poursuivent (sans précision), sous le seuil (sans précision), personne ne poursuit", () => {
    expect(textesRendus(par("mm:1402045MUZX6"), "insertion")).toEqual([
      "Tous les diplômés suivis poursuivent leurs études : il n'y a donc pas de taux d'emploi.",
      "Chiffres du master Études politiques de l'université Paris Nanterre, toutes spécialités confondues.",
    ])
    cleanup()
    expect(textesRendus(par("mm:1005301NRFK4"), "insertion")).toEqual([
      "Taux d'emploi non publié : seuls 13 diplômés ont arrêté leurs études.",
      "Chiffres du master Philosophie de l'École des hautes études en sciences sociales, toutes spécialités confondues, promotions 2023 et 2024 réunies.",
    ])
    cleanup()
    expect(textesRendus(par("mm:1201125WYBIH"), "insertion")[0]).toBe("75 % des diplômés sont en emploi ; aucun ne poursuit ses études.")
  })

  it("aucune donnée : la phrase du site, inchangée (« Pas encore de chiffres d'insertion pour ce BUT. »)", () => {
    expect(apres(par("psup:10011"))).toEqual({ titre: "APRÈS LE BUT", phrases: null, autres: [], faits: [], vide: "Pas encore de chiffres d'insertion pour ce BUT." })
  })

  it("InserJeunes, moteur d'avant M1 BTS (relevé du 05/12, sans phrases) : les tuiles restent telles quelles", () => {
    expect(apres(par("psup_app:46220"))).toEqual({
      titre: "APRÈS LE BTS",
      phrases: null,
      autres: [],
      faits: [
        { valeur: "50 %", libelle: "en emploi 12 mois après" },
        { valeur: "46 %", libelle: "poursuivent leurs études" },
      ],
      vide: null,
    })
  })
})

describe("M1, repli : moteur sans les champs neufs, la fiche d'aujourd'hui", () => {
  it("les 4 fiches lues avant la mise en prod du moteur : aucune phrase, les tuiles d'avant", () => {
    expect(AVANT.some((f) => brut(f).insertion?.phrases || brut(f).apprentissage_phrases)).toBe(false)
    const theo = AVANT.find((f) => f.id === "psup:2032")!
    expect(apres(theo)).toEqual({
      titre: "APRÈS LE BUT",
      phrases: null,
      autres: [],
      faits: [
        { valeur: "59 %", libelle: "en emploi 12 mois après" },
        { valeur: "97", libelle: "ont poursuivi leurs études" },
        { valeur: "44", libelle: "entrés dans la vie active" },
      ],
      vide: null,
    })
    expect(admission(AVANT.find((f) => f.id === "psup_app:46220")!)!.apprentissage).toBeNull()
  })

  it("les 4 fiches d'avant se rendent sans erreur, au téléphone et à l'ordinateur", () => {
    for (const f of AVANT)
      for (const vue of ["tel", "ordi"] as const) {
        const { container } = render(<VueFiche vue={vue} entree={{ id: f.id, instantane: {} as never }} etat={{ statut: "ok", fiche: f }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />)
        expect(container.querySelector(".fiche, [class*='fiche']"), `${f.id} ${vue}`).not.toBeNull()
        cleanup()
      }
  })

  it("champs mal formés (phrase vide, mauvais type) : repli sur les tuiles, pas de page cassée", () => {
    const f = par("psup:2032") as unknown as Record<string, unknown> & { insertion: Record<string, unknown> }
    for (const phrases of [{ cas: "courant", phrase: "" }, { phrase: 59 }, "59 %", null]) {
      const g = { ...f, insertion: { ...f.insertion, phrases } } as unknown as Fiche
      expect(phrasesInsertion(g)).toBeNull()
      expect(apres(g).faits.map((x) => x.libelle)).toEqual(["en emploi 12 mois après", "ont poursuivi leurs études", "entrés dans la vie active"])
    }
    const b = { ...(par("psup_app:46220") as object), apprentissage_phrases: { phrase: 94 } } as unknown as Fiche
    expect(phrasesApprentissage(b)).toBeNull()
  })
})

describe("M1 BTS (InserJeunes) : les phrases du moteur à l'octet, une ou plusieurs séries, à la place des tuiles", () => {
  it("les relevés portent des phrases InserJeunes et des séries suivantes (une garde sur zéro ne prouverait rien)", () => {
    expect(BTS.map((f) => f.id)).toEqual(["psup_app:46220", "psup:10270", "psup:10167", "psup:10392", "psup_app:13774"])
    expect(BTS.every((f) => brut(f).insertion?.dispositif === "InserJeunes" && brut(f).insertion?.phrases)).toBe(true)
    expect(BTS.map((f) => 1 + (brut(f).insertion?.autres_phrases?.length ?? 0))).toEqual([1, 2, 1, 3, 2])
  })

  it("5 fiches de BTS (1, 2 et 3 séries) : 0 écart", () => {
    expect(ecarts(BTS)).toEqual([])
  })

  it("témoin : le site qui refait la phrase à partir des tuiles (levier phrase_recomposee) fait rougir la garde sur les 5", () => {
    __sabotage("phrase_recomposee")
    const e = ecarts(BTS)
    expect(e.length).toBe(5)
    expect(e[0]).toContain("50\u00a0% en emploi 12 mois après.") // pctTexte : espace insécable
    expect(e[1]).toContain("84\u00a0% poursuivent leurs études.")
  })

  it("témoin : la première série seule (levier series_suivantes_ignorees) fait rougir la garde sur les 3 fiches à plusieurs séries", () => {
    __sabotage("series_suivantes_ignorees")
    expect(ecarts(BTS).map((x) => x.split(" ")[0])).toEqual(["psup:10270", "psup:10392", "psup_app:13774"])
  })

  it("Castres (psup:10270) : deux blocs dans l'ordre du moteur, aucune tuile, aucun titre neuf", () => {
    const f = bts("psup:10270")
    const { container } = render(<VueFiche vue="tel" entree={{ id: f.id, instantane: {} as never }} etat={{ statut: "ok", fiche: f }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />)
    const section = container.querySelector('[data-section="insertion"]')!
    expect([...section.querySelectorAll(".f-phrases")].map((x) => x.getAttribute("data-serie"))).toEqual(["1", "2"])
    expect(section.querySelectorAll("h4").length).toBe(1)
    expect(section.querySelector(".fait")).toBeNull()
    expect(textesRendus(f, "insertion")).toEqual([
      "Taux d'emploi non publié ; 84 % poursuivent leurs études.",
      "Poursuivre compte aussi ceux qui redoublent.",
      "Première des deux séries de chiffres publiées pour ce BTS, promotions 2023 et 2024 réunies, diplômés ou non.",
      "94 % de ceux qui arrêtent leurs études sont en emploi ; 69 % poursuivent.",
      "Un an après la sortie, emploi salarié en France. Poursuivre compte aussi ceux qui redoublent.",
      "Deuxième des deux séries de chiffres publiées pour ce BTS, promotions 2023 et 2024 réunies, diplômés ou non.",
    ])
  })

  it("Amiens (psup:10167) : une ligne de rang 1 sans chiffre aujourd'hui, la phrase de l'option B demain", () => {
    expect(apres(bts("psup:10167"))).toEqual({
      titre: "APRÈS LE BTS",
      phrases: { phrase: "Taux d'emploi non publié ; 46 % poursuivent leurs études.", precision: "Poursuivre compte aussi ceux qui redoublent.", perimetre: "Chiffres de l'option B, promotions 2023 et 2024 réunies, diplômés ou non." },
      autres: [],
      faits: [],
      vide: null,
    })
  })

  it("les morceaux recollés redonnent les chaînes reçues, toutes séries comprises", () => {
    const chaines = BTS.flatMap((f) => [brut(f).insertion!.phrases!, ...(brut(f).insertion!.autres_phrases ?? [])].flatMap((s) => [s.phrase, s.precision, s.perimetre])).filter((x): x is string => !!x)
    expect(chaines.length).toBe(27)
    for (const c of chaines) expect(morceaux(c).map((m) => m.texte).join("")).toBe(c)
  })

  it("repli : autres_phrases mal formé (élément sans phrase, mauvais type, liste vide) : séries suivantes ignorées, la première reste", () => {
    const f = bts("psup:10270") as unknown as Record<string, unknown> & { insertion: Record<string, unknown> }
    const bonne = (f.insertion.autres_phrases as unknown[])[0]
    for (const autres_phrases of [[bonne, { cas: "x", phrase: "" }], [{ phrase: 94 }], "94 %", null, {}]) {
      const g = { ...f, insertion: { ...f.insertion, autres_phrases } } as unknown as Fiche
      expect(autresPhrasesInsertion(g)).toEqual([])
      expect(apres(g).phrases!.phrase).toBe("Taux d'emploi non publié ; 84 % poursuivent leurs études.")
      const { container } = render(<VueFiche vue="tel" entree={{ id: f.id as string, instantane: {} as never }} etat={{ statut: "ok", fiche: g }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />)
      expect(container.querySelectorAll('[data-section="insertion"] .f-phrases').length).toBe(1)
      cleanup()
    }
  })

  it("repli : phrases mal formé sur un BTS : les tuiles d'avant, autres_phrases ignoré", () => {
    const f = bts("psup:10270") as unknown as Record<string, unknown> & { insertion: Record<string, unknown> }
    const g = { ...f, insertion: { ...f.insertion, phrases: { phrase: 84 } } } as unknown as Fiche
    expect(apres(g)).toEqual({ titre: "APRÈS LE BTS", phrases: null, autres: [], faits: [{ valeur: "84\u00a0%", libelle: "poursuivent leurs études" }], vide: null })
  })
})

describe("M1, apprentissage : dans le bloc ADMISSION, sous les places", () => {
  it("Yanis (psup_app:46220) : « 20 places », puis la phrase, puis la note", () => {
    const a = admission(par("psup_app:46220"))!
    expect(a.detail).toBe("20 places")
    expect(a.apprentissage).toEqual({
      phrase: "94 candidats en recherche d'entreprise : en apprentissage, on n'est admis qu'une fois le contrat signé.",
      note: "0 proposition d'admission enregistrée sur Parcoursup en 2025 : le contrat signé doit y être saisi, et cette saisie est parfois incomplète.",
    })
    const { container } = render(<VueFiche vue="tel" entree={{ id: "psup_app:46220", instantane: {} as never }} etat={{ statut: "ok", fiche: par("psup_app:46220") }} sauvegardee={false} basculer={() => {}} fermer={() => {}} />)
    const bloc = container.querySelector('[data-bloc="apprentissage"]')!
    expect(bloc.closest(".f-section")!.querySelector("h4")!.textContent).toBe("ADMISSION 2025")
  })

  it("sans note (des propositions existent) : la phrase seule", () => {
    expect(admission(par("psup_app:10010"))!.apprentissage).toEqual({
      phrase: "181 candidats en recherche d'entreprise : en apprentissage, on n'est admis qu'une fois le contrat signé.",
      note: null,
    })
  })

  it("ni places ni taux, mais la phrase : le bloc ADMISSION existe quand même", () => {
    const f = par("psup_app:46220")
    const g = { ...f, rubriques: { ...f.rubriques, places: undefined, taux_acces: undefined } } as Fiche
    expect(admission(g)!.apprentissage!.phrase).toContain("94 candidats")
  })
})

describe("Cartes de formation : jamais de taux d'emploi (M1, « nulle part sur les cartes »)", () => {
  it("une formation dont la trame porterait un taux d'emploi : la carte ne montre que places, candidats, taux d'accès", () => {
    const c = (champ: string, valeur: number) => ({ champ, valeur, unite: "", session: "2025", source: null })
    const f = { chiffres: [c("places", 72), c("taux_emploi_salarie_fr_12m", 59), c("taux_emploi_12m", 50), c("taux_acces", 34)] } as unknown as FormationBloc
    expect(faitsCarte(f).map((x) => x.champ)).toEqual(["places", "taux_acces"])
  })
})
