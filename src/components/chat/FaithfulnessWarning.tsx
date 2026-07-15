"use client"

import { AlertTriangle } from "lucide-react"

interface FaithfulnessWarningProps {
  score: number
  verdict?: "FIDELE" | "INFIDELE"
}

// Seuil calibre sur la distribution reelle du honesty_score backend
// (batterie baseline 404 reponses : min 0.85, mediane 1.00, 2% sous 0.90).
// Le score part de 1.0 et perd 0.02-0.15 par warning : 0.90 = au moins deux
// signaux doux cumules. L'ancien seuil 0.30 etait inatteignable (0/404).
// Les cas graves (claim hors corpus, regle bloquante) arrivent deja avec
// verdict INFIDELE, teste independamment du score.
const SCORE_WARN_THRESHOLD = 0.9

export function FaithfulnessWarning({ score, verdict }: FaithfulnessWarningProps) {
  if (score >= SCORE_WARN_THRESHOLD && verdict !== "INFIDELE") return null

  return (
    <aside
      role="note"
      aria-label="Avertissement sur la fidélité de la réponse"
      className="flex items-start gap-3 rounded-lg border border-amber-300/50 bg-amber-50 p-4 text-sm dark:border-amber-500/30 dark:bg-amber-950/30"
    >
      <AlertTriangle
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400"
      />
      <div className="flex flex-col gap-1 text-amber-900 dark:text-amber-100">
        <p className="font-medium">Cette réponse contient des éléments à vérifier.</p>
        <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-200/90">
          Le score de fidélité aux sources est de <strong>{Math.round(score * 100)}%</strong>.
          Recoupe avec ton{" "}
          <abbr
            title="Centre d'Information et d'Orientation, gratuit dans ton lycée"
            className="cursor-help"
          >
            CIO
          </abbr>{" "}
          (Centre d&apos;Information et d&apos;Orientation, gratuit dans ton lycée)
          ou{" "}
          <a
            href="https://www.onisep.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring-strong rounded-sm underline underline-offset-2 hover:text-amber-950 focus-visible:text-amber-950 dark:hover:text-amber-50 dark:focus-visible:text-amber-50"
          >
            onisep.fr
            <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
          </a>{" "}
          avant toute décision.
        </p>
      </div>
    </aside>
  )
}
