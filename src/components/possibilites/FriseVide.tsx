"use client"

/**
 * État 0 de « Mes possibilités » : l'état vide d'origine, auquel Matteo tient (frise en pointillés bac+1 à bac+5,
 * « Revenir à la conversation »). Dessin repris de `emptyFrise` de la maquette retenue du 02/10.
 */
import { useRouter } from "next/navigation"

const COLONNES = [0, 1, 2, 3, 4]

export function FriseVide({ illisible }: { illisible: boolean }) {
  const router = useRouter()
  return (
    <div className="flex flex-col items-center gap-3.5 px-2 py-7 text-center">
      <svg viewBox="0 0 520 150" aria-hidden="true" className="h-auto w-full max-w-[520px]">
        {COLONNES.map((k) => (
          <g key={k}>
            <line x1={40 + k * 96} y1="10" x2={40 + k * 96} y2="140" className="stroke-border" strokeDasharray="3 5" />
            <text x={88 + k * 96} y="22" textAnchor="middle" fontSize="10" className="fill-muted-foreground font-mono">
              BAC+{k + 1}
            </text>
          </g>
        ))}
        <rect x="46" y="44" width="276" height="34" rx="10" fill="none" className="stroke-border" strokeWidth="1.5" strokeDasharray="6 5" />
        <rect x="142" y="90" width="180" height="34" rx="10" fill="none" className="stroke-border" strokeWidth="1.5" strokeDasharray="6 5" />
        <rect
          x="334" y="90" width="180" height="34" rx="10" strokeWidth="1.5" strokeDasharray="6 5"
          className="fill-primary/10 stroke-primary motion-safe:animate-pulse"
        />
      </svg>
      <h2 className="font-heading text-[26px] italic leading-tight text-ink">Aucune formation enregistrée</h2>
      {illisible && (
        <p role="status" className="max-w-[44ch] rounded-lg bg-soft px-3 py-2 text-[13.5px] text-ink">
          Tes enregistrements n&apos;ont pas pu être relus sur ce navigateur.
        </p>
      )}
      <p className="m-0 max-w-[40ch] text-[14px] text-muted-foreground">
        Pendant la conversation, touche le signet à côté d&apos;une formation, ou « Enregistrer » dans sa fiche. Elle viendra
        se placer ici, à son année d&apos;études.
      </p>
      <button
        type="button"
        onClick={() => router.push("/")}
        className="focus-ring-strong inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Revenir à la conversation
      </button>
    </div>
  )
}
