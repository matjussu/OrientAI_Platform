"use client"

import { Check, ChevronDown } from "lucide-react"
import { useId, useState } from "react"

import type { Verification } from "@/lib/api/forme-schemas"
import { cn } from "@/lib/utils"

function pluriel(n: number, mot: string): string {
  return `${n} ${mot}${n > 1 ? "s" : ""}`
}

/** Libellé du bouton replié (contrat 5.2) ; null quand aucun outil n'a tourné : pas de ligne. */
export function libelleVerifie(v: Verification): string | null {
  if (v.fiches >= 1) return `Vérifié sur ${pluriel(v.fiches, "fiche")} officielle${v.fiches > 1 ? "s" : ""}`
  if (v.pages_procedure >= 1)
    return `Vérifié sur ${pluriel(v.pages_procedure, "page")} officielle${v.pages_procedure > 1 ? "s" : ""}`
  if (v.etapes.length >= 1) return `${pluriel(v.etapes.length, "recherche")} faite${v.etapes.length > 1 ? "s" : ""}`
  return null
}

/**
 * Ligne « Vérifié » : le loader replié une fois la réponse arrivée (contrat 5.2). Dépliée, elle montre chaque étape
 * avec son résultat ou son erreur, puis le nombre de chiffres vérifiés. Ouverte d'office quand la réponse affirme une
 * absence (R6, `verification.ouvrir`) : l'élève voit ce qui a été cherché.
 */
export function VerifieLigne({ verification }: { verification: Verification }) {
  const [ouvert, setOuvert] = useState(verification.ouvrir)
  const id = useId()
  const libelle = libelleVerifie(verification)
  if (!libelle) return null
  return (
    <div className="flex flex-col gap-2" data-testid="verifie">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((o) => !o)}
        className="focus-ring-strong inline-flex w-fit items-center gap-1.5 rounded-md text-[12.5px] font-medium text-muted-foreground hover:text-ink"
      >
        <Check aria-hidden="true" className="size-3.5 text-primary" />
        {libelle}
        <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform", ouvert && "rotate-180")} />
      </button>
      <div id={id} hidden={!ouvert} className="rounded-lg border border-border bg-soft/60 px-3.5 py-3">
        <ol className="flex flex-col gap-1.5 text-[12.5px] leading-snug">
          {verification.etapes.map((e) => (
            <li key={e.n} className="flex flex-col">
              <span className="text-ink">{e.texte.charAt(0).toUpperCase() + e.texte.slice(1)}</span>
              {e.texte_fin ? (
                <span className={cn("text-[12px]", e.erreur ? "text-accent" : "text-muted-foreground")}>
                  {e.texte_fin.charAt(0).toUpperCase() + e.texte_fin.slice(1)}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        {verification.chiffres_verifies > 0 && (
          <p className="mt-2 text-[12px] text-muted-foreground">
            {pluriel(verification.chiffres_verifies, "chiffre")} vérifié{verification.chiffres_verifies > 1 ? "s" : ""}{" "}
            dans les données officielles.
          </p>
        )}
      </div>
    </div>
  )
}
