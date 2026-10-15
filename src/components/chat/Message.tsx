"use client"

import { ExternalLink } from "lucide-react"
import { motion } from "motion/react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { useTypewriter } from "@/hooks/use-typewriter"
import { cn } from "@/lib/utils"
import type { Source } from "@/lib/api/schemas"
import type { Formations, Verification } from "@/lib/api/forme-schemas"
import type { NarrativeResponse } from "@/lib/api/narrative-schemas"

import { CrisisSupport } from "./CrisisSupport"
import { FaithfulnessWarning } from "./FaithfulnessWarning"
import { decouper } from "./forme/decouper"
import { FormationsBlocs } from "./forme/FormationsBlocs"
import { aDesBlocs, piedSources, TextesOfficiels } from "./forme/TextesOfficiels"
import { VerifieLigne } from "./forme/VerifieLigne"
import { isCrisisMessage } from "@/lib/crisis"
import { StructuredAnswer } from "./structured/StructuredAnswer"
import { buildSourceResolver } from "./structured/source-resolver"
import { TTSButton } from "./TTSButton"

export interface MessageData {
  id: string
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  faithfulness_score?: number | null
  faithfulness_verdict?: "FIDELE" | "INFIDELE" | null
  createdAt: string
  /**
   * Rendu "mode recit" structure (NarrativeResponse). ADDITIF et OPTIONNEL :
   * absent en prod (flag backend OFF). Quand present sur un message assistant,
   * StructuredAnswer remplace le rendu markdown brut. markdown_full reste la
   * source de verite (fallback). Voir src/components/chat/structured/.
   */
  structured?: NarrativeResponse
  /** Lot B « forme » (contrat d'interface v1.1) : blocs construits par le code, absents d'un back v1.0. */
  formations?: Formations
  /** Lot B : de quoi replier le loader en « Vérifié sur N fiches officielles ». */
  verification?: Verification
}

interface MessageProps {
  message: MessageData
  /** True UNIQUEMENT pour le message assistant qui vient d'être créé dans
   *  la session courante. Reset à false après navigation/remount → pas de
   *  re-typewriter sur les anciens messages affichés depuis localStorage. */
  isFresh?: boolean
  /**
   * True si le message est en cours d'arrivée via SSE (live streaming).
   * Désactive le typewriter (le stream lui-même = animation progressive
   * naturelle) mais maintient le caret-blink visible pour signaler "en cours".
   */
  isStreaming?: boolean
  /** Si true, désactive le typewriter (RGAA niveau 2) */
  streamingDisabled?: boolean
  /** Si true, affiche le bouton TTS (RGAA niveau 2 — synthèse vocale) */
  voiceOutput?: boolean
}

/**
 * Bulle de message — Direction A.
 * - User : bg-primary, coin bottom-right pincé, aligné à droite, max-w 78%.
 * - Assistant : avatar "O" carré 32px à gauche + body flex-1 + sources tags + faithfulness banner + TTS.
 */
