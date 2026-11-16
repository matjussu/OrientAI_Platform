import { waitUntil } from "@vercel/functions"
import { Hono } from "hono"
import { handle } from "hono/vercel"
import { zValidator } from "@hono/zod-validator"
import { z } from "zod"

import { QuestionInputSchema } from "@/lib/api/schemas"
import { billetDuTour, entreeAdresse } from "@/lib/comptes/billet"
import { alerterMatteo } from "@/lib/comptes/alertes"
import { lireThemeSignalement } from "@/lib/comptes/avis"
import { base } from "@/lib/comptes/base"
import { comptageActif, compterSignalement } from "@/lib/comptes/comptage"
import { compteDepuisSession } from "@/lib/comptes/session"
import { marquerLance, rendreTour, reserverTour } from "@/lib/comptes/compteur"
import { memoireDuTour } from "@/lib/comptes/envoi-memoire"
import { identiteDe } from "@/lib/comptes/identite"
import { resumerUneConversation } from "@/lib/comptes/resumes-memoire"
import { compteurActif, comptesOuverts } from "@/lib/comptes/interrupteur"
import { comptes } from "@/lib/comptes/routes"
import { paiement } from "@/lib/comptes/routes-paiement"
import {
  COUNSELOR_SUMMARY_SYSTEM_PROMPT,
  formatConversationForSummary,
} from "@/lib/booking/prompts"
import { SummarizeInputSchema } from "@/lib/booking/schemas"
import { relaisArret, relaisReprise } from "@/lib/reprise/relais"
import TITRES_ATELIER from "@/lib/clairiere/titres-atelier.json"
import { SignalementSchema } from "@/lib/clairiere/signalement"
import { nettoyerTitre } from "@/lib/clairiere/titre-conversation"

export const runtime = "nodejs"
// Le tour du moteur va jusqu'à 210 s une fois ORIENTIA_ECHEANCE_S posée (décision de Matteo 14054 et 14056, OrientIA
// docs/prod/CONTRAT-interface-v2.md, section 4) : la fonction du relais doit tenir au-delà du client (270 s). Mesure du
// 02/11 sur une prévisualisation avec cette valeur, depuis un navigateur (`/api/v1/sonde-duree`) : 280 s tenues, `done`
// reçu ; 320 s coupée sans `done`. La limite exacte, entre les deux, n'est pas fixée ; 300 est accepté au build.
export const maxDuration = 300

/**
 * Message des routes du v1, retirées au lot 3 (OrientIA, ordre 2026-10-01-1412) : le même que le backend
 * (`src/api/server.py`), pour qu'un client resté sur l'ancien contrat reçoive la même réponse des deux côtés.
 */
const V1_RETIRE = "Le v1 est retiré depuis le 01/10/2026 ; la plateforme utilise /v2/answer/stream."

const app = new Hono().basePath("/api")

// Comptes et abonnements (docs/comptes/CONTRACT.md, section 7) : Better Auth et les routes du compte.
if (comptesOuverts()) {
  app.route("/", comptes)
  app.route("/", paiement)
}

app.get("/health", (c) =>
  c.json({ ok: true, service: "orientai-platform", time: new Date().toISOString() }),
)

/**
 * GET /api/v2/fiches?ids=a,b,c — relais de la route de lecture du back (lot du panneau, OrientIA
 * docs/panneau/CONTRAT-panneau.md, section 3.1). Bearer côté serveur, jamais exposé au navigateur. Le corps et le
 * statut du back sont transmis tels quels (200, 400 `IDS_INVALIDES`, 503 `V2_INDISPONIBLE`) ; un back injoignable,
 * ou plus lent que l'échéance, rend 503 `ORIENTIA_UNAVAILABLE`. Aucun modèle n'est appelé, ni ici ni derrière.
 */
const FICHES_ECHEANCE_MS = 8_000   // supposée : la latence de bout en bout se mesure sur la préversion (contrat 3.2)

