"use client"

import { Loader2, MessageSquare, RefreshCw, Search, Sparkles, Trash2 } from "lucide-react"
import { useEffect, useId, useMemo, useRef, useState } from "react"

import { TopicChips } from "@/components/booking/TopicChips"
import { useConversations } from "@/contexts/conversations-context"
import { useSummarize } from "@/hooks/use-summarize"
import { type ConversationContext } from "@/lib/booking/schemas"
import { type StoredConversation } from "@/lib/storage/conversations"
import { cn } from "@/lib/utils"

interface ConversationContextPickerProps {
  value: ConversationContext | null
  onChange: (next: ConversationContext | null) => void
}

/**
 * Étape 5 du booking — sélectionne le contexte transmis au conseiller :
 *   1. soit un résumé d'une conversation OrientAI passée (généré Mistral Small)
 *   2. soit un texte libre saisi à la main (fallback)
 *
 * Le résumé est régénérable et éditable. Le mode freeform reste accessible
 * via un accordéon — utile quand l'apprenant n'a pas encore discuté avec
 * OrientAI ou veut décrire un sujet hors conversation.
 */
export function ConversationContextPicker({
  value,
  onChange,
}: ConversationContextPickerProps) {
  const { conversations, hydrated } = useConversations()
  const { status, error, generate, reset } = useSummarize()

  const summaryEditableRef = useRef<HTMLTextAreaElement | null>(null)
  const autoSelectDoneRef = useRef(false)
  const radioGroupId = useId()
  const searchInputId = useId()
  const listLabelId = useId()

  const [searchQuery, setSearchQuery] = useState("")

  // Mode freeform forcé si l'utilisateur l'a choisi explicitement, OU si
  // hydraté + 0 conversation disponible (état initial vide gracieux).
  const initialFreeformOpen =
    value?.type === "freeform" || (hydrated && conversations.length === 0)
  const [freeformOpen, setFreeformOpen] = useState(initialFreeformOpen)

  // Conversation sélectionnée (vue dérivée du value parent)
  const selectedConversationId =
    value?.type === "conversation" ? value.conversationId : null

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId],
  )

  // Pré-sélection automatique de la conversation la plus récente au premier
  // mount, si l'utilisateur n'a encore rien choisi. Évite l'écran "vide" et
  // donne immédiatement un résultat utile (résumé pré-généré). Ne s'exécute
  // qu'une seule fois — si l'utilisateur efface manuellement, on respecte.
  useEffect(() => {
    if (autoSelectDoneRef.current) return
    if (!hydrated) return
    if (conversations.length === 0) return
    if (value !== null) {
      autoSelectDoneRef.current = true
      return
    }
    autoSelectDoneRef.current = true
    const mostRecent = conversations[0]
    onChange({
      type: "conversation",
      conversationId: mostRecent.id,
      conversationTitle: mostRecent.title,
      summary: "",
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, conversations.length])

  // PAS de génération automatique : le contenu de la conversation part vers
  // le service d'IA (Mistral) pour produire le résumé, donc l'envoi exige un
  // consentement explicite (RGPD, audience mineurs). La génération n'est
  // déclenchée QUE par le bouton du SummaryConsentPrompt ou par Régénérer.
  const needsConsent =
    !!selectedConversation &&
    status === "idle" &&
    !(value?.type === "conversation" && value.summary.length > 0)

  // Filtrage par search (titre + dernier message user, case-insensitive)
  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => {
      if (c.title.toLowerCase().includes(q)) return true
      const lastUserMsg = [...c.messages].reverse().find((m) => m.role === "user")
      return lastUserMsg?.content.toLowerCase().includes(q) ?? false
    })
  }, [conversations, searchQuery])

  async function generateSummaryFor(conversation: StoredConversation) {
    const messages = conversation.messages.slice(-20).map((m) => ({
      role: m.role,
      content: m.content,
    }))
    if (messages.length === 0) return

    const result = await generate({
      messages,
      conversationTitle: conversation.title,
      audience: "counselor",
    })

    if (result?.summary) {
      onChange({
        type: "conversation",
        conversationId: conversation.id,
        conversationTitle: conversation.title,
        summary: result.summary,
      })
    }
  }

  function handleSelectConversation(conversation: StoredConversation | null) {
    if (!conversation) {
      reset()
      onChange(null)
      return
    }

    setFreeformOpen(false)
    // Marque la sélection — le useEffect déclenchera la génération si nécessaire
    onChange({
      type: "conversation",
      conversationId: conversation.id,
      conversationTitle: conversation.title,
      summary: "", // sera rempli par la génération
    })
  }

  function handleRegenerate() {
    if (!selectedConversation) return
    void generateSummaryFor(selectedConversation)
  }

  function handleSummaryEdit(nextSummary: string) {
    if (!selectedConversation) return
    onChange({
      type: "conversation",
      conversationId: selectedConversation.id,
      conversationTitle: selectedConversation.title,
      summary: nextSummary,
    })
  }

  function handleFreeformChange(text: string, topicTag?: string) {
    onChange({
      type: "freeform",
      text,
      topicTag,
    })
  }

  const showSummary =
    status === "generating" ||
    status === "error" ||
    (value?.type === "conversation" && value.summary.length > 0)

  return (
    <div className="flex flex-col gap-4">
      {/* État vide gracieux — aucune conversation disponible */}
      {hydrated && conversations.length === 0 && (
        <div className="rounded-[12px] border border-dashed border-border bg-paper p-4">
          <div className="flex items-start gap-2.5">
            <MessageSquare
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <div className="text-[13px] leading-relaxed text-ink">
              <p className="font-medium">Aucune conversation OrientAI pour l&apos;instant.</p>
              <p className="mt-0.5 text-muted-foreground">
                Discutez d&apos;abord avec OrientAI pour générer un résumé automatique,
                ou décrivez votre sujet à la main ci-dessous.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Liste des conversations avec search + scroll */}
      {hydrated && conversations.length > 0 && (
        <fieldset className="flex flex-col gap-2.5">
          <legend id={listLabelId} className="mb-1 text-[12.5px] font-medium text-ink">
            Choisir une conversation à transmettre au conseiller
          </legend>

          {/* Search input — visible dès 4+ conversations (sinon overkill) */}
          {conversations.length >= 4 && (
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-[14px] -translate-y-1/2 text-muted-foreground"
              />
              <label htmlFor={searchInputId} className="sr-only">
                Rechercher dans tes conversations
              </label>
              <input
                id={searchInputId}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher dans tes conversations…"
                className="w-full rounded-[10px] border border-border bg-paper py-2 pl-9 pr-3 text-[13px] text-ink outline-none placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </div>
          )}

          {/* Container scroll — max 3 cards visibles puis scroll vertical.
              mask-image fade haut/bas pour signaler le scroll sans chrome. */}
          <div
            role="radiogroup"
            aria-labelledby={listLabelId}
            aria-describedby={radioGroupId}
            className={cn(
              "flex flex-col gap-2 overflow-y-auto pr-1",
              filteredConversations.length > 3 &&
                "max-h-[280px] [mask-image:linear-gradient(to_bottom,transparent_0,#000_12px,#000_calc(100%-12px),transparent_100%)]",
            )}
          >
            <span id={radioGroupId} className="sr-only" aria-live="polite">
              {searchQuery
                ? `${filteredConversations.length} conversation${filteredConversations.length > 1 ? "s" : ""} trouvée${filteredConversations.length > 1 ? "s" : ""}`
                : `${conversations.length} conversation${conversations.length > 1 ? "s" : ""} disponible${conversations.length > 1 ? "s" : ""}`}
            </span>
            {filteredConversations.length === 0 ? (
              <p className="rounded-[10px] border border-dashed border-border bg-paper px-3 py-4 text-center text-[12.5px] text-muted-foreground">
                Aucune conversation ne correspond à « {searchQuery} ».
              </p>
            ) : (
              filteredConversations.map((conversation) => (
                <ConversationCard
                  key={conversation.id}
                  conversation={conversation}
                  selected={conversation.id === selectedConversationId}
                  onSelect={() =>
                    handleSelectConversation(
                      conversation.id === selectedConversationId ? null : conversation,
                    )
                  }
                />
              ))
            )}
          </div>

          {/* Compteur — info de scope sans pollution visuelle */}
          <p className="text-[11.5px] text-muted-foreground">
            {searchQuery
              ? `${filteredConversations.length} sur ${conversations.length} conversation${conversations.length > 1 ? "s" : ""}`
              : `${conversations.length} conversation${conversations.length > 1 ? "s" : ""} · triées par date`}
          </p>
        </fieldset>
      )}

      {/* Consentement explicite avant l'envoi de la conversation au service
          de résumé (RGPD : rien ne part sans action utilisateur) */}
      {needsConsent && (
        <SummaryConsentPrompt
          onAccept={() => {
            if (selectedConversation) void generateSummaryFor(selectedConversation)
          }}
        />
      )}

      {/* Résumé Mistral pour le conseiller */}
      {showSummary && (
        <SummaryPreview
          status={status}
          error={error?.message ?? null}
          summary={
            value?.type === "conversation" ? value.summary : ""
          }
          onEdit={handleSummaryEdit}
          onRegenerate={handleRegenerate}
          onClear={() => handleSelectConversation(null)}
          textareaRef={summaryEditableRef}
        />
      )}

      {/* Fallback freeform — accordéon */}
      <FreeformFallback
        open={freeformOpen}
        onToggle={(next) => {
          setFreeformOpen(next)
          if (next && value?.type !== "freeform") {
            handleSelectConversation(null)
            handleFreeformChange("", undefined)
          }
        }}
        value={value?.type === "freeform" ? value : null}
        onChange={handleFreeformChange}
        hasConversations={conversations.length > 0}
      />
    </div>
  )
}

