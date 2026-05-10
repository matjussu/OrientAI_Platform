"use client"

import Link from "next/link"
import { Accessibility, Eye, Headphones, Pause, Type, Volume2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useA11yPrefs } from "@/hooks/use-a11y-prefs"
import { cn } from "@/lib/utils"

interface A11ySettingsProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface PrefDefinition {
  key: "dyslexiaMode" | "voiceOutput" | "streamingDisabled" | "falcMode"
  title: string
  description: string
  icon: typeof Accessibility
}

interface PrefSection {
  id: string
  label: string
  Icon: typeof Eye
  prefs: PrefDefinition[]
}

const SECTIONS: PrefSection[] = [
  {
    id: "lecture",
    label: "Lecture",
    Icon: Eye,
    prefs: [
      {
        key: "dyslexiaMode",
        title: "Mode dyslexie",
        description:
          "Police OpenDyslexic + espacement des lettres et interligne augmentés (recommandations BDA).",
        icon: Type,
      },
      {
        key: "falcMode",
        title: "Mode lecture facilitée",
        description:
          "Typographie agrandie, espacements aérés, boutons +tactile. La reformulation FALC automatique des réponses arrivera Sprint 14.",
        icon: Accessibility,
      },
    ],
  },
  {
    id: "audio",
    label: "Audio & animation",
    Icon: Headphones,
    prefs: [
      {
        key: "voiceOutput",
        title: "Synthèse vocale",
        description:
          "Affiche un bouton d'écoute sur chaque réponse OrientAI (voix française).",
        icon: Volume2,
      },
      {
        key: "streamingDisabled",
        title: "Désactiver l'effet machine à écrire",
        description:
          "Affiche les réponses d'un seul bloc (utile pour les lecteurs d'écran).",
        icon: Pause,
      },
    ],
  },
]

export function A11ySettings({ open, onOpenChange }: A11ySettingsProps) {
  const { prefs, togglePref, resetPrefs } = useA11yPrefs()

  const handleToggle = (key: PrefDefinition["key"]) => {
    const willEnable = !prefs[key]
    togglePref(key)

    if (key === "falcMode" && willEnable) {
      toast.info("Mode lecture facilitée activé", {
        description:
          "Affichage simplifié actif (typographie agrandie, espacements aérés). La reformulation FALC automatique des réponses arrivera Sprint 14.",
      })
    }
    if (key === "dyslexiaMode" && willEnable) {
      toast.info("Mode dyslexie activé", {
        description:
          "Police OpenDyslexic chargée. Espacements lettre/mot/ligne ajustés selon recommandations BDA.",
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
        className="flex w-[380px] flex-col gap-0 border-l border-border bg-paper p-0 sm:w-[420px]"
      >
        {/* Header — h1 cohérent avec le reste du site */}
        <SheetHeader className="border-b border-border bg-paper px-6 pt-6 pb-5">
          <SheetTitle className="font-heading text-[30px] font-bold leading-none tracking-[-0.02em] text-ink">
            Accessibilité
          </SheetTitle>
          <SheetDescription className="text-[13px] leading-relaxed text-muted-foreground">
            OrientAI vise la conformité{" "}
            <strong className="font-semibold text-ink/85">RGAA 4.1 niveau 2</strong>. Vos
            préférences sont stockées localement sur cet appareil.
          </SheetDescription>
        </SheetHeader>

        {/* Sections — 2 groupes (Lecture / Audio & animation) */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-7">
            {SECTIONS.map((section) => {
              const SectionIcon = section.Icon
              return (
                <section key={section.id} className="flex flex-col gap-2.5">
                  <h3 className="flex items-center gap-1.5 px-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <SectionIcon
                      aria-hidden="true"
                      className="size-3.5 text-primary/70"
                    />
                    {section.label}
                  </h3>
                  <ul className="flex flex-col gap-2.5">
                    {section.prefs.map((pref) => {
                      const Icon = pref.icon
                      const enabled = prefs[pref.key]
                      return (
                        <li
                          key={pref.key}
                          className={cn(
                            "rounded-[14px] border bg-paper p-4 transition-all duration-200",
                            enabled
                              ? "border-primary/40 shadow-[0_4px_14px_-4px_rgba(31,63,181,0.18)] ring-1 ring-inset ring-primary/10"
                              : "border-border hover:border-primary/30 hover:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.04)]",
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex size-9 shrink-0 items-center justify-center rounded-[10px] transition-colors duration-200",
                                enabled
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-soft text-primary",
                              )}
                            >
                              <Icon className="size-[17px]" />
                            </span>
                            <div className="flex flex-1 flex-col gap-1">
                              <p className="text-[14.5px] font-semibold leading-tight text-ink">
                                {pref.title}
                              </p>
                              <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                                {pref.description}
                              </p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              aria-label={`${enabled ? "Désactiver" : "Activer"} ${pref.title}`}
                              onClick={() => handleToggle(pref.key)}
                              className={cn(
                                "focus-ring-strong relative mt-0.5 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-300",
                                enabled ? "bg-primary" : "bg-soft",
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "inline-block size-5 rounded-full bg-paper shadow-[0_2px_4px_rgba(0,0,0,0.18)] transition-transform duration-300",
                                  enabled ? "translate-x-[22px]" : "translate-x-1",
                                )}
                              />
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
        </div>

        {/* Footer — bouton reset + tag RGAA */}
        <div className="flex items-center justify-between gap-3 border-t border-border bg-soft/30 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetPrefs}
            className="text-[12.5px] font-medium"
          >
            Tout réinitialiser
          </Button>
          <Link
            href="/accessibilite"
            onClick={() => onOpenChange(false)}
            className="focus-ring-strong rounded-sm text-right text-[11px] font-medium leading-tight text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary"
          >
            RGAA 4.1 · partiellement conforme
            <span className="block text-[10px] opacity-80">
              Voir la déclaration →
            </span>
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  )
}
