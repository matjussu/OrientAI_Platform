/**
 * Mention « Claire est une IA », en tête de chaque conversation (AI Act, article 50 : informer au plus tard à la première
 * interaction qu'on échange avec une IA). Emplacement et phrase : décision de Matteo 13166 (option C de la phase 1,
 * vouvoiement de l'interface), une seule mention sur le site, pas d'encadré « Prototype » (13159). Planches et mesures de
 * visibilité : _orientai-ref/mention-ia-2026-10-20/PHASE1.md.
 *
 * Premier élément du fil (VueConversation.tsx), au-dessus de la première question : elle est vue en ouvrant une
 * conversation, neuve ou reprise de l'historique, et défile avec le fil. Hors de la colonne de l'ordinateur et avant la
 * première bulle du téléphone : quand un fil court se pose contre le champ (`ancreBas`), elle reste en haut. L'atelier ne
 * la dessine pas : la conformité la mesure sur la page servie puis la retire (verify/clairiere/ecarts-communs.json,
 * « mention-ia »).
 */
export const PHRASE_MENTION_IA =
  "Claire est une intelligence artificielle. Elle peut se tromper : vérifiez les sources, ou demandez à un conseiller."

export function MentionIA({ variante }: { variante: "ordi" | "tel" }) {
  // Ordinateur : largeur de .fil-col (720 px, centrée), dont elle est la sœur.
  const place = variante === "ordi" ? { width: "100%", maxWidth: "720px", margin: "0 auto", padding: "4px 0 10px" } : { margin: "0", padding: "0 0 12px" }
  return (
    <p className="mention-ia" style={{ ...place, borderBottom: "1px solid #EDE8DC", fontSize: "12.5px", lineHeight: "1.4", color: "var(--encre-2)", textAlign: "center" }}>
      {PHRASE_MENTION_IA}
    </p>
  )
}
