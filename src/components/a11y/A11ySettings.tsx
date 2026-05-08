"use client"

import { Accessibility, Headphones, Pause, Type, Volume2 } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useA11yPrefs } from "@/hooks/use-a11y-prefs"

interface A11ySettingsProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface PrefDefinition {
  key: "dyslexiaMode" | "voiceOutput" | "streamingDisabled" | "falcMode"
  title: string
  description: string
  icon: typeof Accessibility
  status: "preview" | "ready"
  badgeLabel: string
}

const PREFS: PrefDefinition[] = [
  {
    key: "dyslexiaMode",
    title: "Mode lecture dyslexie",
    description:
      "Augmente l'espacement des lettres et l'interligne pour faciliter la lecture. La police OpenDyslexic arrive Sprint 13.",
    icon: Type,
    status: "preview",
    badgeLabel: "Aperçu",
  },
  {
    key: "voiceOutput",
    title: "Synthèse vocale",
    description:
      "Affiche un bouton de lecture sur chaque réponse pour l'écouter à voix haute (voix française).",
    icon: Volume2,
    status: "preview",
    badgeLabel: "Aperçu",
  },
  {
    key: "streamingDisabled",
    title: "Désactiver l'effet machine à écrire",
    description:
      "Affiche les réponses d'un seul bloc plutôt qu'au fil de l'eau (utile pour les lecteurs d'écran).",
    icon: Pause,
    status: "preview",
    badgeLabel: "Aperçu",
  },
  {
    key: "falcMode",
    title: "Mode FALC",
    description:
      "Facile À Lire et à Comprendre. Active une typographie plus grande et un affichage aéré pour faciliter la lecture. La reformulation automatique des réponses (phrases courtes, vocabulaire usuel) arrive Sprint 14.",
    icon: Accessibility,
    status: "preview",
    badgeLabel: "Aperçu",
  },
]

export function A11ySettings({ open, onOpenChange }: A11ySettingsProps) {
  const { prefs, togglePref, resetPrefs } = useA11yPrefs()

  const handleToggle = (key: PrefDefinition["key"], pref: PrefDefinition) => {
    const willEnable = !prefs[key]
    togglePref(key)

    if (pref.status === "ready") {
      toast.info(`${pref.title} : préférence enregistrée`, {
        description: `Logique active dès le ${pref.badgeLabel} (en cours).`,
      })
      return
    }

    // Toasts contextuels pour les toggles dont la logique réelle arrive plus tard
    if (key === "falcMode" && willEnable) {
      toast.info("Mode FALC activé", {
        description:
          "Affichage simplifié actif (typographie agrandie, espacements aérés). La reformulation automatique des réponses arrive Sprint 14.",
      })
    }
    if (key === "voiceOutput" && willEnable) {
      toast.info("Synthèse vocale activée", {
        description: "Un bouton de lecture apparaît sur chaque réponse OrientAI.",
      })
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-[340px] flex-col gap-0 sm:w-[400px]"
      >
        <SheetHeader>
          <div className="flex items-center gap-2">
            <Headphones aria-hidden="true" className="size-5 text-primary" />
            <SheetTitle className="font-heading text-lg text-primary">
              Accessibilité
            </SheetTitle>
          </div>
          <SheetDescription className="text-xs">
            OrientAI vise la conformité RGAA 4.1 niveau 2. Les préférences sont stockées
            sur cet appareil uniquement.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <ul className="flex flex-col gap-3">
            {PREFS.map((pref) => {
              const Icon = pref.icon
              const enabled = prefs[pref.key]
              return (
                <li
                  key={pref.key}
                  className="flex items-start gap-3 rounded-lg border border-primary/15 bg-secondary/15 p-3"
                >
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-primary/80"
                  />
                  <div className="flex flex-1 flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {pref.title}
                      </span>
                      <Badge
                        variant="outline"
                        className="border-primary/20 bg-background text-[10px] uppercase"
                      >
                        {pref.badgeLabel}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {pref.description}
                    </p>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`${enabled ? "Désactiver" : "Activer"} ${pref.title}`}
                      onClick={() => handleToggle(pref.key, pref)}
                      className="mt-2 inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-primary/20 bg-background p-0.5 transition-colors aria-checked:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                    >
                      <span
                        aria-hidden="true"
                        className="inline-block size-4 rounded-full transition-transform"
                        style={{
                          transform: enabled ? "translateX(20px)" : "translateX(0)",
                          background: enabled
                            ? "var(--accent-foreground)"
                            : "var(--muted-foreground)",
                        }}
                      />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-primary/10 bg-secondary/15 p-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetPrefs}
            className="text-xs"
          >
            Tout réinitialiser
          </Button>
          <p className="text-[10px] leading-tight text-muted-foreground/80">
            RGAA 4.1 · niveau 2 actionnable
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