/**
 * Billet des routes de lecture (fiches, signalements) : rien n'est réservé, le moteur n'en lit que le sujet, pour sa
 * limite de débit (B368). Sans lui, il comptait par la sortie de la fonction Vercel, un compteur pour tous les élèves
 * (mesure du 16/10, docs/refonte-clairiere/limite-de-debit-phase1.md). Même entrée que le titre : compte, visiteur au
 * cookie, sinon l'adresse du jour. Secrets absents ou levier `non_signe` : pas de billet, le moteur compte par adresse.
 */
async function billetDeLecture(entetes: Headers, requestId: string): Promise<string | null> {
  const cid = requestId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64)
  return billetDuTour({ tourCle: requestId, cid, entreeSujet: await entreeDe(entetes), classe: "gratuit", mode: "complet" }).billet
}

app.get("/v2/fiches", async (c) => {
  const requestId = crypto.randomUUID()
  const apiUrl = process.env.ORIENTIA_API_URL
  const ids = c.req.query("ids") ?? ""
  if (!apiUrl) {
    return c.json({ error: "OrientIA backend not configured", code: "INTERNAL", request_id: requestId }, 500)
  }
  const startedAt = Date.now()
  try {
    const billet = await billetDeLecture(c.req.raw.headers, requestId)
    const upstream = await fetch(`${apiUrl.replace(/\/$/, "")}/v2/fiches?ids=${encodeURIComponent(ids)}`, {
      headers: {
        accept: "application/json",
        "x-request-id": requestId,
        ...(billet ? { "x-clairiere-billet": billet } : {}),
        ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}),
      },
      signal: AbortSignal.timeout(FICHES_ECHEANCE_MS),
    })
    const corps = await upstream.text()
    console.info(
      JSON.stringify({ level: "info", route: "/api/v2/fiches", request_id: requestId, status: upstream.status,
                       latency_ms: Date.now() - startedAt }),
    )
    return new Response(corps, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
    })
  } catch (error) {
    console.error(
      JSON.stringify({ level: "error", route: "/api/v2/fiches", request_id: requestId, latency_ms: Date.now() - startedAt,
                       error: error instanceof Error ? error.name : "inconnue" }),
    )
    return c.json(
      { error: "Les fiches sont indisponibles pour l'instant.", code: "ORIENTIA_UNAVAILABLE", request_id: requestId },
      503,
    )
  }
})

/**
 * GET /api/v1/sonde-duree?duree=N — sonde gratuite de la durée maximale d'un flux sur Vercel (OrientIA
 * docs/prod/CONTRAT-prod.md, section 5, étape 4). Keepalive toutes les 15 s pendant N secondes (320 au plus, au-delà de `maxDuration` pour la voir couper), puis
 * `done`. Aucun backend, aucun modèle. Refusée en production (VERCEL_ENV=production) : elle ne sert que sur une
 * prévisualisation ou en local.
 */
app.get("/v1/sonde-duree", (c) => {
  if (process.env.VERCEL_ENV === "production") return c.json({ error: "Not found", code: "INTERNAL" }, 404)
  const duree = Math.max(1, Math.min(Number(c.req.query("duree") ?? 190) || 190, 320))
  const encodeur = new TextEncoder()
  const t0 = Date.now()
  const flux = new ReadableStream({
    async start(controleur) {
      controleur.enqueue(encodeur.encode(`data: ${JSON.stringify({ type: "etape", texte: `sonde de ${duree} s` })}\n\n`))
      while (Date.now() - t0 < duree * 1000) {
        await new Promise((r) => setTimeout(r, Math.min(15_000, duree * 1000 - (Date.now() - t0))))
        controleur.enqueue(encodeur.encode(": keepalive\n\n"))
      }
      controleur.enqueue(
        encodeur.encode(`data: ${JSON.stringify({ type: "done", latency_ms: Date.now() - t0, sonde: true })}\n\n`),
      )
      controleur.close()
    },
  })
  return new Response(flux, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" },
  })
})

/** Contrat de reprise (docs/reponse-retrouvee/CONTRACT.md, 6) : rouvrir la fenêtre sur un tour, et l'Arrêter de l'élève. */
app.post("/v1/ask/reprise", (c) => relaisReprise(c.req.raw))
app.post("/v1/ask/arret", (c) => relaisArret(c.req.raw))

