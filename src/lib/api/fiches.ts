/**
 * Client du relais `GET /api/v2/fiches` (lot du panneau). Un seul appel par lot de 50 identifiants au plus, la limite
 * de la route du back. Tout échec (réseau, statut, réponse illisible) rend `null` : l'appelant affiche alors ce qu'il
 * sait déjà (instantané, trame), jamais un chiffre inventé (OrientIA docs/panneau/CONTRAT-panneau.md, section 5.5).
 */
import { FichesReponseSchema, type Fiche } from "@/lib/api/fiches-schemas"

export const MAX_IDS = 50

export interface ResultatFiches {
  fiches: Map<string, Fiche>
  inconnus: Set<string>
}

export async function chargerFiches(
  ids: string[],
  { signal, fetcher = fetch }: { signal?: AbortSignal; fetcher?: typeof fetch } = {},
): Promise<ResultatFiches | null> {
  const uniques = [...new Set(ids)]
  if (uniques.length === 0) return { fiches: new Map(), inconnus: new Set() }
  const resultat: ResultatFiches = { fiches: new Map(), inconnus: new Set() }
  try {
    for (let k = 0; k < uniques.length; k += MAX_IDS) {
      const lot = uniques.slice(k, k + MAX_IDS)
      const r = await fetcher(`/api/v2/fiches?ids=${encodeURIComponent(lot.join(","))}`, { signal })
      if (!r.ok) return null
      const parsed = FichesReponseSchema.safeParse(await r.json())
      if (!parsed.success) return null
      for (const f of parsed.data.fiches) resultat.fiches.set(f.id, f)
      for (const i of parsed.data.inconnus) resultat.inconnus.add(i)
    }
    return resultat
  } catch {
    return null
  }
}
