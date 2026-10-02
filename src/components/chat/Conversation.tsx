"use client"

import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { ApiError } from "@/lib/api/schemas"

import { Message, type MessageData } from "./Message"
import { ThinkingLoader } from "./ThinkingLoader"

interface ConversationProps {
  messages: MessageData[]
  status: "idle" | "loading" | "error"
  error?: ApiError
  onRetry?: () => void
  /** ID du dernier message assistant ajouté en session courante (typewriter ON
   * uniquement pour ce message ; tous les autres messages historiques restent
   * affichés instantanément même au remount du composant). */
  freshAssistantId: string | null
  /**
   * ID du message en cours de streaming (live SSE). Distinct du freshAssistantId :
   * - streamingMessageId désactive le typewriter (le contenu arrive déjà progressivement
   *   via SSE, pas besoin de re-jouer un fake typewriter par-dessus)
   * - Active le caret-blink visible pour signaler "encore en cours"
   * Null/undefined quand pas de streaming actif (optionnel pour backward-compat
   * avec tests a11y existants pre-P2).
   */
  streamingMessageId?: string | null
  /** Si true, désactive le typewriter effect côté Message */
  streamingDisabled: boolean
  /** Si true, affiche le bouton TTS sur chaque message assistant (RGAA niveau 2) */
  voiceOutput: boolean
  /** Dernière étape annoncée par le backend v2 pendant l'attente, affichée par le loader */
  etape?: string | null
  /** Appelé quand la fin de la conversation sort de la vue ou y revient : pilote le bouton « Aller à la fin ». */
  onFinVisible?: (visible: boolean) => void
}

export const ID_FIN_CONVERSATION = "fin-conversation"

const mouvementReduit = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Amène la fin de la conversation dans la vue (bouton « Aller à la fin »). */
export function allerALaFin() {
  document.getElementById(ID_FIN_CONVERSATION)?.scrollIntoView({ block: "end", behavior: mouvementReduit() ? "auto" : "smooth" })
}