/**
 * POST /api/v1/ask — ancienne route synchrone, qui relayait `/answer` du v1. Aucun écran ne l'appelait (lot 3, mesure
 * du 01/10 : seule la route et ses tests la nommaient) ; un éventuel client externe n'est pas mesurable (journaux Vercel
 * de l'offre Hobby trop courts). Elle rend donc 410 avec le message du backend plutôt que de disparaître en 404.
 */
app.post("/v1/ask", (c) =>
  c.json({ error: V1_RETIRE, code: "GONE", request_id: crypto.randomUUID() }, 410),
)

/**
 * POST /api/v1/ask/stream — version SSE streaming de `/v1/ask`.
 *
 * Pattern proxy : on relaie le `text/event-stream` de l'upstream FastAPI
 * `${ORIENTIA_API_URL}/v2/answer/stream` (cerveau v2, seul servi depuis le lot 3) directement vers le
 * client. Pas de re-parse côté Hono (le client TS parse via `realSSEStream`
 * + `StreamEventSchema.safeParse` qui ignore les events invalides en
 * fail-safe).
 *
 * Pourquoi proxy plutôt que client direct FastAPI ?
 * - CSP `connect-src 'self'` (cf next.config.ts) bloque les appels externes
 *   depuis le navigateur. Le proxy garde tout sous `/api/v1/*`
 * - Auth bearer côté serveur via `ORIENTIA_API_KEY` (jamais exposée client)
 * - Logging structuré centralisé (request_id, latency_start) traçable
 *
 * Format SSE conformément à doc `02-http-contract.md:255` (source de vérité) :
 * sources → N×token → faithfulness → done | error. Validation des events
 * côté client via `StreamEventSchema` discriminated union.
 */
