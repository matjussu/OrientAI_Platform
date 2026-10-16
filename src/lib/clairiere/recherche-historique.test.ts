import { describe, expect, it } from "vitest"

import { compteResultats, rechercher, type ConversationCherchee } from "./recherche-historique"

const conv = (id: string, title: string, ...messages: string[]): ConversationCherchee => ({
  id,
  title,
  updatedAt: "2027-01-15T11:00:00.000Z",
  messages: messages.map((content, i) => ({ role: i % 2 ? "assistant" : "user", content })),
})

// Écran 1.7 de l'atelier : « INSA » trouvé dans un titre, puis dans le texte d'une autre conversation.
const HISTORIQUE = [
  conv("toulouse", "Licence ou BUT info à Toulouse ?", "Licence info, BUT info ou INSA, qu'est-ce que vous me conseillez ?"),
  conv("insa", "Combien coûte une année à l'INSA ?"),
  conv("kine", "Devenir kiné : le parcours", "je veux être kiné"),
]

const texte = (m: { texte: string }[] | null) => m?.map((x) => x.texte).join("") ?? null
const vus = (m: { texte: string; vu: boolean }[] | null) => m?.filter((x) => x.vu).map((x) => x.texte) ?? []

describe("rechercher (écran 1.7)", () => {
  it("met les trouvailles par le titre devant, comme l'atelier", () => {
    const r = rechercher(HISTORIQUE, "INSA")
    expect(r.map((x) => x.id)).toEqual(["insa", "toulouse"])
    expect(r[0].extrait).toBeNull()
    expect(vus(r[0].titre)).toEqual(["INSA"])
  })

  it("cite le message entre guillemets et surligne le terme", () => {
    const r = rechercher(HISTORIQUE, "INSA")[1]
    expect(texte(r.extrait)).toBe("«\u00a0Licence info, BUT info ou INSA, qu'est-ce que vous me conseillez ?\u00a0»")
    expect(vus(r.extrait)).toEqual(["INSA"])
    expect(vus(r.titre)).toEqual([])
  })

  it("ignore casse et accents, et surligne le texte d'origine", () => {
    const r = rechercher(HISTORIQUE, "KINE")
    expect(r.map((x) => x.id)).toEqual(["kine"])
    expect(vus(r[0].titre)).toEqual(["kiné"])
  })

  it("ne rend rien pour un terme vide ou absent", () => {
    expect(rechercher(HISTORIQUE, "  ")).toEqual([])
    expect(rechercher(HISTORIQUE, "médecine")).toEqual([])
  })

  it("coupe un long message avant le terme pour qu'il reste visible", () => {
    const long = `${"mot ".repeat(30)}et ensuite la PASS à Lille`
    const r = rechercher([conv("p", "Santé", long)], "PASS")[0]
    const t = texte(r.extrait)!
    expect(t.startsWith("«\u00a0…")).toBe(true)
    expect(t.indexOf("PASS")).toBeLessThan(40)
  })

  it("lit les messages de l'élève avant ceux de Claire", () => {
    const c = conv("c", "Question", "je cherche une prépa", "Une prépa MPSI…")
    expect(texte(rechercher([c], "prépa")[0].extrait)).toBe("«\u00a0je cherche une prépa\u00a0»")
  })
})

describe("compteResultats", () => {
  it("écrit le compte comme l'atelier", () => {
    expect(compteResultats(2)).toBe("2 QUESTIONS")
    expect(compteResultats(1)).toBe("1 QUESTION")
    expect(compteResultats(0)).toBe("AUCUNE QUESTION")
  })
})