export function Conversation({
  messages,
  status,
  error,
  onRetry,
  freshAssistantId,
  streamingMessageId = null,
  streamingDisabled,
  voiceOutput,
  etape = null,
  onFinVisible,
}: ConversationProps) {
  const section = useRef<HTMLElement | null>(null)
  const fin = useRef<HTMLDivElement | null>(null)
  const marge = useRef<HTMLDivElement | null>(null)
  const derniereQuestion = useRef<{ id: string | null; premier: string | null }>({ id: null, premier: null })
  const epingle = useRef<{ cible: HTMLElement; doux: boolean } | null>(null)

  // La réponse en cours n'est pas rendue tant qu'elle n'est pas complète : le v2 l'envoie d'un seul jeton juste
  // avant `done` (trames réelles du 01/10). Elle apparaît donc une seule fois, déjà mise en forme, sans le double
  // rendu « texte brut puis texte et blocs » d'avant (ordre 2026-10-02-1541).
  const visibles = useMemo(
    () => (streamingMessageId ? messages.filter((m) => m.id !== streamingMessageId) : messages),
    [messages, streamingMessageId],
  )

  // Défilement (ordre 2026-10-02-1541, plan validé par Matteo 11210) :
  // - à l'envoi, la question monte en haut de la vue, un seul défilement ;
  // - à l'arrivée de la réponse, AUCUN défilement : elle s'affiche sous la question ;
  // - si l'élève défile lui-même, rien ne reprend la main (on ne défile qu'à l'envoi) ;
  // - à l'ouverture d'une conversation, placement instantané sur la dernière question.
  // Une marge en bas, mesurée, permet à la question d'atteindre le haut même quand la réponse est courte. Tout passe
  // par le DOM (ref et style) : rien n'est posé dans l'état React pendant un effet.
  useLayoutEffect(() => {
    const zone = section.current?.closest("main") as HTMLElement | null
    const espace = marge.current
    if (!zone || !espace) return
    const questions = section.current!.querySelectorAll<HTMLElement>('article[aria-label="Votre question"]')
    const derniere = questions[questions.length - 1]
    // Position par offsetTop : getBoundingClientRect compterait le décalage de l'animation d'entrée (y = 10), mesuré
    // le 02/10 (question vue à 48 px puis 40 px pendant l'entrée).
    const position = (el: HTMLElement) => {
      let y = 0
      let n: HTMLElement | null = el
      while (n && n !== zone) {
        y += n.offsetTop
        n = n.offsetParent as HTMLElement | null
      }
      return n === zone ? y : el.getBoundingClientRect().top - zone.getBoundingClientRect().top + zone.scrollTop
    }
    // Placement en attente : il se réapplique quand la marge change (la zone n'a parfois pas encore de course au
    // moment de l'envoi : 744 px de contenu pour 744 de vue, mesuré le 02/10), et s'abandonne dès que l'élève touche
    // au défilement.
    const placer = () => {
      const e = epingle.current
      if (!e || !e.cible.isConnected) return
      const haut = position(e.cible)
      if (Math.abs(zone.scrollTop - haut) > 1) zone.scrollTo({ top: haut, behavior: e.doux ? "smooth" : "auto" })
    }
    const ajuster = () => {
      if (!derniere) {
        espace.style.height = "0px"
        return
      }
      const contenu = zone.scrollHeight - espace.offsetHeight - position(derniere)
      espace.style.height = `${Math.max(0, zone.clientHeight - contenu)}px`
      placer()
    }
    const idDerniere = [...visibles].reverse().find((m) => m.role === "user")?.id ?? null
    const premier = visibles[0]?.id ?? null
    const avant = derniereQuestion.current
    if (derniere && idDerniere && idDerniere !== avant.id) {
      const ouverture = avant.id === null || premier !== avant.premier
      epingle.current = { cible: derniere, doux: !ouverture && !mouvementReduit() }
    }
    derniereQuestion.current = { id: idDerniere, premier }
    ajuster()
    const obs = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(ajuster)
    obs?.observe(section.current!)
    obs?.observe(zone)
    return () => obs?.disconnect()
  }, [visibles, status])

  // L'élève reprend la main dès qu'il défile lui-même (molette, doigt, clavier, clic dans la zone) : le placement en
  // attente est abandonné, rien ne le rejouera.
  useEffect(() => {
    const zone = section.current?.closest("main")
    if (!zone) return
    const lacher = () => {
      epingle.current = null
    }
    const touches = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement
      if (cible.tagName === "TEXTAREA" || cible.tagName === "INPUT") return
      if (["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End", " "].includes(e.key)) lacher()
    }
    zone.addEventListener("wheel", lacher, { passive: true })
    zone.addEventListener("touchmove", lacher, { passive: true })
    zone.addEventListener("pointerdown", lacher)
    zone.addEventListener("keydown", touches)
    return () => {
      zone.removeEventListener("wheel", lacher)
      zone.removeEventListener("touchmove", lacher)
      zone.removeEventListener("pointerdown", lacher)
      zone.removeEventListener("keydown", touches)
    }
  }, [])

  // Fin de la conversation hors de la vue : le bouton « Aller à la fin » s'affiche. La zone de saisie collante couvre
  // le bas de la vue, d'où la marge négative.
  useEffect(() => {
    const zone = section.current?.closest("main")
    if (!zone || !fin.current || !onFinVisible || typeof IntersectionObserver === "undefined") return
    const obs = new IntersectionObserver(([e]) => onFinVisible(e.isIntersecting), { root: zone, rootMargin: "0px 0px -140px 0px" })
    obs.observe(fin.current)
    return () => obs.disconnect()
  }, [onFinVisible])

  return (
    <MotionConfig reducedMotion="user">
    <section
      ref={section}
      id="conversation"
      role="log"
      aria-label="Conversation avec OrientAI"
      aria-live="polite"
      aria-relevant="additions"
      className="mx-auto flex w-full max-w-[780px] flex-1 flex-col gap-6 px-6 py-8 sm:py-10"
    >
      {visibles.map((message) => (
        <Message
          key={message.id}
          message={message}
          isFresh={message.id === freshAssistantId}
          isStreaming={message.id === streamingMessageId}
          streamingDisabled={streamingDisabled}
          voiceOutput={voiceOutput}
        />
      ))}

      <AnimatePresence>
        {status === "loading" && <ThinkingLoader key="loader" etape={etape} />}
      </AnimatePresence>

      {status === "error" && error && (
        // D3 "Premium & Distinctif" — apparition signature error state.
        // Slide top + zoom-in + blur 3→0 + opacity, 600ms easeOutExpo.
        // Attire l'attention sans paniquer (anti-flash rouge agressif).
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -8, scale: 0.95, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <div className="flex flex-col gap-1">
            <p className="font-medium">Une erreur est survenue.</p>
            <p>{error.error}</p>
            {error.request_id && (
              <p className="font-mono text-xs opacity-70">
                Identifiant technique : {error.request_id}
              </p>
            )}
          </div>
          {onRetry && (
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                Réessayer
              </Button>
            </div>
          )}
        </motion.div>
      )}

      {/* La zone de saisie collante couvre le bas de la vue : « Aller à la fin » s'arrête au-dessus d'elle. */}
      <div ref={fin} id={ID_FIN_CONVERSATION} aria-hidden="true" className="scroll-mb-[180px]" />
      <div ref={marge} aria-hidden="true" data-testid="marge-question" />
    </section>
    </MotionConfig>
  )
}
