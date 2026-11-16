import { z } from "zod"

import { FormationsSchema, VerificationSchema } from "./forme-schemas"
import { NarrativeResponseSchema } from "./narrative-schemas"

export const HistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  // .max() volontairement absent : le contenu d'un message d'historique peut
  // dépasser 2000 chars depuis le bump `max_tokens=400→800` côté backend
  // OrientIA (PR #131, 2026-05-12) — les réponses long-tail font 2200+ chars.
  // La taille totale du payload reste bornée par :
  //   - `QuestionInputSchema.question.max(500)` (input user)
  //   - `history.max(20)` (longueur tableau)
  //   - `max_tokens=800` côté backend Mistral (cap chars output ~2200)
  // → payload total worst-case ≈ 20 × 2200 chars = 44 KB, transit Vercel OK.
  content: z.string().min(1),
})

export const QuestionInputSchema = z.object({
  question: z
    .string()
    .min(3, "Ta question est trop courte (3 caractères minimum).")
    .max(500, "Ta question est trop longue (500 caractères maximum)."),
  history: z.array(HistoryMessageSchema).max(20).optional(),
  audience: z.enum(["lyceen", "etudiant", "salarie"]).optional(),
  /**
   * Id de la conversation (celui du localStorage), envoyé au backend v2 qui garde l'état de la conversation côté
   * serveur (OrientIA docs/prod/CONTRAT-interface-v2.md, section 1). Ignoré par le v1.
   */
  conversation_id: z
    .string()
    .regex(/^[A-Za-z0-9_-]{8,64}$/)
    .optional(),
  /** Clé tirée par le navigateur pour une question, renvoyée telle quelle à chaque reprise (docs/comptes/CONTRACT.md, 2.2). */
  tour_cle: z
    .string()
    .regex(/^[A-Za-z0-9_-]{8,64}$/)
    .optional(),
})

/**
 * Source = format brut natif du pipeline OrientIA.
 *
 * Le wrapper FastAPI (zone Claudette/OrientIA) est un passe-plat — il sérialise
 * le dict brut retourné par `pipeline.answer()[1]` tel quel. La plateforme
 * adapte. Toutes les clés sont optional (sauf `source` et `nom` qui sont
 * toujours présentes) pour tolérer les variations entre corpora :
 * `parcoursup`, `onisep`, `inserjeunes_cfa`, `monmaster`, `rncp`, et 8 corpora
 * annexes (DARES, CROUS, APEC, INSEE, ...).
 *
 * `.passthrough()` autorise les clés futures sans déclencher de CONTRACT_DRIFT
 * — ainsi quand le pipeline ajoute un champ (ex: `niveau_specialisation`),
 * il devient automatiquement disponible côté UI sans déploiement coordonné.
 *
 * Source de vérité : OrientAI_Platform/docs/integration/02-http-contract.md
 */
/**
 * Schéma défensif — seul `source` est strictement validé (toujours présent
 * et string). Tous les autres champs sont `unknown` parce que le format réel
 * du pipeline est ULTRA polymorphe entre corpora :
 *
 *   - `annee` : parfois "2024" (string parcoursup), parfois 2024 (number)
 *   - `niveau` : "Bac+3" (string), "bac+5" (lowercase RNCP), null (CFA), 7 (numeric NIV)
 *   - `provenance`, `collected_at`, `merge_confidence` : objets `{date, source}` côté parcoursup, string URL côté onisep
 *   - `debouches[]` items : objets `{metier, code_rome}` parcoursup, strings simples onisep
 *   - `nom` absent sur corpora stats (mesri_parcours_*, inserjeunes_lycee_pro)
 *
 * Tenter de typer chaque variation = whack-a-mole sans fin. Donc on accepte
 * la fiche brute en bloc et on lit défensivement côté UI via les helpers
 * exportés (`getSourceDisplayName`, etc.) qui font les `typeof` checks.
 *
 * `passthrough()` garantit que les clés exotiques (cohorte_l1_l2, codes_rome,
 * etc.) passent aussi sans déclencher CONTRACT_DRIFT.
 *
 * Source de vérité : OrientAI_Platform/docs/integration/02-http-contract.md
 */
export const SourceSchema = z
  .object({
    source: z.string(),
  })
  .catchall(z.unknown())
  .passthrough()

export const AnswerOutputSchema = z.object({
  answer: z.string(),
  sources: z.array(SourceSchema),
  faithfulness_score: z.number().min(0).max(1).nullable().optional(),
  faithfulness_verdict: z.enum(["FIDELE", "INFIDELE"]).nullable().optional(),
  latency_ms: z.number().nonnegative(),
})

