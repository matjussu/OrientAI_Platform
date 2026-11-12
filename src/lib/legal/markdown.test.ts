import { describe, expect, it } from "vitest"

import { markdownVersHtml } from "./markdown"

describe("markdown des textes légaux", () => {
  it("titres, paragraphes, gras, italique", () => {
    expect(markdownVersHtml("# Titre\n\n## Sous-titre\n\nUn **mot** et un *autre*.")).toBe("<h1>Titre</h1>\n<h2>Sous-titre</h2>\n<p>Un <strong>mot</strong> et un <em>autre</em>.</p>")
  })
  it("une section numérotée porte une ancre par son numéro, pas par son titre", () => {
    expect(markdownVersHtml("## 4. Qui reçoit vos données\n\n### 4.1 Détail\n\n## Annexe")).toBe('<h2 data-ancre="section-4">4. Qui reçoit vos données</h2>\n<h3>4.1 Détail</h3>\n<h2>Annexe</h2>')
  })
  it("listes, citations, tableaux", () => {
    expect(markdownVersHtml("- un\n- deux")).toBe("<ul><li>un</li><li>deux</li></ul>")
    expect(markdownVersHtml("> ligne\n>\n> suite")).toBe("<blockquote><p>ligne</p>\n<p>suite</p></blockquote>")
    expect(markdownVersHtml("| A | B |\n|---|---|\n| 1 | **2** |")).toBe('<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td data-label="A">1</td><td data-label="B"><strong>2</strong></td></tr></tbody></table>')
    // L'étiquette est le texte brut de l'en-tête, échappé : ni marque, ni HTML.
    expect(markdownVersHtml('| **Qui** <b>"x"</b> |\n|---|\n| 1 |')).toContain('<td data-label="Qui &lt;b&gt;&quot;x&quot;&lt;/b&gt;">1</td>')
  })
  it("échappe tout HTML du texte : un texte n'injecte rien", () => {
    expect(markdownVersHtml("<script>alert(1)</script> & \"x\"")).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;x&quot;</p>")
  })
  it("les crochets des brouillons restent du texte, pas des liens", () => {
    expect(markdownVersHtml("Prix [prix provisoire] et [À COMPLÉTER : date].")).toBe("<p>Prix [prix provisoire] et [À COMPLÉTER : date].</p>")
  })
  it("les astérisques du formulaire type restent du texte (défaut trouvé le 09/11 : « (*) ... (*) » rendu en italique)", () => {
    expect(markdownVersHtml("Je/nous (*) vous notifie/notifions (*) par la présente")).toBe("<p>Je/nous (*) vous notifie/notifions (*) par la présente</p>")
    expect(markdownVersHtml("> (*) Rayez la mention inutile.")).toBe("<blockquote><p>(*) Rayez la mention inutile.</p></blockquote>")
    expect(markdownVersHtml("- *Si la case est remise (reco)* : au moment")).toBe("<ul><li><em>Si la case est remise (reco)</em> : au moment</li></ul>")
  })
  it("code en ligne, sans accents graves", () => {
    expect(markdownVersHtml("voir `SOURCES.md`")).toBe("<p>voir <code>SOURCES.md</code></p>")
  })
  it("énumérations du code, une par ligne", () => {
    expect(markdownVersHtml("> 1° Le refus ;\n> 2° Le retard.")).toBe("<blockquote><p>1° Le refus ;<br>2° Le retard.</p></blockquote>")
  })
})
