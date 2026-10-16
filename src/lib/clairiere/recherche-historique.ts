/**
 * Recherche dans l'historique local (écran 1.7 : loupe de « Vos questions » à l'ordinateur, page « Vos questions » au
 * téléphone). Cherche dans les titres et le texte des conversations (README de l'atelier, 15/10, Matteo 12656).
 *
 * Règles de l'atelier (écran 1.7) : une conversation trouvée par son titre dit « Dans le titre » ; trouvée par son
 * texte, elle cite le message entre guillemets ; les trouvailles par le titre passent devant. Le terme est surligné.
 *
 * SUPPOSÉ, l'atelier ne le montre pas : comparaison sans casse ni accents ; messages de l'élève lus avant ceux de
 * Claire ; un message dont le terme est loin du début est coupé avant lui (« … ») pour que le surlignage reste
 * visible malgré la coupure en fin de ligne (clairiere.css, .resultats-hist small).
 *
 * Les messages de Claire sont cherchés et cités dans leur texte lisible (corps.ts, texteLisible) : le texte stocké est
 * le Markdown du moteur, et 72 réponses réelles sur 72 contiennent du gras « ** » qui sortait tel quel dans l'extrait
 * (planches réelles du 16/10, défaut 5). Les messages de l'élève restent tels qu'il les a écrits.
 */
import { texteLisible } from "./corps"

export interface MessageCherche {
  role: "user" | "assistant"
  content: string
}

export interface ConversationCherchee {
  id: string
  title: string
  updatedAt: string
  messages: MessageCherche[]
}

/** Texte découpé en morceaux, `vu` sur le terme trouvé. */
export type Morceaux = { texte: string; vu: boolean }[]

export interface Resultat {
  id: string
  quand: string
  titre: Morceaux
  /** null : trouvé dans le titre (« Dans le titre ») ; sinon le message cité, découpé. */
  extrait: Morceaux | null
}

/** Au-delà de ce rang, le message est coupé avant le terme (supposé, voir l'en-tête). */
const RECUL_MAX = 40
const CONTEXTE = 24

const plier = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/**
 * Positions du terme dans le texte d'origine. Le pliage retire les accents : on plie caractère par caractère pour
 * garder la correspondance d'indice avec l'original (un « é » plié reste un seul caractère ; un caractère qui ne se plie pas en un seul est gardé tel quel).
 */
function trouver(texte: string, terme: string): number {
  const plie = texte.split("").map((c) => (plier(c).length === 1 ? plier(c) : c)).join("")
  return plie.indexOf(plier(terme))
}

function decouper(texte: string, terme: string): Morceaux {
  const out: Morceaux = []
  let reste = texte
  for (;;) {
    const i = trouver(reste, terme)
    if (i < 0 || !terme) break
    if (i > 0) out.push({ texte: reste.slice(0, i), vu: false })
    out.push({ texte: reste.slice(i, i + terme.length), vu: true })
    reste = reste.slice(i + terme.length)
  }
  if (reste) out.push({ texte: reste, vu: false })
  return out
}

function extrait(message: string, terme: string): Morceaux {
  const texte = message.replace(/\s+/g, " ").trim()
  const i = trouver(texte, terme)
  let cite = texte
  if (i > RECUL_MAX) {
    const debut = texte.lastIndexOf(" ", i - CONTEXTE)
    cite = `…${texte.slice(debut < 0 ? i - CONTEXTE : debut)}`
  }
  // Insécables à l'intérieur des guillemets (typographie française, Jarvis 16/10).
  return decouper(`«\u00a0${cite}\u00a0»`, terme)
}

export function rechercher(conversations: ConversationCherchee[], brut: string): Resultat[] {
  const terme = brut.trim()
  if (!terme) return []
  const parTitre: Resultat[] = []
  const parTexte: Resultat[] = []
  for (const c of conversations) {
    if (trouver(c.title, terme) >= 0) {
      parTitre.push({ id: c.id, quand: c.updatedAt, titre: decouper(c.title, terme), extrait: null })
      continue
    }
    const ordonnes = [
      ...c.messages.filter((m) => m.role === "user").map((m) => m.content),
      ...c.messages.filter((m) => m.role === "assistant").map((m) => texteLisible(m.content)),
    ]
    const m = ordonnes.find((x) => trouver(x, terme) >= 0)
    if (m !== undefined) parTexte.push({ id: c.id, quand: c.updatedAt, titre: [{ texte: c.title, vu: false }], extrait: extrait(m, terme) })
  }
  return [...parTitre, ...parTexte]
}

/** « 2 QUESTIONS » (atelier) ; « 1 QUESTION » ; « AUCUNE QUESTION » (pas d'artboard, supposé). */
export function compteResultats(n: number): string {
  if (n === 0) return "AUCUNE QUESTION"
  return `${n} QUESTION${n > 1 ? "S" : ""}`
}
