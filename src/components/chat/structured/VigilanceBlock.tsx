"use client"

import { ShieldAlert } from "lucide-react"

import { cn } from "@/lib/utils"

import { NarrativeProse } from "./NarrativeProse"

interface VigilanceBlockProps {
  markdown: string
  className?: string
}

/**
 * Bloc "points de vigilance" - distinct des autres blocs, ton "a surveiller".
 *
 * Direction : pas un encart d'erreur rouge agressif (un point de vigilance n'est
 * pas une faute), mais un registre ambre sobre, coherent avec le
 * FaithfulnessWarning existant du projet. Surface ambre tres legere + icone
 * bouclier ultra-fine. PAS de border-left coloree (anti-pattern impeccable :
 * side-stripe) : on differencie par le fond teinte + l'icone, full ring discret.
 *
 * role="note" : c'est une mise en garde complementaire, pas une alerte
 * bloquante (pas de role="alert" qui interromprait le lecteur d'ecran).
 */
export function VigilanceBlock({ markdown, className }: VigilanceBlockProps) {
  return (
    <aside
      role="note"
      aria-label="Points de vigilance"
      className={cn(
        "flex gap-3 rounded-xl bg-amber-50/70 p-4 ring-1 ring-amber-300/40",
        className,
      )}
    >
      <ShieldAlert
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-amber-700"
        strokeWidth={1.75}
      />
      <div className="min-w-0 flex-1">
        {/* Override des couleurs prose vers le registre ambre pour ce bloc :
            le gras reste lisible (ambre fonce) plutot que primary bleu. */}
        <NarrativeProse
          className={cn(
            "prose-strong:text-amber-900 prose-a:text-amber-800",
            "text-amber-900 [&_p]:text-amber-900/90 [&_li]:text-amber-900/90",
            "prose-li:marker:text-amber-600",
          )}
        >
          {markdown}
        </NarrativeProse>
      </div>
    </aside>
  )
}
