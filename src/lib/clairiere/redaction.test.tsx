/**
 * Étape « redaction » du moteur (contrat moteur-site des phrases d'attente, points 4 et 5 ; ordre 2026-12-02-0910, ajout de Jarvis) :
 * elle cède sa place à l'étape suivante, il n'y en a jamais deux à l'écran, elle n'est jamais cochée. Les vecteurs sont ceux du
 * contrat, trames de trois vrais tours (__fixtures__/trames-redaction, commit moteur 3d932146) ; le moteur d'aujourd'hui, sans
 * rédaction, ne change rien.
 */
import { render } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it } from "vitest"

import { Etapes, type EtapeAffichee } from "@/components/clairiere/conversation/VueConversation"
import { StreamEventSchema } from "@/lib/api/schemas"

import ERREUR_PUIS from "./__fixtures__/trames-redaction/erreur-puis-redaction.json"
import OUTIL_APRES from "./__fixtures__/trames-redaction/outil-apres-redaction.json"
import RECHERCHE_VIDE from "./__fixtures__/trames-redaction/recherche-vide.json"
import { cedeSaPlace, etapesMontrees, RythmeEtapes } from "./rythme-etapes"

const REDIGE = "Je mets tout ça au clair pour toi"

/** Rejoue des trames comme tours-context.tsx (`jouer`), horloge à la main ; rend chaque écran posé et la liste finale. */
function rejouer(trames: unknown[], cede: boolean) {
  let t = 0
  const minuteries: { a: number; f: () => void }[] = []
  const ecrans: EtapeAffichee[][] = []
  const r: RythmeEtapes<EtapeAffichee> = new RythmeEtapes<EtapeAffichee>({
    pas: 1500,
    pasPresse: 240,
    ...(cede ? { cede: cedeSaPlace } : {}),
    poser: () => ecrans.push(r.visibles.map((e) => ({ ...e }))),
    maintenant: () => t,
    minuterie: (f, ms) => (minuteries.push({ a: t + ms, f }), minuteries.length),
    annuler: () => {},
  })
  const avancer = (ms: number) => {
    const fin = t + ms
    for (;;) {
      minuteries.sort((a, b) => a.a - b.a)
      const m = minuteries[0]
      if (!m || m.a > fin) break
      minuteries.shift()
      t = m.a
      m.f()
    }
    t = fin
  }
  for (const brut of trames) {
    const e = StreamEventSchema.parse(brut)
    if (e.type === "etape") r.ajouter({ n: e.n ?? r.recues.length + 1, texte: e.texte, fin: null, ...(e.outil ? { outil: e.outil } : {}) })
    else if (e.type === "etape_fin" && typeof e.n === "number") r.finir(e.n, e.texte || null)
    avancer(700)
  }
  avancer(10_000)
  return { ecrans, finale: r.visibles }
}

const textes = (l: EtapeAffichee[]) => l.map((e) => e.texte)
const sansRedaction = (trames: { type: string; outil?: string }[]) => trames.filter((x) => x.outil !== "redaction")

const VECTEURS = [OUTIL_APRES, ERREUR_PUIS, RECHERCHE_VIDE]

/** Pour chaque écran posé : au plus une rédaction, et seulement comme dernière ligne (donc jamais cochée, jamais suivie d'un outil). */
function jamaisDeuxNiCochee(ecrans: EtapeAffichee[][]) {
  expect(ecrans.length).toBeGreaterThan(0)
  for (const brut of ecrans) {
    const vu = etapesMontrees(brut, true)
    const rangs = vu.map((e, i) => (cedeSaPlace(e) ? i : -1)).filter((i) => i >= 0)
    expect(rangs.length).toBeLessThanOrEqual(1)
    for (const i of rangs) expect(i).toBe(vu.length - 1)
  }
}

