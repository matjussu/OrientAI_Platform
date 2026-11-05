/**
 * Ce que voit l'élève quand rien de neuf n'arrive du moteur (ordre 2026-11-02-1820, décision de Matteo 14073, OrientIA
 * docs/couverture/BACKLOG.md B364 et B365). Le temps réel d'un tour est inconnu : aucune progression ni pourcentage, seulement
 * une phrase qui dit ce qu'on sait.
 *
 * Un silence dure un appel du modèle : les étapes arrivent à la fin d'un appel qui demande un outil, puis plus rien jusqu'au
 * suivant. Mesure du 02/11 sur le plus long appel de chaque tour :
 * - recette v2t du 30/10, 118 tours (OrientIA results/multiversion/2026-10-30_recette_v2t/v2t__*.jsonl, `appels_modele`,
 *   servis par Mistral, limite de 120 s) : médiane 18,4 s, 75e centile 35,6 s, 90e centile 54,7 s, 95e centile 60,1 s, maximum
 *   69,9 s ; 49 % des tours atteignent 20 s, 6 % atteignent 60 s ;
 * - rejeu à 210 s, 14 tours choisis parmi les pires (results/demo/2026-11-02-v2v-rejeu-210/tours.json, chez Scaleway) : médiane
 *   26,0 s, maximum 78,0 s, et 137 s de silence pour V-INF-05.0, dont l'appel parti au plafond est relancé sans nouvelle étape.
 * Aucune mesure ne porte sur ce que ressent un élève : le seuil de 20 s reste un choix, celui de 60 s suit le « une minute »
 * de la première phrase. Pas de mesure en prod à 210 s à ce jour.
 */
import type { StreamEvent } from "@/lib/api/schemas"

export const SILENCE_MS = { premier: 20_000, second: 60_000 } as const

/**
 * Le second texte annonce la borne de la chaîne des délais : le moteur s'arrête à 210 s, la route à 240 s, soit 4 minutes au plus
 * (OrientIA docs/verificateur/temoin/image.txt, image v2v jouée le 02/11 ; à relire sur /health à la mise en prod).
 */
export const PHRASES_SILENCE = {
  premier: "Claire travaille encore. Cela peut prendre une minute.",
  second: "Cette question lui demande plus de temps, parfois jusqu'à 4 minutes. Gardez cette page ouverte.",
} as const

/** Ligne d'étape et phrase pendant que le tour abandonné finit, côté moteur (`fluxAvecReprise`). */
export const ETAPE_REPRISE = "Claire termine votre question précédente"
export const PHRASE_REPRISE = "La vôtre partira juste après, vous n'avez rien à faire."

export type NiveauSilence = "premier" | "second" | null

/**
 * Code du 409 (OrientIA src/api/server.py:311, relayé tel quel par la route du site). Le moteur tient le verrou d'une
 * conversation jusqu'à la fin de son fil, pas jusqu'à la fin de la lecture (src/api/v2.py `lancer`) : l'élève qui arrête
 * puis renvoie le reçoit tant que le tour abandonné n'a pas fini. Rejoué le 02/11 sur la vraie route, pipeline doublé : 409
 * pendant toute la durée du tour, puis 200.
 */
export const CODE_OCCUPEE = "CONVERSATION_OCCUPEE"
/** Même attente quand une autre conversation du même compte tient le verrou (docs/comptes/CONTRACT.md, 2.3 et section 8). */
export const CODE_COMPTE_OCCUPE = "COMPTE_OCCUPE"

/**
 * Pas entre deux tentatives. Chaque tentative compte dans le quota du moteur (server.py : 10 requêtes par minute, contrôlé
 * avant le verrou, donc aussi pour un 409) : 4 par minute en laissent 6. Une tentative ne coûte aucun appel au modèle tant
 * que le verrou est tenu.
 */
export const REPRISE_PAS_MS = 15_000

/**
 * Au-delà, le verrou ne devrait plus être tenu : la route coupe à 240 s (limite_tour.py). Un fil qui dépasserait n'a pas de
 * borne établie : la ligne de panne reprend alors la main, et l'élève réessaie quand il veut.
 */
export const REPRISE_PLAFOND_MS = 250_000

export function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resoudre, rejeter) => {
    const arret = () => {
      clearTimeout(t)
      rejeter(new DOMException("Aborted", "AbortError"))
    }
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", arret)
      resoudre()
    }, ms)
    if (signal?.aborted) arret()
    else signal?.addEventListener("abort", arret, { once: true })
  })
}

export interface OptionsReprise {
  signal?: AbortSignal
  /** Vrai pendant l'attente du verrou, faux dès que le moteur répond autre chose qu'un 409. */
  surReprise: (enReprise: boolean) => void
  pasMs?: number
  plafondMs?: number
  maintenant?: () => number
  attendre?: (ms: number, signal?: AbortSignal) => Promise<void>
  /** Injecté par le test de falsification ; le code réel partout ailleurs. */
  code?: string
}

/**
 * Relance le tour tant que la conversation est occupée, sans que l'appelant voie le 409. Passé le plafond, le 409 ressort comme
 * une erreur ordinaire. Un arrêt de l'élève pendant l'attente rejette en `AbortError`, comme pendant la lecture d'un flux.
 */
export async function* fluxAvecReprise(lancer: () => AsyncIterable<StreamEvent>, options: OptionsReprise): AsyncGenerator<StreamEvent, void, undefined> {
  const { signal, surReprise, pasMs = REPRISE_PAS_MS, plafondMs = REPRISE_PLAFOND_MS, maintenant = Date.now, attendre = pause, code = CODE_OCCUPEE } = options
  const debut = maintenant()
  let enReprise = false
  const poser = (v: boolean) => {
    if (v !== enReprise) surReprise(v)
    enReprise = v
  }
  for (;;) {
    let occupee: StreamEvent | null = null
    for await (const e of lancer()) {
      if (e.type === "error" && (e.code === code || e.code === CODE_COMPTE_OCCUPE)) {
        occupee = e
        break
      }
      poser(false)
      yield e
    }
    if (!occupee) {
      poser(false)
      return
    }
    if (maintenant() - debut >= plafondMs) {
      poser(false)
      yield occupee
      return
    }
    poser(true)
    await attendre(pasMs, signal)
  }
}
