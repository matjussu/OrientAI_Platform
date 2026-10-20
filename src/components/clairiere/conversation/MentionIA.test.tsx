/**
 * Mention IA : la phrase de la décision 13166 (vouvoiement), et la même phrase dans la garde de la conformité
 * (verify/clairiere/ecarts-communs.json, « mention-ia ») : sinon la garde vérifierait une autre phrase que celle du site.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { MentionIA, PHRASE_MENTION_IA } from "./MentionIA"

const communs = JSON.parse(readFileSync(join(process.cwd(), "verify/clairiere/ecarts-communs.json"), "utf8"))

describe("MentionIA", () => {
  it("porte la phrase de la décision 13166, au vouvoiement", () => {
    expect(PHRASE_MENTION_IA).toBe("Claire est une intelligence artificielle. Elle peut se tromper : vérifiez les sources, ou demandez à un conseiller.")
  })

  it.each(["ordi", "tel"] as const)("rend la phrase et la classe que mesure la conformité (%s)", (variante) => {
    const garde = communs["mention-ia"].retrait_site
    const html = renderToStaticMarkup(<MentionIA variante={variante} />)
    expect(garde.texte).toBe(PHRASE_MENTION_IA)
    expect(html).toContain(`class="${garde.selecteur.slice(1)}"`)
    expect(html).toContain(`>${PHRASE_MENTION_IA}</p>`)
  })
})
