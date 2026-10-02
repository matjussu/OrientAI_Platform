/**
 * MessageInput — Composer pour poser une question à OrientAI (Direction A).
 *
 * Layout :
 * - card bg-paper border rounded-2xl avec ombre douce
 * - textarea (autosize via field-sizing)
 * - bottom row : [mic | badge sources] · [submit]
 *
 * Logique préservée (réécriture visuelle uniquement) :
 * - Validation Zod live via QuestionInputSchema (3-500 caractères)
 * - SpeechRecognition (FR-fr) avec ring d'animation pendant l'écoute
 * - Raccourci Cmd/Ctrl+Enter
 * - Counter visible quand reste < 100 caractères
 * - aria-busy / aria-describedby / aria-invalid
 *
 * Modes :
 * - `impact` : empty state, padding plus généreux, textarea plus haut, halo ambient
 * - `sticky` : ancré bottom de la zone chat
 */
"use client"

import {
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import { ArrowUp, Mic, Square } from "lucide-react"
import { motion } from "motion/react"
import { toast } from "sonner"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { QuestionInputSchema } from "@/lib/api/schemas"

const QuestionFieldSchema = QuestionInputSchema.shape.question
const MAX_LENGTH = 500
const MIN_LENGTH = 3
const COUNTER_VISIBLE_THRESHOLD = 100

// SpeechRecognition n'est pas dans lib.dom.d.ts standard — minimal types locaux.
interface SpeechRecognitionResultLike {
  readonly length: number
  readonly [index: number]: { readonly transcript: string }
}

interface SpeechRecognitionResultListLike {
  readonly length: number
  readonly [index: number]: SpeechRecognitionResultLike
}

interface SpeechRecognitionEventLike {
  readonly results: SpeechRecognitionResultListLike
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string
}

type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null
  const w = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export interface MessageInputProps {
  /** Élément posé juste au-dessus du champ, qui suit la zone collante (bouton « Aller à la fin »). */
  auDessus?: React.ReactNode
  value: string
  onValueChange: (next: string) => void
  onSubmit: (question: string) => void
  /**
   * Handler "Stop generation" — quand fourni ET `isLoading === true`, le bouton
   * Submit (ArrowUp) est remplacé par un bouton Stop (Square icon, style
   * destructive subtle). Permet à l'utilisateur d'annuler le stream SSE en cours
   * (cf home-chat.tsx → controller.abort() qui rejoint le catch AbortError).
   */
  onStop?: () => void
  isLoading?: boolean
  autoFocus?: boolean
  /** Sticky bottom (zone chat) — default true */
  sticky?: boolean
  /** Mode "impact" : card plus haute + halo ambient (empty state) */
  impact?: boolean
  placeholder?: string
  className?: string
}

export function MessageInput({
  value,
  onValueChange,
  onSubmit,
  onStop,
  isLoading = false,
  autoFocus = false,
  sticky = true,
  auDessus,
  impact = false,
  placeholder = "Posez votre question à OrientAI…",
  className,
}: MessageInputProps) {
  const fieldId = useId()
  const counterId = useId()
  const errorId = useId()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const [isMac, setIsMac] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(false)
  const [isListening, setIsListening] = useState(false)

  // Détection navigator + Web Speech API au mount (indispo en SSR).
  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus()
    if (typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.userAgent)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsMac(true)
    }
    setVoiceSupported(getSpeechRecognitionConstructor() !== null)

    return () => {
      recognitionRef.current?.abort()
    }
  }, [autoFocus])

  const trimmed = value.trim()
  const validation = QuestionFieldSchema.safeParse(trimmed)
  const isValid = validation.success
  const remaining = MAX_LENGTH - value.length
  const showCounter = remaining < COUNTER_VISIBLE_THRESHOLD
  const showInvalid = value.length > 0 && !isValid
  const errorMessage = useMemo(() => {
    if (!showInvalid) return null
    if (trimmed.length < MIN_LENGTH) {
      return `Ta question doit contenir au moins ${MIN_LENGTH} caractères.`
    }
    if (value.length > MAX_LENGTH) {
      return `Ta question ne doit pas dépasser ${MAX_LENGTH} caractères.`
    }
    return validation.success
      ? null
      : (validation.error.issues[0]?.message ??
          "Cette question n'est pas valide.")
  }, [showInvalid, trimmed.length, value.length, validation])

  const describedBy = [
    showCounter ? counterId : null,
    showInvalid ? errorId : null,
  ]
    .filter(Boolean)
    .join(" ") || undefined

  const startVoiceRecognition = () => {
    const Constructor = getSpeechRecognitionConstructor()
    if (!Constructor) {
      toast.error("Vocal non supporté", {
        description: "Ton navigateur ne supporte pas la dictée vocale. Essaie Chrome ou Safari.",
      })
      return
    }
    if (recognitionRef.current) {
      recognitionRef.current.abort()
      recognitionRef.current = null
    }

    const recognition = new Constructor()
    recognition.lang = "fr-FR"
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ""
      if (transcript.trim()) {
        onValueChange(transcript.trim())
        textareaRef.current?.focus()
      }
    }

    recognition.onerror = (event) => {
      const code = event.error
      if (code === "no-speech" || code === "aborted") return
      if (code === "not-allowed" || code === "service-not-allowed") {
        toast.error("Micro bloqué", {
          description: "Autorise l'accès au micro dans les réglages du navigateur.",
        })
      } else {
        toast.error("Erreur vocale", { description: code })
      }
    }

    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
    }

    try {
      recognition.start()
      recognitionRef.current = recognition
      setIsListening(true)
    } catch {
      // start() peut throw si déjà actif
      setIsListening(false)
    }
  }

  const stopVoiceRecognition = () => {
    recognitionRef.current?.stop()
  }

  const handleMicClick = () => {
    if (isListening) {
      stopVoiceRecognition()
    } else if (voiceSupported) {
      startVoiceRecognition()
    } else {
      toast.info("Vocal non supporté", {
        description: "Essaie Chrome, Edge ou Safari pour la dictée vocale.",
      })
    }
  }

  const handleSubmit = () => {
    if (isValid && !isLoading) {
      if (isListening) stopVoiceRecognition()
      onSubmit(trimmed)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      handleSubmit()
      return
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      handleSubmit()
    }
  }

  const submitShortcutHint = `Envoyer · ${isMac ? "⌘" : "Ctrl"} + Entrée`
  const stopAvailable = isLoading && typeof onStop === "function"

  const handleStopClick = () => {
    onStop?.()
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
      aria-busy={isLoading}
      className={cn(
        "mx-auto w-full",
        sticky ? "sticky bottom-0 z-30 max-w-[780px] px-4 pb-4 pt-2 sm:pb-6" : "max-w-[780px]",
        className,
      )}
    >
      <div className="relative">
        {auDessus && <div className="absolute bottom-full left-1/2 mb-3 -translate-x-1/2">{auDessus}</div>}
        {impact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-12 -z-10 rounded-[3rem] bg-[radial-gradient(circle_at_50%_45%,rgb(31_63_181_/0.07),rgb(229_90_60_/0.05)_45%,transparent_75%)] blur-2xl"
          />
        )}

        <div
          className={cn(
            "relative flex flex-col gap-1.5 rounded-[20px] border border-border bg-paper transition-all duration-300",
            impact ? "p-[14px] shadow-[0_1px_0_rgba(0,0,0,0.02),0_8px_24px_rgba(20,15,5,0.04)]" : "p-[10px] shadow-[0_1px_0_rgba(0,0,0,0.02),0_2px_8px_rgba(20,15,5,0.03)]",
            "focus-within:border-primary/40 focus-within:shadow-[0_2px_0_rgba(31,63,181,0.04),0_12px_32px_-12px_rgba(31,63,181,0.18)]",
          )}
        >
          <textarea
            id={fieldId}
            ref={textareaRef}
            name="question"
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            maxLength={MAX_LENGTH}
            minLength={MIN_LENGTH}
            required
            rows={impact ? 3 : 1}
            aria-label="Votre question d'orientation"
            aria-describedby={describedBy}
            aria-invalid={showInvalid}
            className={cn(
              "w-full resize-none border-0 bg-transparent px-2 leading-relaxed text-ink outline-none [field-sizing:content] placeholder:text-muted-foreground",
              impact ? "min-h-[88px] py-2.5 text-[16px] sm:text-[17px]" : "min-h-[30px] py-1.5 text-[15px]",
            )}
            style={{ maxHeight: impact ? "18rem" : "12rem" }}
          />

          {/* Bottom action row */}
          <div className="flex items-center justify-between gap-2 pt-1.5">
            <div className="flex items-center gap-2.5">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      onClick={handleMicClick}
                      disabled={isLoading}
                      aria-label={
                        isListening
                          ? "Arrêter la dictée vocale"
                          : voiceSupported
                            ? "Poser ma question à la voix"
                            : "Dictée vocale non supportée par ce navigateur"
                      }
                      className={cn(
                        "focus-ring-strong relative flex size-9 shrink-0 items-center justify-center rounded-lg text-primary transition-all",
                        "disabled:cursor-not-allowed disabled:opacity-60",
                        "active:scale-95",
                        isListening
                          ? "animate-mic-listening bg-accent text-accent-foreground"
                          : "bg-soft hover:bg-soft/80",
                        !voiceSupported && !isListening && "opacity-60",
                      )}
                    />
                  }
                >
                  <Mic aria-hidden="true" className="size-[17px]" />
                </TooltipTrigger>
                <TooltipContent>
                  {isListening
                    ? "Arrêter la dictée"
                    : voiceSupported
                      ? "Dicter ma question"
                      : "Vocal non supporté"}
                </TooltipContent>
              </Tooltip>

              <span className="hidden items-center gap-2 text-[12px] text-muted-foreground sm:inline-flex">
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#22a06b]" />
                Sources officielles uniquement
              </span>
            </div>

            {stopAvailable ? (
              // Mode "Stop generation" — remplace temporairement Submit pendant
              // que le stream SSE est en cours. Icône Square + style destructive
              // subtle. Click → onStop() → AbortController.abort() côté home-chat.
              // D3 "Premium & Distinctif" — apparition blur + scale crossfade signature.
              <motion.div
                key="stop"
                initial={{ opacity: 0, scale: 0.92, filter: "blur(3px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.92, filter: "blur(3px)" }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={handleStopClick}
                        aria-label="Arrêter la génération en cours"
                        className={cn(
                          "focus-ring-strong relative flex size-9 shrink-0 items-center justify-center rounded-[10px] transition-all",
                          "active:scale-95",
                          "bg-destructive/15 text-destructive hover:bg-destructive/25",
                        )}
                      />
                    }
                  >
                    <Square
                      aria-hidden="true"
                      className="size-[14px] fill-current stroke-[2.2]"
                    />
                  </TooltipTrigger>
                  <TooltipContent>Arrêter la génération</TooltipContent>
                </Tooltip>
              </motion.div>
            ) : (
              // D3 signature crossfade Submit ↔ Stop. Mêmes valeurs blur+scale
              // mais ENTRÉE plus rapide (300ms) pour réactivité retour idle.
              <motion.div
                key="submit"
                initial={{ opacity: 0, scale: 0.92, filter: "blur(3px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.92, filter: "blur(3px)" }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="submit"
                        disabled={!isValid || isLoading}
                        aria-label={isLoading ? "OrientAI réfléchit" : submitShortcutHint}
                        className={cn(
                          "focus-ring-strong relative flex size-9 shrink-0 items-center justify-center rounded-[10px] transition-all",
                          "disabled:cursor-not-allowed",
                          "active:scale-95",
                          isValid && !isLoading
                            ? "bg-primary text-primary-foreground hover:opacity-95"
                            : "bg-soft text-muted-foreground",
                        )}
                      />
                    }
                  >
                    {isLoading ? (
                      <span
                        aria-hidden="true"
                        className="size-3 animate-pulse rounded-full bg-primary-foreground"
                      />
                    ) : (
                      <ArrowUp aria-hidden="true" className="size-[17px] stroke-[2.2]" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent>{submitShortcutHint}</TooltipContent>
                </Tooltip>
              </motion.div>
            )}
          </div>
        </div>

        {showCounter && (
          <p
            id={counterId}
            aria-live="polite"
            aria-atomic="true"
            className={cn(
              "mt-2 text-right text-[11px]",
              remaining < 0
                ? "text-destructive"
                : remaining < 30
                  ? "text-amber-700"
                  : "text-muted-foreground",
            )}
          >
            {remaining < 0
              ? `${Math.abs(remaining)} caractère${Math.abs(remaining) === 1 ? "" : "s"} de trop`
              : `${remaining} caractère${remaining === 1 ? "" : "s"} restant${remaining === 1 ? "" : "s"}`}
          </p>
        )}

        {showInvalid && errorMessage && (
          <p
            id={errorId}
            role="alert"
            className="mt-2 text-[12px] font-medium text-destructive"
          >
            {errorMessage}
          </p>
        )}

        {isListening && (
          <p role="status" className="mt-2 text-center text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-accent" />
              On t&apos;écoute… parle à voix haute en français.
            </span>
          </p>
        )}
      </div>
    </form>
  )
}