app.post(
  "/v1/ask/stream",
  zValidator("json", QuestionInputSchema, (result, c) => {
    if (!result.success) {
      const requestId = crypto.randomUUID()
      const firstIssue = result.error.issues[0]
      return c.json(
        {
          error:
            firstIssue?.message ??
            "Question invalide. Elle doit contenir entre 3 et 500 caractères.",
          code: "VALIDATION_ERROR",
          request_id: requestId,
        },
        400,
      )
    }
  }),
  async (c) => {
    const input = c.req.valid("json")
    const startedAt = Date.now()
    const apiUrl = process.env.ORIENTIA_API_URL

    if (!input.conversation_id) {
      return c.json(
        {
          error: "Identifiant de conversation manquant.",
          code: "VALIDATION_ERROR",
          request_id: crypto.randomUUID(),
        },
        400,
      )
    }

    // Réservation et billet du tour (docs/comptes/CONTRACT.md, 3.4). Comptes fermés ou sans base, c'est L1 seul : billet sans compteur.
    // Sans `tour_cle` (onglet ouvert avant ce déploiement) : une clé tirée ici, la reprise après 409 créera alors un autre tour.
    const reservation = await reserverTour(c.req.raw.headers, input.tour_cle ?? crypto.randomUUID(), input.conversation_id)
    if (reservation.identite?.cookieAPoser) c.header("set-cookie", reservation.identite.cookieAPoser, { append: true })
    if (reservation.refus) return c.json({ error: reservation.message, code: reservation.code, request_id: crypto.randomUUID() }, reservation.statut)
    // Rafale d'une adresse sans compte : la forme du filtre en panne (contrat, 3.3), le mur avec l'encart d'aide, sans appel au moteur, donc sans coût.
    if (reservation.murLocal) {
      return new Response(`data: ${JSON.stringify({ type: "mur", code: "PAUSE", motif: "indisponible", aide: true, request_id: crypto.randomUUID() })}\n\n`, {
        status: 200,
        headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" },
      })
    }
    const { billet, tourId, suivi, alerte } = reservation
    const requestId = tourId
    if (alerte) void alerterMatteo("seuil de questions", alerte)
    const rendre = async () => {
      if (suivi) await rendreTour(tourId).catch((e) => console.error(JSON.stringify({ route: "/api/v1/ask/stream", rendre: (e as Error).name })))
    }

    if (!apiUrl) {
      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/ask/stream",
          request_id: requestId,
          error: "ORIENTIA_API_URL not configured",
        }),
      )
      return c.json(
        {
          error: "OrientIA backend not configured",
          code: "INTERNAL",
          request_id: requestId,
        },
        500,
      )
    }

    // Parti avant l'appel : le moteur n'a rien reçu, la réservation revient.
    if (c.req.raw.signal.aborted) {
      await rendre()
      return new Response(null, { status: 499 })
    }

    try {
      // La mémoire de l'élève (CONTRAT mémoire 3), serveur à serveur : jamais vue du navigateur. Absente si rien n'y donne droit.
      const memoire = await memoireDuTour({ compteId: reservation.identite?.compte?.id, classe: reservation.classe, conversationId: input.conversation_id, tourId })
      const corps = { question: input.question, conversation_id: input.conversation_id, history: input.history?.slice(-6), ...(memoire ? { memoire: memoire.bloc } : {}) }
      const upstream = await fetch(`${apiUrl.replace(/\/$/, "")}/v2/answer/stream`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "text/event-stream",
          "x-request-id": requestId,
          ...(billet ? { "x-clairiere-billet": billet } : {}),
          ...(process.env.ORIENTIA_API_KEY
            ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` }
            : {}),
        },
        body: JSON.stringify(corps),
        // L'élève qui arrête ou quitte coupe aussi la lecture de l'amont (avant : aucun signal, F section 2). Le tour
        // v2 va quand même au bout côté serveur (CONTRAT-interface-v2, section 4).
        signal: c.req.raw.signal,
      })

      // Mapping des codes upstream (repris de l'ancienne route synchrone /v1/ask).
      // Si upstream renvoie 422 ou 504, on renvoie le code Zod `ApiError` correspondant
      // au format JSON (pas SSE) — le client distinguera content-type pour parser.
      // Le flux est parti : le résumé d'une conversation passée se fait après, sans rien ajouter à l'attente (PLAN-SITE 8).
      const compteResume = reservation.identite?.compte?.id
      if (upstream.ok && memoire?.premiere && memoire.bloc.allumee && compteResume) {
        waitUntil(resumerUneConversation(compteResume, input.conversation_id).catch((e) => console.error(JSON.stringify({ level: "error", route: "memoire-resume", erreur: (e as Error).name }))))
      }
      if (!upstream.ok) {
        const upstreamBody = await upstream.text().catch(() => "")
        // Le moteur n'a pas lancé le tour : la réservation revient (contrat, 3.4), la reprise après 409 la reprendra. Sauf `BILLET_DEJA_UTILISE` : ce même tour est lancé, par un envoi
        // parti en même temps. Le rendre offrirait la question : deux envois de la même clé, et elle ne comptait plus (revue du 05/11).
        if (!(upstream.status === 409 && upstreamBody.includes('"BILLET_DEJA_UTILISE"'))) await rendre()

        // Codes du backend v2 transmis tels quels : conversation occupée (409), v2 non démarré (503).
        if (upstream.status === 409 || upstream.status === 503) {
          let code = upstream.status === 409 ? "CONVERSATION_OCCUPEE" : "V2_INDISPONIBLE"
          try {
            const parsed: unknown = JSON.parse(upstreamBody)
            if (parsed && typeof (parsed as { code?: unknown }).code === "string") {
              code = (parsed as { code: string }).code
            }
          } catch {
            // corps illisible : le code déduit du statut reste
          }
          return c.json(
            {
              error:
                upstream.status === 409
                  ? "Une réponse est déjà en cours pour cette conversation. Attends-la, puis réessaie."
                  : "Claire est temporairement indisponible. Réessaie dans un instant.",
              code,
              request_id: requestId,
            },
            upstream.status as 409 | 503,
          )
        }

        if (upstream.status === 422) {
          console.error(
            JSON.stringify({
              level: "error",
              route: "/api/v1/ask/stream",
              request_id: requestId,
              error_type: "validation_upstream",
            }),
          )
          return c.json(
            {
              error:
                "OrientIA n'a pas pu traiter cette demande : ta question ou l'historique est trop long. Réessaie avec une question plus courte.",
              code: "VALIDATION_ERROR",
              request_id: requestId,
            },
            400,
          )
        }

        if (upstream.status === 504) {
          console.error(
            JSON.stringify({
              level: "error",
              route: "/api/v1/ask/stream",
              request_id: requestId,
              error_type: "timeout_upstream",
            }),
          )
          return c.json(
            {
              error: "OrientIA a mis trop de temps à répondre. Réessaie dans un instant.",
              code: "ORIENTIA_TIMEOUT",
              request_id: requestId,
            },
            504,
          )
        }

        console.error(
          JSON.stringify({
            level: "error",
            route: "/api/v1/ask/stream",
            request_id: requestId,
            error_type: "unavailable_upstream",
            status: upstream.status,
          }),
        )
        return c.json(
          {
            error: "OrientIA est temporairement indisponible. Réessaie dans un instant.",
            code: "ORIENTIA_UNAVAILABLE",
            request_id: requestId,
          },
          502,
        )
      }

      if (!upstream.body) {
        await rendre()
        console.error(
          JSON.stringify({
            level: "error",
            route: "/api/v1/ask/stream",
            request_id: requestId,
            error_type: "empty_body_upstream",
          }),
        )
        return c.json(
          {
            error: "OrientIA est temporairement indisponible. Réessaie dans un instant.",
            code: "ORIENTIA_UNAVAILABLE",
            request_id: requestId,
          },
          502,
        )
      }

      // Log de proxy démarré (la fin de stream loggera côté client via Done event)
      console.info(
        JSON.stringify({
          level: "info",
          route: "/api/v1/ask/stream",
          request_id: requestId,
          latency_proxy_start_ms: Date.now() - startedAt,
        }),
      )

      if (suivi) await marquerLance(tourId).catch((e) => console.error(JSON.stringify({ route: "/api/v1/ask/stream", lance: (e as Error).name })))

      // Pass-through direct du ReadableStream upstream → client.
      // Vercel Fluid Compute Node.js runtime supporte le streaming natif.
      const entetesFlux = new Headers({
        "content-type": "text/event-stream",
        "cache-control": "no-cache, no-transform",
        connection: "keep-alive",
        "x-request-id": requestId,
        "x-orientia-backend": "v2",
      })
      if (reservation.identite?.cookieAPoser) entetesFlux.append("set-cookie", reservation.identite.cookieAPoser)
      return new Response(upstream.body, { status: 200, headers: entetesFlux })
    } catch (error) {
      // L'élève a coupé pendant l'attente : le moteur a peut-être déjà lancé le tour, et il va au bout. On ne rend rien : l'avis solde, ou la panne après 10 minutes.
      if (!c.req.raw.signal.aborted) await rendre()
      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/ask/stream",
          request_id: requestId,
          latency_ms: Date.now() - startedAt,
          error_type: "fetch_failed",
          message: error instanceof Error ? error.name : "inconnue",
        }),
      )
      return c.json(
        {
          error: "OrientIA est temporairement indisponible. Réessaie dans un instant.",
          code: "ORIENTIA_UNAVAILABLE",
          request_id: requestId,
        },
        502,
      )
    }
  },
)

/**
 * POST /api/v1/summarize — résumé d'une conversation OrientAI à destination
 * d'un conseiller d'orientation, généré par Mistral Small sur son point d'accès UE, à travers le moteur
 * (docs/comptes/CONTRACT.md, section 5 ; modèle épinglé dans OrientIA src/api/court.py).
 *
 * Pattern : le client envoie les messages depuis localStorage (les conversations
 * ne sont pas en DB). On limite à 20 messages × 8000 caractères pour borner les
 * coûts gateway. Anti-hallu : prompt système strict, temperature 0.2.
 */
const SUMMARIZE_TIMEOUT_MS = 20_000

class ResumeDelaiDepasse extends Error {}

/** Le sujet d'un appel court : celui du tour. Sans base, l'adresse, comme L1 (`reserverTour`). */
async function entreeDe(entetes: Headers): Promise<string> {
  if (!compteurActif()) return entreeAdresse(entetes)
  try {
    // Sans cookie, `identiteDe` tire un visiteur neuf à chaque appel : le plafond de résumés et la limite de débit par sujet ne bornaient plus rien (revue du 05/11). C'est donc l'adresse.
    const identite = await identiteDe(entetes)
    return identite.cookieAPoser ? entreeAdresse(entetes) : identite.entree
  } catch {
    return entreeAdresse(entetes)
  }
}

/** Le résumé : un compte, sinon l'adresse. Un cookie de visiteur s'obtient d'un appel à la question, et chaque cookie aurait valu 5 résumés. */
async function entreeResume(entetes: Headers): Promise<string> {
  if (!compteurActif()) return entreeAdresse(entetes)
  try {
    const identite = await identiteDe(entetes)
    return identite.compte ? identite.entree : entreeAdresse(entetes)
  } catch {
    return entreeAdresse(entetes)
  }
}

/**
 * Titre et résumé passent par le moteur (docs/comptes/CONTRACT.md, section 5) : le coût entre dans son budget, et un titre exige
 * un tour réellement lancé. Avant, cette route appelait Mistral en direct, sans identité ni limite (étude du 03/11, section 2.1).
 */
async function appelCourt(
  usage: "titre" | "resume",
  system: string,
  prompt: string,
  billet: string | null,
  requestId: string,
): Promise<{ text: string; model: string; statut: number }> {
  const apiUrl = process.env.ORIENTIA_API_URL
  if (!apiUrl) throw new Error("ORIENTIA_API_URL absente")
  let reponse: Response
  try {
    reponse = await fetch(`${apiUrl.replace(/\/$/, "")}/v2/court`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-request-id": requestId,
        ...(billet ? { "x-clairiere-billet": billet } : {}),
        ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}),
      },
      body: JSON.stringify({ usage, systeme: system, texte: prompt, max_tokens: 350 }),
      signal: AbortSignal.timeout(SUMMARIZE_TIMEOUT_MS),
    })
  } catch (err) {
    if (err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new ResumeDelaiDepasse()
    }
    throw err
  }
  if (!reponse.ok) throw new Error(`Moteur HTTP ${reponse.status}`)
  const json = (await reponse.json()) as { texte?: string; modele?: string }
  return { text: json.texte ?? "", model: json.modele ?? "", statut: reponse.status }
}

app.post(
  "/v1/summarize",
  zValidator("json", SummarizeInputSchema, (result, c) => {
    if (!result.success) {
      const requestId = crypto.randomUUID()
      const firstIssue = result.error.issues[0]
      return c.json(
        {
          error: firstIssue?.message ?? "Conversation invalide.",
          code: "VALIDATION_ERROR",
          request_id: requestId,
        },
        400,
      )
    }
  }),
  async (c) => {
    const input = c.req.valid("json")
    const requestId = crypto.randomUUID()
    const startedAt = Date.now()

    if (!process.env.ORIENTIA_API_URL) {
      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/summarize",
          request_id: requestId,
          error: "ORIENTIA_API_URL not configured",
        }),
      )
      return c.json(
        {
          error: "Service de résumé non configuré.",
          code: "INTERNAL",
          request_id: requestId,
        },
        500,
      )
    }

    try {
      // Le résumé n'appartient à aucun tour : tour et conversation tirés ici, le plafond est par sujet (contrat, section 5).
      const { billet } = billetDuTour({
        tourCle: requestId,
        cid: requestId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64),
        entreeSujet: await entreeResume(c.req.raw.headers),
        classe: "gratuit",
        mode: "complet",
      })
      const result = await appelCourt(
        "resume",
        COUNSELOR_SUMMARY_SYSTEM_PROMPT,
        formatConversationForSummary(input.messages),
        billet,
        requestId,
      )

      const summary = result.text.trim()

      if (summary.length < 20) {
        console.error(
          JSON.stringify({
            level: "error",
            route: "/api/v1/summarize",
            request_id: requestId,
            error: "summary_too_short",
            length: summary.length,
          }),
        )
        return c.json(
          {
            error: "Résumé invalide. Réessayez ou décrivez votre sujet à la main.",
            code: "INTERNAL",
            request_id: requestId,
          },
          502,
        )
      }

      const latency = Date.now() - startedAt
      console.info(
        JSON.stringify({
          level: "info",
          route: "/api/v1/summarize",
          request_id: requestId,
          latency_ms: latency,
          model: result.model,
          input_messages: input.messages.length,
        }),
      )

      return c.json({
        summary,
        model: result.model,
        latency_ms: latency,
      })
    } catch (error) {
      const latency = Date.now() - startedAt
      const message = error instanceof Error ? error.message : String(error)

      if (error instanceof ResumeDelaiDepasse) {
        console.error(
          JSON.stringify({
            level: "error",
            route: "/api/v1/summarize",
            request_id: requestId,
            latency_ms: latency,
            error_type: "timeout",
          }),
        )
        return c.json(
          {
            error: "Le résumé a mis trop de temps. Réessayez dans un instant.",
            code: "GATEWAY_TIMEOUT",
            request_id: requestId,
          },
          504,
        )
      }

      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/summarize",
          request_id: requestId,
          latency_ms: latency,
          error_type: "mistral_error",
          message,
        }),
      )
      return c.json(
        {
          error: "Le service de résumé est temporairement indisponible.",
          code: "GATEWAY_UNAVAILABLE",
          request_id: requestId,
        },
        502,
      )
    }
  },
)

/**
 * POST /api/v1/titre — titre court d'une nouvelle conversation (refonte Clairière, lot 1b ; Q17, décision de Matteo
 * 12739 du 15/10). Même chemin que /api/v1/summarize : le moteur, Mistral Small épinglé, point d'accès UE. Un appel par
 * NOUVELLE conversation, pas par tour. Le site n'affiche ce titre qu'à la fin du premier tour, et jamais après une
 * crise (src/lib/clairiere/titre-conversation.ts) ; s'il échoue, il garde la question coupée.
 */
// Consigne au style de l'atelier, qui fait foi (remarque de Jarvis du 15/10) : exemples = titres des barres latérales et
// en-têtes de l'atelier, extraits par scripts/refonte-clairiere/titres-atelier.mjs, jamais retapés.
const TITRE_SYSTEM_PROMPT = `Tu donnes un titre court à la question qu'un élève pose sur son orientation après le bac.
Règles :
- reprends les mots de l'élève (ses sigles, sa ville, ses formations), 45 caractères au plus, en français ;
- si l'élève pose une question, le titre reste une question et garde son « ? » ;
- forme « sujet : angle » quand elle aide (« Devenir kiné : le parcours ») ;
- jamais de prénom ;
- réponds par le titre seul, sans guillemets ni point final.
Exemples de titres :
${TITRES_ATELIER.map((t) => `- ${t}`).join("\n")}`
// `tour_cle` et `conversation_id` : ceux du tour lancé. Le moteur n'accepte qu'un titre par tour (docs/comptes/CONTRACT.md, section 5).
const TitreInputSchema = z.object({
  question: z.string().trim().min(3).max(2000),
  tour_cle: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  conversation_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
})

app.post("/v1/titre", zValidator("json", TitreInputSchema, (r, c) => (r.success ? undefined : c.json({ error: "Question invalide.", code: "VALIDATION_ERROR" }, 400))), async (c) => {
  const { question, tour_cle, conversation_id } = c.req.valid("json")
  if (!process.env.ORIENTIA_API_URL) return c.json({ error: "Service de titre non configuré.", code: "INTERNAL" }, 500)
  const debut = Date.now()
  try {
    // Même identité que le tour : sinon le `tour_id` calculé ne serait pas celui du billet du flux.
    const { billet, tourId } = billetDuTour({ tourCle: tour_cle, cid: conversation_id, entreeSujet: await entreeDe(c.req.raw.headers), classe: "gratuit", mode: "complet" })
    const r = await appelCourt("titre", TITRE_SYSTEM_PROMPT, question, billet, tourId)
    const titre = nettoyerTitre(r.text)
    console.info(JSON.stringify({ level: "info", route: "/api/v1/titre", latency_ms: Date.now() - debut, model: r.model }))
    if (!titre) return c.json({ error: "Titre vide.", code: "INTERNAL" }, 502)
    return c.json({ titre, model: r.model })
  } catch (e) {
    const delai = e instanceof ResumeDelaiDepasse
    console.error(JSON.stringify({ level: "error", route: "/api/v1/titre", latency_ms: Date.now() - debut, error_type: delai ? "timeout" : "mistral_error" }))
    return c.json({ error: "Titre indisponible.", code: delai ? "GATEWAY_TIMEOUT" : "INTERNAL" }, delai ? 504 : 502)
  }
})

/**
 * POST /api/v1/signalements — signalement d'une réponse (refonte Clairière, contrat C3, écrans 4.5 et 4.6), transmis au
 * moteur `POST ${ORIENTIA_API_URL}/v2/signalements` (M2) avec la clé du serveur, comme le flux. Corps validé ici aux
 * bornes du moteur (lib/clairiere/signalement.ts) ; statut et corps du moteur transmis tels quels (201 ou 200 {id},
 * 422, 429). Moteur sans M2 : son 404 passe tel quel, et le site montre l'échec d'envoi (Q11). Moteur injoignable ou
 * plus lent que l'échéance : 503 ORIENTIA_UNAVAILABLE. Rien n'est journalisé du contenu, seulement statut et durée.
 */
const SIGNALEMENT_ECHEANCE_MS = 8_000

app.post(
  "/v1/signalements",
  zValidator("json", SignalementSchema, (r, c) => (r.success ? undefined : c.json({ error: "Signalement invalide.", code: "VALIDATION_ERROR" }, 400))),
  async (c) => {
    const requestId = crypto.randomUUID()
    const apiUrl = process.env.ORIENTIA_API_URL
    if (!apiUrl) return c.json({ error: "OrientIA backend not configured", code: "INTERNAL", request_id: requestId }, 500)
    const debut = Date.now()
    try {
      const billet = await billetDeLecture(c.req.raw.headers, requestId)
      const upstream = await fetch(`${apiUrl.replace(/\/$/, "")}/v2/signalements`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "x-request-id": requestId,
          ...(billet ? { "x-clairiere-billet": billet } : {}),
          ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}),
        },
        body: JSON.stringify(c.req.valid("json")),
        signal: AbortSignal.timeout(SIGNALEMENT_ECHEANCE_MS),
      })
      const corps = await upstream.text()
      console.info(JSON.stringify({ level: "info", route: "/api/v1/signalements", request_id: requestId, status: upstream.status, latency_ms: Date.now() - debut }))
      // Le comptage des signalements (contrat, 12.5) : par thème rendu par le moteur, jamais relié à un compte. Une panne ici ne touche
      // jamais au signalement de l'élève.
      if (comptageActif() && compteurActif()) {
        try {
          const theme = lireThemeSignalement(JSON.parse(corps))
          const compte = theme ? await compteDepuisSession(c.req.raw.headers) : null
          await compterSignalement(base(), upstream.status, theme, compte?.id ?? null)
        } catch (e) {
          console.error(JSON.stringify({ level: "error", route: "/api/v1/signalements", request_id: requestId, comptage: (e as Error).message }))
        }
      }
      return new Response(corps, {
        status: upstream.status,
        headers: { "content-type": upstream.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
      })
    } catch (error) {
      console.error(JSON.stringify({ level: "error", route: "/api/v1/signalements", request_id: requestId, latency_ms: Date.now() - debut, error: error instanceof Error ? error.name : "inconnue" }))
      return c.json({ error: "Le signalement n'a pas pu être transmis.", code: "ORIENTIA_UNAVAILABLE", request_id: requestId }, 503)
    }
  },
)

export const GET = handle(app)
export const POST = handle(app)
export const PATCH = handle(app)
export const PUT = handle(app)
export const DELETE = handle(app)