interface ConversationCardProps {
  conversation: StoredConversation
  selected: boolean
  onSelect: () => void
}

function ConversationCard({ conversation, selected, onSelect }: ConversationCardProps) {
  const lastUserMessage = useMemo(
    () => [...conversation.messages].reverse().find((m) => m.role === "user"),
    [conversation.messages],
  )

  const messageCount = conversation.messages.length
  const updatedRelative = formatRelativeDate(conversation.updatedAt)

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "group flex flex-col gap-1.5 rounded-[12px] border bg-paper p-3.5 text-left transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-primary/[0.04] shadow-[0_4px_18px_-8px_rgba(31,63,181,0.35)]"
          : "border-border hover:border-primary/40",
      )}
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
            selected
              ? "border-primary bg-primary"
              : "border-muted-foreground/30 bg-paper",
          )}
        >
          {selected && (
            <span className="size-[8px] rounded-full bg-primary-foreground motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-ink">
            {conversation.title}
          </p>
          {lastUserMessage && (
            <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">
              {lastUserMessage.content}
            </p>
          )}
          <p className="mt-1.5 text-[11.5px] text-muted-foreground">
            {messageCount} message{messageCount > 1 ? "s" : ""} · {updatedRelative}
          </p>
        </div>
      </div>
    </button>
  )
}