export const ApiErrorSchema = z.object({
  error: z.string(),
  code: z.enum([
    "ORIENTIA_UNAVAILABLE",
    "ORIENTIA_TIMEOUT",
    "VALIDATION_ERROR",
    "CONTRACT_DRIFT",
    "RATE_LIMITED",
    "INTERNAL",
    // Backend v2 (OrientIA docs/prod/CONTRAT-interface-v2.md, sections 2 et 4)
    "CONVERSATION_OCCUPEE",
    "V2_INDISPONIBLE",
    "MODELE_EN_PANNE",
    "REPONSE_VIDE",
    // Comptes et abonnements (docs/comptes/CONTRACT.md, section 8)
    "COMPTE_REQUIS",
    "QUOTA_EPUISE",
    "PAUSE",
    "COMPTE_OCCUPE",
    "BILLET_INVALIDE",
    "BILLET_DEJA_UTILISE",
    "TOUR_INCONNU",
    "ONBOARDING_REQUIS",
    "AGE_REFUSE",
    "SESSION_REQUISE",
    "CONVERSATION_SENSIBLE",
    "CONVERSATION_EFFACEE",
    "TOUR_EN_ATTENTE",
    "CODE_INVALIDE",
    "CODE_EXPIRE",
    "TROP_D_ESSAIS",
    "TROP_DE_CODES",
  ]),
  request_id: z.string().optional(),
})

/**
 * Événements SSE émis par le pipeline OrientAI streaming.
 *
 * Contract-driven : doit matcher le futur endpoint `/answer/stream` côté
 * Claudette. Tant que le backend n'expose pas SSE, le mock client `mockStream`
 * génère ces événements depuis les seeds locaux.
 */
export const StreamEventSchema = z.discriminatedUnion("type", [
  // `mur` (docs/comptes/CONTRACT.md, 3.2) : terminal, comme `error`, jamais sur une détresse. `aide` : le filtre est en panne.
  z.object({
    type: z.literal("mur"),
    code: z.enum(["COMPTE_REQUIS", "QUOTA_EPUISE", "PAUSE"]),
    motif: z.enum(["quarante", "blocage", "budget", "indisponible"]).nullable().optional(),
    aide: z.boolean().optional(),
    request_id: z.string().optional(),
  }),
  z.object({
    type: z.literal("token"),
    content: z.string(),
  }),
  // `etape` (backend v2) : phrase d'étape émise à chaque recherche, avant la réponse (« je cherche la commune
  // Lille »). Un front qui ne la connaît pas l'ignore : c'est ce qui rend la bascule v1/v2 réversible.
  // v1.1 (lot B) : `n` et `outil` ajoutés à `etape` ; `etape_fin` donne le résultat de l'outil du même rang.
  z.object({
    type: z.literal("etape"),
    texte: z.string(),
    n: z.number().int().optional(),
    outil: z.string().optional(),
  }),
  z.object({
    type: z.literal("etape_fin"),
    n: z.number().int().nullable().optional(),
    trouve: z.number().int().nullable().optional(),
    erreur: z.string().nullable().optional(),
    texte: z.string(),
  }),
  // v1.1 (lot B) : blocs construits par le code, entre `sources` et `token`. Un front qui ne la connaît pas la saute.
  FormationsSchema.extend({ type: z.literal("formations") }),
  z.object({
    type: z.literal("sources"),
    sources: z.array(SourceSchema),
  }),
  // `structured` (câblage live ordre 1738) : NarrativeResponse typé émis par le
  // backend OrientIA après les tokens, en mode récit. Permet à home-chat de
  // basculer sur StructuredAnswer (cartes/timeline) au lieu du markdown plat.
  z.object({
    type: z.literal("structured"),
    structured: NarrativeResponseSchema,
  }),
  z.object({
    type: z.literal("faithfulness"),
    score: z.number().min(0).max(1),
    verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
  }),
  // `verification` (v1.1) est facultative : un back v1.0 ne l'envoie pas. Pas de `.strict()` ici : un `done` enrichi
  // serait sauté et le flux ne finirait jamais (vecteur V15, levier `schema_done_strict` dans le test).
  // Refonte Clairière (lot 1) : `passthrough` pour garder les clés que lit l'affichage (court_circuit, aide, crise,
  // tour_id ; contrats C1 à C4), relues par DoneClairiereSchema. Les clés typées ici ne changent pas.
  z
    .object({
      type: z.literal("done"),
      latency_ms: z.number().nonnegative(),
      verification: VerificationSchema.optional(),
    })
    .passthrough(),
  z.object({
    type: z.literal("error"),
    error: z.string(),
    code: z.string(),
    /**
     * Identifiant technique optionnel (UUID v4 généré côté route Hono ou
     * backend OrientIA). Affiché dans le UI sous "Identifiant technique : ..."
     * pour permettre au user de citer l'erreur quand il contacte support.
     * Préservé bout-en-bout depuis le JSON ApiError body côté Hono.
     */
    request_id: z.string().optional(),
    /** Contrat de reprise, 6.1 : une reprise introuvable dit si la question compte ; `null` si le site n'en sait rien. */
    compte: z.boolean().nullable().optional(),
  }),
])

