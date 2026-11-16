/**
 * Relais de la reprise et de l'arrêt (contrat docs/reponse-retrouvee/CONTRACT.md, 6 et 6.1 ; lot S2 de l'ordre 2026-11-16-1105).
 *
 * L'élève revient : son navigateur envoie la conversation et la `tour_cle` de sa question. Le relais retrouve le sujet par l'identité de
 * l'appel (cookie de session ou de visiteur), recalcule le `tour_id` avec le secret du sujet, et signe un billet à usage `reprise` : une
 * `tour_cle` volée ne sert à rien sous une autre identité. Aucune réservation, aucun décompte.
 */
import { z } from "zod"

import { billetDuTour, entreeAdresse, type ClasseBillet } from "@/lib/comptes/billet"
import { solderIntrouvable } from "@/lib/comptes/compteur"
import { identiteDe } from "@/lib/comptes/identite"
import { compteurActif } from "@/lib/comptes/interrupteur"

import { repriseOuverte } from "./interrupteur"

export const DemandeRepriseSchema = z.object({
  conversation_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  tour_cle: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
})

const json = (corps: unknown, statut: number) => new Response(JSON.stringify(corps), { status: statut, headers: { "content-type": "application/json", "cache-control": "no-store" } })
const erreur = (statut: number, code: string, message: string, requestId: string) => json({ error: message, code, request_id: requestId }, statut)

/** Le billet de la reprise ou de l'arrêt ; null sans secrets, ou pour un visiteur neuf (sans cookie, il n'a aucun tour à reprendre). */
export async function billetDeReprise(entetes: Headers, tourCle: string, cid: string, usage: "reprise" | "arret"): Promise<{ billet: string; tourId: string } | null> {
  let entree: string
  let classe: ClasseBillet = "gratuit"
  if (compteurActif()) {
    const identite = await identiteDe(entetes)
    if (identite.cookieAPoser) return null
    entree = identite.entree
    classe = identite.compte ? "gratuit" : "sans_compte"
  } else entree = entreeAdresse(entetes) // comptes fermés : la même entrée que l'envoi (reserverTour)
  const b = billetDuTour({ entreeSujet: entree, classe, mode: "complet", tourCle, cid, usage })
  return b.billet ? { billet: b.billet, tourId: b.tourId } : null
}

async function lireDemande(requete: Request) {
  try {
    return DemandeRepriseSchema.safeParse(await requete.json())
  } catch {
    return { success: false as const }
  }
}

const appelMoteur = (chemin: string, billet: string, requestId: string, cid: string, signal: AbortSignal) =>
  fetch(`${(process.env.ORIENTIA_API_URL ?? "").replace(/\/$/, "")}${chemin}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "text/event-stream",
      "x-request-id": requestId,
      "x-clairiere-billet": billet,
      ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}),
    },
    body: JSON.stringify({ conversation_id: cid }),
    signal,
  })

/** POST /api/v1/ask/reprise : les trames du tour depuis la première, en flux direct, comme le premier envoi. */
export async function relaisReprise(requete: Request): Promise<Response> {
  const demande = await lireDemande(requete)
  if (!demande.success) return erreur(400, "VALIDATION_ERROR", "Demande de reprise invalide.", crypto.randomUUID())
  const { conversation_id: cid, tour_cle: cle } = demande.data
  if (!repriseOuverte() || !process.env.ORIENTIA_API_URL) return erreur(404, "REPRISE_COUPEE", "Reprise coupée.", crypto.randomUUID())
  const b = await billetDeReprise(requete.headers, cle, cid, "reprise")
  if (!b) return erreur(404, "TOUR_INCONNU", "Tour inconnu.", crypto.randomUUID())
  let amont: Response
  try {
    amont = await appelMoteur("/v2/answer/reprise", b.billet, b.tourId, cid, requete.signal)
  } catch (e) {
    if (requete.signal.aborted) return new Response(null, { status: 499 })
    console.error(JSON.stringify({ level: "error", route: "/api/v1/ask/reprise", request_id: b.tourId, error_type: "fetch_failed", message: (e as Error).name }))
    return erreur(502, "ORIENTIA_UNAVAILABLE", "Claire est temporairement indisponible.", b.tourId)
  }
  if (amont.status === 404) {
    const corps = (await amont.json().catch(() => ({}))) as { code?: string }
    const code = corps.code === "REPRISE_COUPEE" ? "REPRISE_COUPEE" : "TOUR_INCONNU"
    // 6.1 : la question ne reste jamais comptée sans réponse retrouvable. Une panne ici ne coûte jamais la ligne à l'élève.
    const issue = code === "TOUR_INCONNU" ? await solderIntrouvable(b.tourId).catch((e) => (console.error(JSON.stringify({ route: "/api/v1/ask/reprise", introuvable: (e as Error).name })), "rien" as const)) : "rien"
    console.info(JSON.stringify({ level: "info", route: "/api/v1/ask/reprise", request_id: b.tourId, code, issue }))
    return erreur(404, code, "Cette réponse n'a pas pu être retrouvée.", b.tourId)
  }
  if (!amont.ok || !amont.body) {
    console.error(JSON.stringify({ level: "error", route: "/api/v1/ask/reprise", request_id: b.tourId, status: amont.status }))
    return erreur(amont.status === 429 ? 429 : 502, amont.status === 429 ? "RATE_LIMITED" : "ORIENTIA_UNAVAILABLE", "Claire est temporairement indisponible.", b.tourId)
  }
  return new Response(amont.body, {
    status: 200,
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive", "x-request-id": b.tourId, "x-orientia-backend": "v2" },
  })
}

/** POST /api/v1/ask/arret : Arrêter de l'élève. 204 dans tous les cas : l'arrêt ne dit rien de l'existence d'un tour. */
export async function relaisArret(requete: Request): Promise<Response> {
  const demande = await lireDemande(requete)
  if (!demande.success) return erreur(400, "VALIDATION_ERROR", "Demande d'arrêt invalide.", crypto.randomUUID())
  const { conversation_id: cid, tour_cle: cle } = demande.data
  if (!repriseOuverte() || !process.env.ORIENTIA_API_URL) return new Response(null, { status: 204 })
  const b = await billetDeReprise(requete.headers, cle, cid, "arret")
  if (!b) return new Response(null, { status: 204 })
  try {
    const amont = await appelMoteur("/v2/answer/arret", b.billet, b.tourId, cid, AbortSignal.timeout(10_000))
    if (amont.status !== 204) console.error(JSON.stringify({ level: "error", route: "/api/v1/ask/arret", request_id: b.tourId, status: amont.status }))
  } catch (e) {
    console.error(JSON.stringify({ level: "error", route: "/api/v1/ask/arret", request_id: b.tourId, message: (e as Error).name }))
  }
  return new Response(null, { status: 204 })
}