interface SummaryConsentPromptProps {
  onAccept: () => void
}

/**
 * Gate de consentement RGPD avant génération du résumé conseiller.
 * Dit clairement ce qui part, où, et pour quoi faire — vocabulaire lycéen,
 * pas de jargon juridique. Rien n'est envoyé tant que le bouton n'est pas
 * cliqué (l'alternative main levée reste l'accordéon freeform en dessous).
 */
function SummaryConsentPrompt({ onAccept }: SummaryConsentPromptProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-border bg-paper p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300">
      <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
        <Sparkles aria-hidden="true" className="size-[13px] text-primary" />
        Résumé pour le conseiller
      </p>
      <p className="text-[13px] leading-relaxed text-ink">
        Pour préparer le rendez-vous, OrientAI peut résumer cette conversation.
        Les derniers messages seront envoyés à notre service d&apos;IA pour
        générer le résumé, que vous pourrez relire et modifier avant envoi au
        conseiller. Rien n&apos;est transmis sans votre accord.
      </p>
      <div>
        <button
          type="button"
          onClick={onAccept}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-primary px-3.5 py-2 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Sparkles aria-hidden="true" className="size-[13px]" />
          J&apos;accepte, générer le résumé
        </button>
      </div>
    </div>
  )
}

interface SummaryPreviewProps {
  status: "idle" | "generating" | "success" | "error"
  error: string | null
  summary: string
  onEdit: (next: string) => void
  onRegenerate: () => void
  onClear: () => void
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
}