export type QuestionInput = z.infer<typeof QuestionInputSchema>
export type AnswerOutput = z.infer<typeof AnswerOutputSchema>
export type Source = z.infer<typeof SourceSchema>
export type ApiError = z.infer<typeof ApiErrorSchema>
export type StreamEvent = z.infer<typeof StreamEventSchema>

/**
 * Whitelist des labels institutionnels reconnus, à afficher comme badges visibles
 * sur le SourceTag. Les autres labels présents dans `source.labels[]` restent
 * disponibles dans le tooltip détail mais pas en chip principale (moins de
 * pollution visuelle, focus sur les certifications qui parlent à un lycéen).
 */
export const RECOGNIZED_INSTITUTIONAL_LABELS = [
  "SecNumEdu",
  "CTI",
  "RNCP",
  "EUR-ACE",
  "ANSSI",
  "EQUIS",
  "AACSB",
  "AMBA",
] as const

export type RecognizedLabel = (typeof RECOGNIZED_INSTITUTIONAL_LABELS)[number]

export function findRecognizedLabel(
  labels: readonly string[] | undefined,
): RecognizedLabel | undefined {
  if (!labels) return undefined
  return labels.find((l): l is RecognizedLabel =>
    (RECOGNIZED_INSTITUTIONAL_LABELS as readonly string[]).includes(l),
  )
}

/**
 * Construit un identifiant React stable pour une source.
 * Stratégie composite : `source::uai::annee` (déduplication propre cross-corpus).
 * Fallback `source::nom::index` si UAI absent (corpora annexes : DARES, CROUS).
 */
/**
 * Helpers défensifs pour lire des champs typés depuis une `Source` polymorphe.
 * Le pipeline OrientIA peut renvoyer string/number/null/object selon corpus.
 * `asString` retourne uniquement si la valeur est vraiment une string.
 * `asStringArray` filtre les éléments non-string.
 */
function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined
}

function asNonEmptyArray(value: unknown): unknown[] | undefined {
  return Array.isArray(value) && value.length > 0 ? value : undefined
}

export function getSourceField(source: Source, key: string): string | undefined {
  return asString((source as Record<string, unknown>)[key])
}

export function getSourceLabels(source: Source): string[] {
  const raw = (source as Record<string, unknown>).labels
  if (!Array.isArray(raw)) return []
  return raw.filter((x): x is string => typeof x === "string")
}

export function getSourceKey(source: Source, index: number): string {
  const uai = getSourceField(source, "uai")
  const annee = getSourceField(source, "annee") ?? String((source as Record<string, unknown>).annee ?? "noyear")
  if (uai) {
    return `${source.source}::${uai}::${annee}`
  }
  const nom = getSourceField(source, "nom") ?? "noname"
  return `${source.source}::${nom}::${index}`
}

/**
 * Mapping humanisé des `source` techniques (corpora) → libellé court UI.
 * Utilisé en fallback display quand la fiche n'a ni `nom` ni `intitule`
 * (cas des corpora stats : mesri_parcours_*, dares_*, insee_*, apec_*).
 */
const CORPUS_HUMAN_LABELS: Record<string, string> = {
  parcoursup: "Fiche Parcoursup",
  onisep: "Fiche ONISEP",
  monmaster: "Fiche MonMaster",
  rncp: "Référentiel RNCP",
  rncp_blocs: "Compétences RNCP",
  rome: "Référentiel ROME",
  inserjeunes_cfa: "Données InserJeunes (CFA)",
  inserjeunes_lp: "Données InserJeunes (LP)",
  mesri_parcours_bacheliers_licence: "Stat MESRI — Parcours licence",
  mesri_parcours_bacheliers_but: "Stat MESRI — Parcours BUT",
  dares: "Étude DARES",
  insee: "Étude INSEE",
  apec: "Étude APEC",
  crous: "CROUS",
  cereq: "Étude Cereq",
  labonnealternance: "La Bonne Alternance",
}

/**
 * Construit le label d'affichage primaire pour une source.
 * Préfère `nom + ville`, fallback `nom`, `intitule`, puis libellé corpus.
 */
export function getSourceDisplayName(source: Source): string {
  // Le wrapper FastAPI promote déjà `intitule`→`nom` quand possible, mais
  // on garde le fallback ici par sécurité.
  const primary = getSourceField(source, "nom") ?? getSourceField(source, "intitule") ?? getSourceField(source, "libelle_formation")
  const ville = getSourceField(source, "ville")
  if (primary && ville) return `${primary} — ${ville}`
  if (primary) return primary
  return CORPUS_HUMAN_LABELS[source.source] ?? source.source
}