export function Message({
  message,
  isFresh = false,
  isStreaming = false,
  streamingDisabled = false,
  voiceOutput = false,
}: MessageProps) {
  const isUser = message.role === "user"
  // Le typewriter est désactivé pour les messages en streaming SSE : le contenu
  // arrive déjà progressivement via le stream, pas besoin de re-jouer un fake
  // typewriter par-dessus. Garde le caret-blink visible via `isTyping=true`
  // pour signaler "en cours" à l'utilisateur.
  const typewriterEnabled = !streamingDisabled && !isUser && isFresh && !isStreaming

  const { displayed, isTyping: typewriterTyping } = useTypewriter(message.content, {
    enabled: typewriterEnabled,
  })

  const renderedContent = isUser
    ? message.content
    : isStreaming
      ? message.content // streaming = affichage direct, le stream alimente le content
      : displayed
  const isTyping = typewriterTyping || isStreaming

  // Mode recit structure : on n'active le rendu type qu'une fois la reponse
  // complete (pas pendant typewriter/streaming, ou le contenu arrive encore par
  // tokens). Pendant l'animation, on garde le rendu markdown brut progressif ;
  // le swap vers StructuredAnswer se fait au repos. markdown_full reste la
  // source de verite cote StructuredAnswer (fallback interne).
  const showStructured = !isUser && !!message.structured && !isTyping

  // Reponse de crise (detresse) : encart dedie avec numeros tel: cliquables.
  // Meme pattern que showStructured : swap au repos, markdown brut pendant
  // l'animation. Prioritaire sur le rendu structure (une reponse de crise
  // n'est jamais une reponse d'orientation).
  const showCrisis = !isUser && !isTyping && isCrisisMessage(message.content)
  const pied = !isUser ? piedSources(message.sources, aDesBlocs(message.formations)) : null

  if (isUser) {
    return (
      <motion.article
        aria-label="Votre question"
        aria-atomic="true"
        // D3 "Premium & Distinctif" — blur 4→0 + y 10→0 + opacity 0→1, easeOutExpo
        // 500ms (légèrement raccourci vs assistant 600ms pour rythmer user→assistant).
        initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full justify-end"
      >
        <div className="max-w-[78%] rounded-[18px_18px_4px_18px] bg-primary px-4 py-3 text-[14.5px] leading-snug text-primary-foreground">
          <p className="whitespace-pre-wrap">{renderedContent}</p>
        </div>
      </motion.article>
    )
  }

  return (
    <motion.article
      aria-label="Réponse de Claire"
      aria-atomic="true"
      // D3 "Premium & Distinctif" — blur 4→0 + y 10→0 + opacity 0→1, easeOutExpo
      // 600ms (cohérent .booking-enter keyframe existant + MESSAGE_INPUT_REVEAL).
      initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="flex w-full gap-3.5"
    >
      <div
        aria-hidden="true"
        className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-primary-foreground"
      >
        O
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        {showCrisis ? (
          <CrisisSupport content={message.content} />
        ) : showStructured ? (
          <StructuredAnswer
            narrative={message.structured!}
            resolveUrl={buildSourceResolver(message.structured!)}
          />
        ) : !isTyping && message.formations ? (
          <TexteEtBlocs texte={message.content} formations={message.formations} />
        ) : (
          <MarkdownTexte texte={renderedContent} isTyping={isTyping} />
        )}

        {/* « Vérifié » seulement quand la réponse affirme une absence (R6 du lot B, ouvert d'office) : c'est la seule
            preuve montrée de « rien trouvé ». Partout ailleurs, retiré (ordre 2026-10-02-1541, choix a de Matteo,
            11210 ; 2 tours sur 72 l'ouvraient). */}
        {!isTyping && message.verification?.ouvrir && (
          <Entree rang={1}>
            <VerifieLigne verification={message.verification} />
          </Entree>
        )}

        {!isTyping && pied && (
          <Entree rang={2}>
            <TextesOfficiels pied={pied} />
          </Entree>
        )}

        {voiceOutput && !isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="-mt-1"
          >
            <TTSButton text={message.content} />
          </motion.div>
        )}

        {!isTyping && typeof message.faithfulness_score === "number" && (
          <motion.div
            // D3 — glow-in signature : blur + y + zoom subtle + radial glow pulse
            // via classe CSS `d3-faithfulness-glow` (cf globals.css keyframes).
            // Délai 200ms post-sources pour rythme narratif.
            initial={{ opacity: 0, y: 6, scale: 0.96, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="d3-faithfulness-glow"
          >
            <FaithfulnessWarning
              score={message.faithfulness_score}
              verdict={message.faithfulness_verdict ?? undefined}
            />
          </motion.div>
        )}
      </div>
    </motion.article>
  )
}

/** Rendu markdown d'un texte de réponse (styles Direction A). */
function MarkdownTexte({ texte, isTyping = false }: { texte: string; isTyping?: boolean }) {
  return (
    <div
      className={cn(
        "prose prose-sm max-w-none text-ink",
        // Spacing & rythme
        "prose-p:my-2 prose-p:leading-relaxed",
        // Headings discrets (rare dans les réponses OrientIA mais possibles)
        // Titres des réponses : h2 à h4 (voir le rebasage plus bas), à la taille qu'avait l'ancien h4.
        "prose-headings:font-semibold prose-headings:text-ink",
        "prose-h2:text-[15px] prose-h2:mt-5 prose-h2:mb-1.5 prose-h3:text-[14.5px] prose-h3:mt-4 prose-h3:mb-1 prose-h4:text-[14.5px]",
        // Gras → primary, italique → muted
        "prose-strong:text-primary prose-strong:font-semibold",
        "prose-em:not-italic prose-em:text-muted-foreground prose-em:bg-soft prose-em:px-1 prose-em:py-0.5 prose-em:rounded",
        // Listes — bullets corail discrets, espacement compact
        "prose-ul:my-2 prose-ul:pl-5 prose-li:my-0.5 prose-li:marker:text-accent",
        "prose-ol:my-2 prose-ol:pl-5 prose-ol:marker:text-accent",
        // Liens — primary + underline subtil + focus ring renforcé (RGAA 7.3)
        "prose-a:text-primary prose-a:underline prose-a:decoration-primary/40 prose-a:underline-offset-2 hover:prose-a:decoration-primary",
        "prose-a:focus-visible:outline-none prose-a:focus-visible:rounded-sm",
        "[&_.prose-a-focus]:outline-none",
        // Code inline (rare mais possible)
        "prose-code:bg-soft prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-[13px] prose-code:before:content-[''] prose-code:after:content-['']",
        // Blockquote
        "prose-blockquote:border-l-2 prose-blockquote:border-accent prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:text-muted-foreground",
        // Horizontal rule
        "prose-hr:my-4 prose-hr:border-border",
        // Taille texte body cohérent avec design system
        "text-[14.5px] leading-relaxed",
        isTyping && "typewriter-caret",
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Liens : new tab + sécu pour externes ; icône visible + texte SR pour
          // signaler "ouvre dans un nouvel onglet" (WCAG 3.2.4 / RGAA 13.8).
          // Focus visible renforcé via focus-ring-strong (outline 3px Bleu Marine).
          a: ({ href, children, ...rest }) => {
            const isExternal = !!href && /^https?:\/\//i.test(href)
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="focus-ring-strong"
                {...rest}
              >
                {children}
                {isExternal && (
                  <>
                    <ExternalLink
                      aria-hidden="true"
                      className="ml-0.5 inline-block size-3 align-[-1px]"
                    />
                    <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
                  </>
                )}
              </a>
            )
          },
          // Titres rebasés sous le h1 de la page (RGAA 9.1). L'ancien commentaire disait « la page a déjà un h1 et
          // h2/h3 structurels » et rebasait de deux niveaux (## devenait h4) : c'était faux, axe dans Chromium relève
          // page-has-heading-one sur la vue conversation, puis heading-order (h1 suivi d'un h4) une fois le h1 posé
          // (ordre 2026-10-02-1541, 02/10). Le modèle écrit des « ## » (3 dans F-QSAN-18) : ils deviennent des h2.
          h1: ({ children, ...rest }) => <h2 {...rest}>{children}</h2>,
          h2: ({ children, ...rest }) => <h2 {...rest}>{children}</h2>,
          h3: ({ children, ...rest }) => <h3 {...rest}>{children}</h3>,
          h4: ({ children, ...rest }) => <h4 {...rest}>{children}</h4>,
        }}
      >
        {texte}
      </ReactMarkdown>
    </div>
  )
}