function SummaryPreview({
  status,
  error,
  summary,
  onEdit,
  onRegenerate,
  onClear,
  textareaRef,
}: SummaryPreviewProps) {
  const isGenerating = status === "generating"
  const isError = status === "error"
  const summaryId = useId()

  return (
    <div
      aria-busy={isGenerating}
      className={cn(
        "flex flex-col gap-2.5 rounded-[12px] border bg-paper p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300",
        isError ? "border-destructive/40" : "border-border",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
          <Sparkles aria-hidden="true" className="size-[13px] text-primary" />
          Résumé pour le conseiller
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-paper px-2.5 py-1.5 text-[12px] font-medium text-ink transition-colors hover:border-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Régénérer le résumé"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-[12px]", isGenerating && "animate-spin")}
            />
            Régénérer
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={isGenerating}
            className="inline-flex size-[28px] items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Effacer le résumé et changer de conversation"
          >
            <Trash2 aria-hidden="true" className="size-[13px]" />
          </button>
        </div>
      </div>

      {isGenerating ? (
        <SummarySkeleton />
      ) : isError ? (
        <div role="alert" className="text-[13px] text-destructive">
          {error ?? "Une erreur est survenue."}
          <button
            type="button"
            onClick={onRegenerate}
            className="ml-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            Réessayer
          </button>
        </div>
      ) : (
        <>
          <label htmlFor={summaryId} className="sr-only">
            Résumé éditable transmis au conseiller
          </label>
          <textarea
            id={summaryId}
            ref={textareaRef}
            value={summary}
            onChange={(e) => onEdit(e.target.value)}
            rows={5}
            aria-live="polite"
            className="w-full resize-y rounded-[10px] border border-border bg-background p-3 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <p className="text-[11.5px] leading-snug text-muted-foreground">
            Vous pouvez modifier ce résumé avant qu&apos;il ne soit transmis au
            conseiller. Il restera confidentiel.
          </p>
        </>
      )}
    </div>
  )
}

function SummarySkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Génération du résumé en cours"
      className="flex flex-col gap-2 py-1"
    >
      <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-[14px] animate-spin text-primary" />
        Génération du résumé…
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="h-3 w-[92%] animate-pulse rounded bg-soft" />
        <div className="h-3 w-[85%] animate-pulse rounded bg-soft" />
        <div className="h-3 w-[78%] animate-pulse rounded bg-soft" />
        <div className="h-3 w-[60%] animate-pulse rounded bg-soft" />
      </div>
    </div>
  )
}

interface FreeformFallbackProps {
  open: boolean
  onToggle: (next: boolean) => void
  value: { text: string; topicTag?: string } | null
  onChange: (text: string, topicTag?: string) => void
  hasConversations: boolean
}

function FreeformFallback({
  open,
  onToggle,
  value,
  onChange,
  hasConversations,
}: FreeformFallbackProps) {
  const textId = useId()
  const text = value?.text ?? ""
  const topicTag = value?.topicTag

  return (
    <details
      open={open}
      onToggle={(e) => onToggle(e.currentTarget.open)}
      className={cn(
        "rounded-[12px] border bg-paper transition-colors",
        open ? "border-border" : "border-border/60",
      )}
    >
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center justify-between gap-2 rounded-[12px] px-4 py-3 text-[13px] font-medium text-ink transition-colors hover:bg-soft/40",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          "[&::-webkit-details-marker]:hidden",
        )}
      >
        <span>
          {hasConversations
            ? "Pas la conversation que vous cherchez ? Décrire à la main"
            : "Décrire votre sujet à la main"}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "ml-2 text-muted-foreground transition-transform duration-200",
            open ? "rotate-180" : "rotate-0",
          )}
        >
          ▾
        </span>
      </summary>

      <div className="flex flex-col gap-3 px-4 pb-4 pt-1">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={textId} className="text-[12.5px] font-medium text-ink">
            Votre sujet
          </label>
          <textarea
            id={textId}
            value={text}
            onChange={(e) => onChange(e.target.value, topicTag)}
            rows={3}
            placeholder="Décrivez votre situation et vos questions en quelques lignes."
            className="w-full resize-y rounded-[10px] border border-border bg-background p-3 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-muted-foreground focus:border-ink focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-muted-foreground">
            Catégorie (optionnel)
          </span>
          <TopicChips
            selected={topicTag ?? null}
            onSelect={(tag) => onChange(text, tag ?? undefined)}
          />
        </div>
      </div>
    </details>
  )
}

/**
 * Format relatif court : "il y a 2 jours", "à l'instant", "il y a 3h".
 * Volontairement minimaliste — Intl.RelativeTimeFormat est overkill ici.
 */
function formatRelativeDate(iso: string): string {
  const now = Date.now()
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return ""
  const diffMs = now - then
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `il y a ${days} jour${days > 1 ? "s" : ""}`
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return `il y a ${weeks} sem`
  const months = Math.floor(days / 30)
  return `il y a ${months} mois`
}
