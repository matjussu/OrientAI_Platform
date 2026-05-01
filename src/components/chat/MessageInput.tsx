/**
 * MessageInput — Textarea pour poser une question à OrientAI.
 *
 * Deux modes visuels :
 * - `sticky` (default true)  : ancré bottom de la zone chat
 * - `impact` (default false) : card plus large + textarea plus haut, halo ambient,
 *                              placement central pour l'empty state
 *
 * Bouton submit polymorphe :
 * - Aucun caractère + Speech API supporté → icône Mic (déclenche la dictée vocale)
 * - Aucun caractère + Speech API absent   → bouton désactivé (tooltip explicatif)
 * - En cours de dictée                     → icône Mic avec ring pulsant + halo Corail
 * - Au moins un caractère valide           → rond Corail + flèche blanche (submit)
 *
 * - Validation Zod live via QuestionInputSchema (3-500 caractères).
 * - Autosize via CSS `field-sizing: content` (fallback min/max-h).
 * - Raccourci Cmd/Ctrl+Enter (titre du bouton submit).
 */
"use client"

import {
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { ArrowUp, Mic } from "lucide-react"
import { toast } from "sonner"

import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { QuestionInputSchema } from "@/lib/api/schemas"

const QuestionFieldSchema = QuestionInputSchema.shape.question
const MAX_LENGTH = 500
const MIN_LENGTH = 3
const COUNTER_VISIBLE_THRESHOLD = 100

// SpeechRecognition est exposé directement (Firefox NON, Chrome/Edge/Safari OUI).
// Les types ne sont pas dans lib.dom.d.ts standard → minimal declarations locales.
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
  value: string
  onValueChange: (next: string) => void
  onSubmit: (question: string) => void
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
  isLoading = false,
  autoFocus = false,
  sticky = true,
  impact = false,
  placeholder = "Décris ta situation, ton doute, ton envie. Plus c'est précis, plus la réponse est utile.",
  className,
}: MessageInputProps) {
  const fieldId = useId()
  const counterId = useId()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const [isMac, setIsMac] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(false)
  const [isListening, setIsListening] = useState(false)

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus()
    if (typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.userAgent)) {
      setIsMac(true)
    }
    setVoiceSupported(getSpeechRecognitionConstructor() !== null)

    return () => {
      recognitionRef.current?.abort()
    }
  }, [autoFocus])

  const trimmed = value.trim()
  const isValid = QuestionFieldSchema.safeParse(trimmed).success
  const remaining = MAX_LENGTH - value.length
  const showCounter = remaining < COUNTER_VISIBLE_THRESHOLD
  const showInvalid = value.length > 0 && !isValid
  const isEmpty = trimmed.length === 0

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

  const handleSubmit = () => {
    if (isValid && !isLoading) {
      if (isListening) stopVoiceRecognition()
      onSubmit(trimmed)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      handleSubmit()
    }
  }

  const submitShortcutHint = `Envoyer · ${isMac ? "⌘" : "Ctrl"} + Entrée`
  const buttonMode: "submit" | "voice" | "voice-listening" | "voice-disabled" = isEmpty
    ? isListening
      ? "voice-listening"
      : voiceSupported
        ? "voice"
        : "voice-disabled"
    : "submit"

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
      aria-busy={isLoading}
      className={cn(
        "mx-auto w-full",
        sticky ? "sticky bottom-0 z-30 max-w-3xl px-4 pb-4 pt-2 sm:pb-6" : "max-w-4xl",
        className,
      )}
    >
      <div className="relative">
        {impact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-12 -z-10 rounded-[3rem] bg-[radial-gradient(circle_at_50%_45%,oklch(0.3_0.1_257/0.07),oklch(0.73_0.17_36/0.05)_45%,transparent_75%)] blur-2xl"
          />
        )}

        <div
          className={cn(
            "group/input relative flex items-end gap-3 rounded-3xl border bg-background transition-all duration-300",
            impact
              ? "border-primary/15 p-3 shadow-[0_2px_0_oklch(0.3_0.1_257/0.04),0_24px_60px_-20px_oklch(0.3_0.1_257/0.25)]"
              : "border-primary/15 p-2 shadow-[0_1px_0_oklch(0.3_0.1_257/0.05),0_8px_24px_-12px_oklch(0.3_0.1_257/0.18)]",
            "focus-within:border-primary/35",
            impact
              ? "focus-within:shadow-[0_2px_0_oklch(0.3_0.1_257/0.06),0_32px_80px_-20px_oklch(0.3_0.1_257/0.32)]"
              : "focus-within:shadow-[0_2px_0_oklch(0.3_0.1_257/0.08),0_12px_32px_-12px_oklch(0.3_0.1_257/0.28)]",
          )}
        >
          <label htmlFor={fieldId} className="sr-only">
            Ta question d&apos;orientation
          </label>
          <Textarea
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
            rows={1}
            aria-describedby={showCounter ? counterId : undefined}
            aria-invalid={showInvalid}
            className={cn(
              "flex-1 resize-none border-0 bg-transparent px-3 leading-relaxed shadow-none [field-sizing:content] focus-visible:ring-0 focus-visible:ring-offset-0",
              impact
                ? "min-h-[120px] py-4 text-[17px] sm:text-lg"
                : "min-h-[44px] py-2.5 text-base",
            )}
            style={{ maxHeight: impact ? "16rem" : "12rem" }}
          />

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type={buttonMode === "submit" ? "submit" : "button"}
                  onClick={() => {
                    if (buttonMode === "submit") return // form onSubmit handle
                    if (buttonMode === "voice") startVoiceRecognition()
                    if (buttonMode === "voice-listening") stopVoiceRecognition()
                    if (buttonMode === "voice-disabled") {
                      toast.info("Vocal non supporté", {
                        description:
                          "Essaie Chrome, Edge ou Safari pour la dictée vocale.",
                      })
                    }
                  }}
                  disabled={isLoading || (buttonMode === "voice-disabled" && false)}
                  aria-label={
                    isLoading
                      ? "OrientAI réfléchit"
                      : buttonMode === "submit"
                        ? submitShortcutHint
                        : buttonMode === "voice"
                          ? "Poser ma question à la voix"
                          : buttonMode === "voice-listening"
                            ? "Arrêter la dictée vocale"
                            : "Dictée vocale non supportée par ce navigateur"
                  }
                  className={cn(
                    "relative flex shrink-0 items-center justify-center rounded-full transition-all",
                    impact ? "size-12" : "size-10",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    "disabled:cursor-not-allowed disabled:opacity-60",
                    "active:scale-95",
                    buttonMode === "submit" &&
                      "bg-accent text-accent-foreground shadow-sm hover:bg-accent/90",
                    buttonMode === "voice" &&
                      "border border-primary/20 bg-secondary/30 text-primary hover:border-primary/40 hover:bg-secondary/60",
                    buttonMode === "voice-listening" &&
                      "animate-mic-listening bg-accent text-accent-foreground",
                    buttonMode === "voice-disabled" &&
                      "border border-muted bg-muted/40 text-muted-foreground",
                  )}
                />
              }
            >
              {isLoading ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "animate-pulse rounded-full bg-accent-foreground",
                    impact ? "size-3.5" : "size-3",
                  )}
                />
              ) : buttonMode === "submit" ? (
                <ArrowUp aria-hidden="true" className={impact ? "size-5" : "size-5"} />
              ) : (
                <Mic aria-hidden="true" className={impact ? "size-5" : "size-4"} />
              )}
            </TooltipTrigger>
            <TooltipContent>
              {buttonMode === "submit"
                ? submitShortcutHint
                : buttonMode === "voice"
                  ? "Dicter ma question"
                  : buttonMode === "voice-listening"
                    ? "Arrêter la dictée"
                    : "Vocal non supporté"}
            </TooltipContent>
          </Tooltip>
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
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-muted-foreground",
            )}
          >
            {remaining < 0
              ? `${Math.abs(remaining)} caractère${Math.abs(remaining) === 1 ? "" : "s"} de trop`
              : `${remaining} caractère${remaining === 1 ? "" : "s"} restant${remaining === 1 ? "" : "s"}`}
          </p>
        )}

        {isListening && (
          <p
            role="status"
            className="mt-2 text-center text-xs text-muted-foreground"
          >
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