describe("Étape de rédaction, vecteurs du contrat (trois vrais tours)", () => {
  it("les vecteurs passent le schéma des trames tels quels (une preuve sur zéro trame ne prouve rien)", () => {
    expect(VECTEURS.map((v) => v.length)).toEqual([11, 4, 18])
    for (const t of VECTEURS.flat()) expect(StreamEventSchema.safeParse(t).success).toBe(true)
    expect(VECTEURS.flat().filter((t) => t.type === "etape" && t.outil === "redaction")).toHaveLength(9)
  })

  it("le modèle rappelle un outil après chaque rédaction : elle cède sa ligne, jamais deux, jamais cochée", () => {
    const { ecrans, finale } = rejouer(OUTIL_APRES, true)
    jamaisDeuxNiCochee(ecrans)
    const outils = ["Je cherche des BUT qui peuvent te correspondre", "Je regarde d'autres possibilités", "Je regarde cette formation de près", "J'en regarde une autre"]
    expect(textes(etapesMontrees(finale, true))).toEqual([...outils, REDIGE])
    expect(textes(etapesMontrees(finale, false))).toEqual(outils)
    expect(finale.map((e) => e.fin)).toEqual(["1 formation trouvée", "4 formations trouvées", "C'est lu, je continue", "C'est lu, je continue", null])
  })

  it("une erreur d'outil masquée, puis la rédaction : elle cède à l'étape suivante, puis reste la ligne en cours", () => {
    const { ecrans, finale } = rejouer(ERREUR_PUIS, true)
    jamaisDeuxNiCochee(ecrans)
    // Le tour commence par la rédaction (l'outil en erreur n'a rien émis, contrat point 3). Arrivée avant le premier pas, elle
    // est remplacée dans la file par l'étape suivante : elle n'est jamais montrée, la première ligne vue est l'outil.
    expect(textes(ecrans[0])).toEqual(["Je regarde ce que tu peux faire après cette licence"])
    expect(textes(etapesMontrees(finale, true))).toEqual(["Je regarde ce que tu peux faire après cette licence", REDIGE])
    expect(textes(etapesMontrees(finale, false))).toEqual(["Je regarde ce que tu peux faire après cette licence"])
    expect(finale[0].fin).toBe("21 masters possibles")
  })

  it("recherches vides et profil à fin vide : chaque rédaction cède, la fin vide ne s'affiche pas", () => {
    const { ecrans, finale } = rejouer(RECHERCHE_VIDE, true)
    jamaisDeuxNiCochee(ecrans)
    const vu = etapesMontrees(finale, false)
    expect(vu.map((e) => e.n)).toEqual([1, 2, 3, 5, 6, 8, 10])
    expect(vu.find((e) => e.n === 8)).toMatchObject({ texte: "Je retiens ce que tu m'as dit", fin: null })
    expect(vu[0].fin).toBe("Rien de ce côté-là, je regarde autrement")
  })

  it("le moteur d'aujourd'hui, sans rédaction : exactement l'affichage d'avant", () => {
    for (const v of VECTEURS) {
      const avec = rejouer(sansRedaction(v), true)
      const avant = rejouer(sansRedaction(v), false)
      expect(avec.ecrans).toEqual(avant.ecrans)
      expect(etapesMontrees(avec.finale, false)).toEqual(avant.finale)
    }
  })

  it("témoin : sans la règle, la rédaction reste une ligne cochée avant l'outil suivant", () => {
    const { finale } = rejouer(OUTIL_APRES, false)
    expect(textes(finale).filter((t) => t === REDIGE)).toHaveLength(3)
    expect(textes(finale)[1]).toBe(REDIGE)
  })

  it("à l'écran : la rédaction en cours n'a pas de coche ; tour fini, elle n'est plus là", () => {
    const { finale } = rejouer(OUTIL_APRES, true)
    const enCours = render(createElement(Etapes, { etapes: finale, enCours: true }))
    expect(enCours.container.querySelector(".etape.cours")?.textContent).toBe(REDIGE)
    expect([...enCours.container.querySelectorAll(".etape.faite")].map((e) => e.textContent).join(" ")).not.toContain(REDIGE)
    const fini = render(createElement(Etapes, { etapes: finale, enCours: false }))
    expect(fini.container.textContent).not.toContain(REDIGE)
    expect(fini.container.querySelectorAll(".etape.faite")).toHaveLength(4)
  })
})