/**
 * Texte, blocs de formations et tableaux remplacés (R7) : le texte est coupé autour de ses tableaux ; le premier
 * tableau désigné par le back est remplacé par les blocs, les autres tableaux désignés sont masqués. Sans tableau
 * désigné, les blocs suivent le texte (contrat 2.2).
 */
function TexteEtBlocs({ texte, formations }: { texte: string; formations: Formations }) {
  const remplaces = new Set(formations.tableaux_remplaces)
  const segments = decouper(texte)
  const premier = segments.findIndex((x) => x.type === "tableau" && remplaces.has(x.rang))
  return (
    <>
      {segments.map((x, k) => {
        if (x.type === "tableau" && remplaces.has(x.rang)) {
          return k === premier ? (
            <Entree key={k} rang={k}>
              <FormationsBlocs formations={formations} />
            </Entree>
          ) : null
        }
        return x.texte.trim() ? (
          <Entree key={k} rang={k}>
            <MarkdownTexte texte={x.texte} />
          </Entree>
        ) : null
      })}
      {premier < 0 && (
        <Entree rang={segments.length}>
          <FormationsBlocs formations={formations} />
        </Entree>
      )}
    </>
  )
}

/**
 * Apparition en cascade des parties d'une réponse (texte, blocs, pied) : fondu et montée de 8 px, 70 ms entre deux
 * parties, mêmes valeurs que l'attente et MESSAGE_INPUT_REVEAL (0,6 s, easeOutExpo). Sous `prefers-reduced-motion`,
 * le MotionConfig de la conversation retire le mouvement (ordre 2026-10-02-1541).
 */
function Entree({ rang, children }: { rang: number; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: Math.min(rang, 6) * 0.07, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
