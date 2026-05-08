import { z } from "zod"

export const HistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(2000),
})

export const QuestionInputSchema = z.object({
  question: z
    .string()
    .min(3, "Ta question est trop courte (3 caractères minimum).")
    .max(500, "Ta question est trop longue (500 caractères maximum)."),
  history: z.array(HistoryMessageSchema).max(20).optional(),
  audience: z.enum(["lyceen", "etudiant", "salarie"]).optional(),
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
export const SourceSchema = z
  .object({
    // Identifiants & corpus
    source: z.string(),
    uai: z.string().optional(),
    annee: z.string().optional(),

    // Affichage — `nom` optional car certains corpora annexes (mesri_parcours_*,
    // dares_*, etc.) sont des fiches stats sans nom natif. Le SourceTag a un
    // fallback display sur `intitule`/`source` quand `nom` est absent.
    nom: z.string().optional(),
    etablissement: z.string().optional(),
    ville: z.string().optional(),
    region: z.string().optional(),

    // Métadonnées formation
    niveau: z.string().nullable().optional(),
    domaine: z.string().optional(),
    type_diplome: z.string().optional(),
    statut: z.string().optional(),
    phase: z.string().optional(),

    // Données d'insertion / débouchés (forme variable selon corpus —
    // parcoursup met des objets `{metier, code_rome}`, onisep met des
    // strings simples). On accepte n'importe quoi, l'UI lit défensivement.
    insertion_pro: z.unknown().optional(),
    debouches: z.array(z.unknown()).optional(),
    labels: z.array(z.string()).optional(),

    // Provenance — champs polymorphes (parcoursup attache des objets
    // `{date, source}`, onisep met des strings URL, etc.).
    provenance: z.unknown().optional(),
    collected_at: z.unknown().optional(),
    match_method: z.unknown().optional(),
    merge_confidence: z.unknown().optional(),
  })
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
  z.object({
    type: z.literal("token"),
    content: z.string(),
  }),
  z.object({
    type: z.literal("sources"),
    sources: z.array(SourceSchema),
  }),
  z.object({
    type: z.literal("faithfulness"),
    score: z.number().min(0).max(1),
    verdict: z.enum(["FIDELE", "INFIDELE"]).optional(),
  }),
  z.object({
    type: z.literal("done"),
    latency_ms: z.number().nonnegative(),
  }),
  z.object({
    type: z.literal("error"),
    error: z.string(),
    code: z.string(),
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
export function getSourceKey(source: Source, index: number): string {
  if (source.uai) {
    return `${source.source}::${source.uai}::${source.annee ?? "noyear"}`
  }
  return `${source.source}::${source.nom ?? "noname"}::${index}`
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
  const intitule = (source as Source & { intitule?: string }).intitule
  const primary = source.nom ?? intitule
  if (primary && source.ville) {
    return `${primary} — ${source.ville}`
  }
  if (primary) return primary
  return CORPUS_HUMAN_LABELS[source.source] ?? source.source
}
