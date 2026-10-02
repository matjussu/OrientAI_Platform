/**
 * Pied de réponse, une seule ligne discrète (OrientIA ordre 2026-10-02-1541, plan validé par Matteo 11210) : elle
 * remplace la liste à puces « Sources », qui répétait une à une les formations déjà montrées par les blocs.
 *
 * - Les pages de procédure (Légifrance, Parcoursup, ministère) ne vivent dans aucun bloc : elles sont listées, avec ou
 *   sans bloc. Mesure sur les 72 tours réels v2f du 01/10 : 16 des 55 réponses avec bloc et 6 des 17 sans bloc en
 *   citent ; sans cette ligne, elles n'auraient plus aucune source visible.
 * - Les fiches de formation n'y figurent que pour une réponse SANS bloc : avec un bloc, chaque chiffre porte déjà sa
 *   source et la fiche officielle.
 * - Aucune source : pas de ligne (11 des 72 tours, dont 1 avec bloc).
 */
import { getSourceField, type Source } from "@/lib/api/schemas"
import type { Formations } from "@/lib/api/forme-schemas"

export interface PiedSources {
  procedures: { titre: string; url: string | null }[]
  fiches: { id: string; nom: string; etablissement: string | null }[]
}

export function aDesBlocs(formations: Formations | undefined): boolean {
  return !!formations?.blocs.some((b) => b.formations.length > 0)
}

export function piedSources(sources: Source[] | undefined, avecBlocs: boolean): PiedSources | null {
  const procedures = new Map<string, { titre: string; url: string | null }>()
  const fiches = new Map<string, { id: string; nom: string; etablissement: string | null }>()
  for (const s of sources ?? []) {
    if (s.source === "procedure") {
      const url = getSourceField(s, "provenance") ?? null
      const titre = getSourceField(s, "titre") ?? getSourceField(s, "nom")
      if (titre) procedures.set(url ?? titre, { titre, url })
    } else if (!avecBlocs) {
      const id = getSourceField(s, "id")
      const nom = getSourceField(s, "nom")
      if (id && nom) fiches.set(id, { id, nom, etablissement: getSourceField(s, "etablissement") ?? null })
    }
  }
  if (procedures.size === 0 && fiches.size === 0) return null
  return { procedures: [...procedures.values()], fiches: [...fiches.values()] }
}

export function TextesOfficiels({ pied }: { pied: PiedSources }) {
  return (
    <div className="flex flex-col gap-1 text-[12.5px] leading-relaxed text-muted-foreground" data-testid="pied-sources">
      {pied.procedures.length > 0 && (
        <p>
          <span className="font-medium text-ink/80">Textes officiels : </span>
          {pied.procedures.map((p, k) => (
            <span key={p.url ?? p.titre}>
              {k > 0 ? " · " : ""}
              {p.url ? (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring-strong rounded underline decoration-border underline-offset-2 hover:text-ink"
                >
                  {p.titre}
                  <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
                </a>
              ) : (
                p.titre
              )}
            </span>
          ))}
        </p>
      )}
      {pied.fiches.length > 0 && (
        <p>
          <span className="font-medium text-ink/80">Fiches consultées : </span>
          {pied.fiches.map((f, k) => (
            <span key={f.id}>
              {k > 0 ? " · " : ""}
              {f.nom}
              {f.etablissement ? `, ${f.etablissement}` : ""}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}
