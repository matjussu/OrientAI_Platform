/**
 * Étape « redaction » du moteur (contrat moteur-site des phrases d'attente, points 4 et 5 ; ordre 2026-12-02-0910, ajout de Jarvis) :
 * elle cède sa place à l'étape suivante, il n'y en a jamais deux à l'écran, elle n'est jamais cochée. Les vecteurs sont ceux du
 * contrat (__fixtures__/trames-redaction, commit moteur 78fb7d59) ; le moteur d'aujourd'hui, sans rédaction, ne change rien.
 */
import { render } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it } from "vitest"

import { Etapes, type EtapeAffichee } from "@/components/clairiere/conversation/VueConversation"
import { StreamEventSchema } from "@/lib/api/schemas"

import OUTIL_APRES from "./__fixtures__/trames-redaction/outil-apres-redaction.json"
import REDACTION from "./__fixtures__/trames-redaction/redaction.json"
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

describe("Étape de rédaction, vecteurs du contrat", () => {
  it("les vecteurs passent le schéma des trames tels quels (une preuve sur zéro trame ne prouve rien)", () => {
    expect(OUTIL_APRES.length).toBe(6)
    expect(REDACTION.length).toBe(3)
    for (const t of [...OUTIL_APRES, ...REDACTION]) expect(StreamEventSchema.safeParse(t).success).toBe(true)
    expect([...OUTIL_APRES, ...REDACTION].filter((t) => t.type === "etape" && t.outil === "redaction")).toHaveLength(3)
  })

  it("le modèle rappelle un outil : la rédaction cède sa ligne, jamais deux à l'écran, jamais suivie d'un outil", () => {
    const { ecrans, finale } = rejouer(OUTIL_APRES, true)
    for (const brut of ecrans) {
      const vu = etapesMontrees(brut, true)
      const redactions = vu.map((e, i) => [e, i] as const).filter(([e]) => cedeSaPlace(e))
      expect(redactions.length).toBeLessThanOrEqual(1)
      for (const [, i] of redactions) expect(i).toBe(vu.length - 1)
    }
    // Pendant le tour : la dernière rédaction est la ligne en cours.
    expect(textes(etapesMontrees(finale, true))).toEqual(["Je cherche des BUT près de Lyon", "Je retrouve la formation dont tu parles", REDIGE])
    // Une fois la réponse là : aucune rédaction, donc aucune cochée.
    expect(textes(etapesMontrees(finale, false))).toEqual(["Je cherche des BUT près de Lyon", "Je retrouve la formation dont tu parles"])
    expect(finale.map((e) => e.fin)).toEqual(["24 formations trouvées", "10 formations possibles, je prends la bonne", null])
  })

  it("le modèle rédige : la rédaction reste la ligne en cours jusqu'à la réponse, puis part", () => {
    const { finale } = rejouer(REDACTION, true)
    expect(textes(etapesMontrees(finale, true))).toEqual(["Je regarde ce que tu peux faire après cette licence", REDIGE])
    expect(textes(etapesMontrees(finale, false))).toEqual(["Je regarde ce que tu peux faire après cette licence"])
  })

  it("le moteur d'aujourd'hui, sans rédaction : exactement l'affichage d'avant", () => {
    for (const v of [OUTIL_APRES, REDACTION]) {
      const avec = rejouer(sansRedaction(v), true)
      const avant = rejouer(sansRedaction(v), false)
      expect(avec.ecrans).toEqual(avant.ecrans)
      expect(etapesMontrees(avec.finale, false)).toEqual(avant.finale)
    }
  })

  it("témoin : sans la règle, la rédaction reste une ligne cochée avant l'outil suivant", () => {
    const { finale } = rejouer(OUTIL_APRES, false)
    expect(textes(finale)).toEqual(["Je cherche des BUT près de Lyon", REDIGE, "Je retrouve la formation dont tu parles", REDIGE])
  })

  it("à l'écran : la rédaction en cours n'a pas de coche ; tour fini, elle n'est plus là", () => {
    const { finale } = rejouer(OUTIL_APRES, true)
    const enCours = render(createElement(Etapes, { etapes: finale, enCours: true }))
    expect(enCours.container.querySelector(".etape.cours")?.textContent).toBe(REDIGE)
    expect([...enCours.container.querySelectorAll(".etape.faite")].map((e) => e.textContent).join(" ")).not.toContain(REDIGE)
    const fini = render(createElement(Etapes, { etapes: finale, enCours: false }))
    expect(fini.container.textContent).not.toContain(REDIGE)
    expect(fini.container.querySelectorAll(".etape.faite")).toHaveLength(2)
  })
})
