/**
 * Routes de la console d'administration, sous `/api/v1/console` (ordre 2026-11-08-1238, décisions 14668). Appelées par l'application de la console,
 * côté serveur seulement, jamais par un navigateur. La porte : `porte.ts`. Ce qu'elles lisent : `lectures.ts`.
 *
 * Écritures : les codes (créer, désactiver, revoir) et les gestes que l'outil savait déjà faire (attribuer, retirer, bloquer, lever). Chacune écrit sa
 * ligne de `journal_console` dans la même transaction que le geste : un geste qui échoue ne laisse pas de ligne, un geste réussi en laisse toujours une.
 * Jamais d'adresse ni de code en clair dans le journal (levier `console_journal_hors_transaction` pour la première garantie).
 */
import { Hono, type Context } from "hono"
import { z } from "zod"

import { base, transaction } from "../base"
import { creerCode, desactiverCode, hacherCode, revoirCode } from "../codes"
import { droitOuvert, fermerDroit, ouvrirDroit } from "../droits"
import { envoyerCourriel } from "../courriel"
import { courrielDroitOuvert } from "../gabarits"
import { offreDuCompte } from "../offres"
import { sabotage } from "../sabotage"
import { etatTacheQuotidienne } from "../taches"
import { etatBase, sujetDuCompte } from "../outil"
import { lireCodes, lireCompte, lireComptes, lireCourbes, lireDemandes, lireJournal, lireTableau, estOffre } from "./lectures"
import { demanderCode, exigerSecret, exigerSession, fermerSession, journaliser, verifierCode } from "./porte"
import { annoterTour, estCle, lireGardee, listerGardees, retirerPourFuite, STATUTS } from "./relecture"

export const consoleAdmin = new Hono()

const INVALIDE = { error: "Demande invalide.", code: "VALIDATION_ERROR" } as const
const INCONNU = { error: "Introuvable.", code: "VALIDATION_ERROR" } as const

/** Un geste qui ne trouve pas sa cible : la transaction se défait, journal compris. */
class Introuvable extends Error {}
/** Un geste qui ne changerait rien (un accès déjà ouvert) : refusé, sans ligne de journal. Sans lui, « ouvrir » rendait le droit existant comme s'il venait d'être ouvert (vu sur les captures du 08/11). */
class DejaOuvert extends Error {}

consoleAdmin.use("*", exigerSecret)

/** L'adresse du visiteur, telle que la console la lit chez Vercel. Prise au sérieux seulement parce que la route exige déjà le secret de la console. */
const ipDuVisiteur = (c: Context) => c.req.header("x-console-ip")?.trim().slice(0, 64) || null

consoleAdmin.post("/connexion/demander", async (c) => {
  // Même réponse que le code parte ou non : la route ne dit pas si l'adresse est posée ni si la fenêtre est pleine.
  await demanderCode(ipDuVisiteur(c)).catch((e) => console.error(JSON.stringify({ level: "error", route: "console/connexion", erreur: (e as Error).message.slice(0, 160) })))
  return c.json({ ok: true })
})

consoleAdmin.post("/connexion/verifier", async (c) => {
  const lu = z.object({ code: z.string().max(12) }).safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json(INVALIDE, 400)
  const s = await verifierCode(lu.data.code, ipDuVisiteur(c))
  if (!s) return c.json({ error: "Code refusé.", code: "CODE_REFUSE" }, 401)
  return c.json({ session: s.jeton, expire_le: s.expire_le })
})

// Lu à chaque appel, pas au chargement : le levier se pose et se retire entre deux tests.
consoleAdmin.use("*", async (c, next) => {
  if (c.req.path.endsWith("/connexion/demander") || c.req.path.endsWith("/connexion/verifier") || sabotage("console_sans_session")) return next()
  return exigerSession(c, next)
})

consoleAdmin.post("/deconnexion", async (c) => {
  await fermerSession(c.req.header("x-console-session") ?? "")
  return c.json({ ok: true })
})

// Lectures.
consoleAdmin.get("/tableau", async (c) => c.json(await lireTableau()))
consoleAdmin.get("/sante", async (c) => c.json({ tache_quotidienne: await etatTacheQuotidienne(), base: await etatBase() }))
consoleAdmin.get("/courbes", async (c) => c.json(await lireCourbes(Number(c.req.query("semaines") ?? 12) || 12, Number(c.req.query("jours") ?? 60) || 60)))
consoleAdmin.get("/comptes", async (c) => {
  const offre = c.req.query("offre")
  if (offre && !estOffre(offre)) return c.json(INVALIDE, 400)
  return c.json(await lireComptes({ q: c.req.query("q")?.slice(0, 200), offre: offre && estOffre(offre) ? offre : undefined, page: Number(c.req.query("page") ?? 1) || 1 }))
})
/** Ouvrir la fiche d'un compte est journalisé : le registre des accès dit qui a vu quel compte, et quand. */
consoleAdmin.get("/comptes/:id", async (c) => {
  const id = c.req.param("id")
  const fiche = await lireCompte(id)
  if (!fiche) return c.json(INCONNU, 404)
  await journaliser(base(), { action: "lecture_compte", compteId: id })
  return c.json(fiche)
})
consoleAdmin.get("/codes", async (c) => c.json(await lireCodes()))
// « Ce qu'ils demandent » : des agrégats du comptage, jamais une ligne ni un texte. Une lecture d'agrégats, comme /tableau : pas de journal.
consoleAdmin.get("/demandes", async (c) =>
  c.json(await lireDemandes({ semaines: Number(c.req.query("semaines") ?? 12) || 12, classe: c.req.query("classe")?.slice(0, 40) ?? null, version: c.req.query("version")?.slice(0, 64) ?? null })),
)
consoleAdmin.get("/journal", async (c) => c.json(await lireJournal(Number(c.req.query("limite") ?? 200) || 200)))

// Relecture (ordre 2026-11-12-1325) : les conversations GARDÉES, jamais celles des comptes. La liste n'a pas de texte, comme /comptes ; lire
// une conversation, l'annoter ou la retirer pour fuite s'écrit au journal, sans compte (rien ici ne mène à un compte).
consoleAdmin.get("/relecture", async (c) =>
  c.json(await listerGardees({ theme: c.req.query("theme")?.slice(0, 40) ?? null, classe: c.req.query("classe")?.slice(0, 40) ?? null, version: c.req.query("version")?.slice(0, 64) ?? null, page: Number(c.req.query("page") ?? 1) || 1 })),
)
consoleAdmin.get("/relecture/:cle", async (c) => {
  const cle = c.req.param("cle")
  if (!estCle(cle)) return c.json(INCONNU, 404)
  return repondre(
    () => (sabotage("relecture_lecture_sans_journal") ? transaction : (t: Parameters<typeof transaction>[0]) => geste({ action: "lecture_relecture", details: { conversation: cle.slice(0, 12) } }, t))(async (t) => {
      const conv = await lireGardee(t, cle)
      if (!conv) throw new Introuvable()
      return conv
    }),
    (conv) => Response.json(conv),
  )
})
const AnnotationSchema = z.object({ rang: z.number().int().min(1), note: z.string().max(2000).nullable().optional(), statut: z.enum(STATUTS).nullable().optional() }).strict()
consoleAdmin.post("/relecture/:cle/annoter", async (c) => {
  const cle = c.req.param("cle")
  const lu = AnnotationSchema.safeParse(await c.req.json().catch(() => null))
  if (!estCle(cle)) return c.json(INCONNU, 404)
  if (!lu.success || (lu.data.note === undefined && lu.data.statut === undefined)) return c.json(INVALIDE, 400)
  const { rang, ...a } = lu.data
  return repondre(
    () => geste({ action: "annotation_relecture", details: { conversation: cle.slice(0, 12), rang, ...(a.statut !== undefined ? { statut: a.statut } : {}), ...(a.note !== undefined ? { note: a.note === null ? "effacée" : "écrite" } : {}) } }, async (t) => {
      if (!(await annoterTour(t, cle, rang, a))) throw new Introuvable()
      return true
    }),
    () => Response.json({ ok: true }),
  )
})
consoleAdmin.post("/relecture/:cle/fuite", async (c) => {
  const cle = c.req.param("cle")
  if (!estCle(cle)) return c.json(INCONNU, 404)
  return repondre(
    () => geste({ action: "fuite_relecture", details: { conversation: cle.slice(0, 12) } }, async (t) => {
      const n = await retirerPourFuite(t, cle)
      if (!n) throw new Introuvable()
      return n
    }),
    (n) => Response.json({ ok: true, tours_effaces: n }),
  )
})

/** Une écriture et sa ligne de journal ensemble. Sous le levier, le journal part avant, hors de la transaction : un geste raté en laisserait une. */
async function geste<T>(entree: Parameters<typeof journaliser>[1], travail: (c: Parameters<Parameters<typeof transaction>[0]>[0]) => Promise<T>): Promise<T> {
  if (sabotage("console_journal_hors_transaction")) {
    await journaliser(base(), entree)
    return transaction(travail)
  }
  return transaction(async (c) => {
    const r = await travail(c)
    await journaliser(c, entree)
    return r
  })
}

const repondre = async <T>(f: () => Promise<T>, ok: (r: T) => Response): Promise<Response> => {
  try {
    return ok(await f())
  } catch (e) {
    if (e instanceof Introuvable) return Response.json(INCONNU, { status: 404 })
    if (e instanceof DejaOuvert) return Response.json({ error: "Ce compte a déjà un accès ouvert : fermez-le d'abord.", code: "DEJA_OUVERT" }, { status: 409 })
    throw e
  }
}

async function emailDuCompte(c: { query: (s: string, v: unknown[]) => Promise<{ rows: { email: string }[] }> }, id: string): Promise<string> {
  const { rows } = await c.query("SELECT email FROM comptes WHERE id = $1", [id])
  if (!rows[0]) throw new Introuvable()
  return rows[0].email
}

const AttribuerSchema = z.object({ offre: z.enum(["mois", "pack"]), jusquau: z.string().datetime({ offset: true }).optional() })

consoleAdmin.post("/comptes/:id/attribuer", async (c) => {
  const id = c.req.param("id")
  const lu = AttribuerSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json(INVALIDE, 400)
  return repondre(
    () => geste({ action: "attribuer", compteId: id, details: { offre: lu.data.offre, jusquau: lu.data.jusquau ?? null } }, async (t) => {
      const email = await emailDuCompte(t, id)
      if (await droitOuvert(id, t)) throw new DejaOuvert()
      const droit = await ouvrirDroit({ compteId: id, source: "attribution", offre: lu.data.offre, payeur: "eleve", cleIdempotence: `console:${id}:${Date.now()}`, ...(lu.data.jusquau ? { finLe: new Date(lu.data.jusquau) } : {}) }, t)
      return { droit, email }
    }).then(async (r) => {
      // L'e-mail part après la transaction : un échec d'envoi ne défait pas le droit.
      await envoyerCourriel(courrielDroitOuvert(r.email, await offreDuCompte(id, r.droit.offre))).catch(() => {})
      return r.droit
    }),
    (droit) => Response.json({ droit }),
  )
})

consoleAdmin.post("/comptes/:id/retirer", async (c) => {
  const id = c.req.param("id")
  return repondre(
    () => geste({ action: "retirer", compteId: id }, async (t) => {
      await emailDuCompte(t, id)
      return fermerDroit({ compteId: id, motif: "fin", cleIdempotence: `console-retrait:${id}:${Date.now()}` }, t)
    }),
    (ferme) => Response.json({ ferme }),
  )
})

consoleAdmin.post("/comptes/:id/bloquer", async (c) => {
  const id = c.req.param("id")
  return repondre(
    () => geste({ action: "bloquer", compteId: id }, async (t) => {
      await emailDuCompte(t, id)
      await t.query("INSERT INTO pauses (compte_id, sujet, motif) VALUES ($1, $2, 'blocage')", [id, sujetDuCompte(id)])
      return true
    }),
    () => Response.json({ ok: true }),
  )
})

/** Comme `/lever` de l'outil : blocage et pause du jour levés, compteur de coût du jour remis à zéro. */
consoleAdmin.post("/comptes/:id/lever", async (c) => {
  const id = c.req.param("id")
  return repondre(
    () => geste({ action: "lever", compteId: id }, async (t) => {
      await emailDuCompte(t, id)
      const sujet = sujetDuCompte(id)
      const { rowCount } = await t.query("UPDATE pauses SET leve_le = now(), levee_par = 'console' WHERE sujet = $1 AND (leve_le IS NULL OR leve_le > now())", [sujet])
      await t.query("DELETE FROM couts_jour WHERE sujet = $1 AND jour = (now() AT TIME ZONE 'Europe/Paris')::date", [sujet])
      return rowCount ?? 0
    }),
    (levees) => Response.json({ levees }),
  )
})

const CodeSchema = z.object({
  offre: z.enum(["mois", "pack"]),
  jusquau: z.string().datetime({ offset: true }).optional(),
  utilisations: z.number().int().min(1).max(1000).optional(),
  expire: z.string().datetime({ offset: true }).optional(),
  note: z.string().trim().max(200).optional(),
})

consoleAdmin.post("/codes", async (c) => {
  const lu = CodeSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json(INVALIDE, 400)
  const o = lu.data
  const options = { offre: o.offre, ...(o.jusquau ? { finLe: new Date(o.jusquau) } : {}), ...(o.utilisations ? { utilisations: o.utilisations } : {}), ...(o.expire ? { expireLe: new Date(o.expire) } : {}), ...(o.note ? { note: o.note } : {}) }
  // Le hachage n'est connu qu'une fois le code tiré : la ligne de journal s'écrit dans la transaction, après lui.
  const code = await transaction(async (t) => {
    if (sabotage("console_journal_hors_transaction")) await journaliser(base(), { action: "creer_code", details: { offre: o.offre } })
    const tire = await creerCode(options, t)
    if (!sabotage("console_journal_hors_transaction")) await journaliser(t, { action: "creer_code", codeHache: hacherCode(tire), details: { offre: o.offre, utilisations: o.utilisations ?? 1, jusquau: o.jusquau ?? null, expire: o.expire ?? null } })
    return tire
  })
  return c.json({ code })
})

consoleAdmin.post("/codes/:hache/desactiver", async (c) => {
  const h = c.req.param("hache")
  return repondre(
    () => geste({ action: "desactiver_code", codeHache: h }, async (t) => {
      if (!(await desactiverCode(h, t))) throw new Introuvable()
      return true
    }),
    () => Response.json({ ok: true }),
  )
})

/** Revoir un code se journalise, comme ouvrir une fiche. Un code d'avant la console (haché seulement) rend `code: null`. */
consoleAdmin.post("/codes/:hache/revoir", async (c) => {
  const h = c.req.param("hache")
  return repondre(
    () => geste({ action: "revoir_code", codeHache: h }, async (t) => {
      const { rows } = await t.query<{ code_hache: string; code_chiffre: string | null }>("SELECT code_hache, code_chiffre FROM codes_premium WHERE code_hache = $1", [h])
      if (!rows[0]) throw new Introuvable()
      return revoirCode(rows[0])
    }),
    (code) => Response.json({ code }),
  )
})

/** Formations : relais vers le moteur, bearer côté site seulement. La recherche (`/v2/recherche`) n'appelle aucun modèle, comme les fiches. */
const ECHEANCE_MOTEUR_MS = 8_000 // supposée, comme celle du relais des fiches

async function relayer(chemin: string, requete: URL): Promise<Response> {
  const apiUrl = process.env.ORIENTIA_API_URL
  if (!apiUrl) return Response.json({ error: "Moteur non configuré.", code: "INTERNAL" }, { status: 500 })
  try {
    const r = await fetch(`${apiUrl.replace(/\/$/, "")}${chemin}${requete.search}`, {
      headers: { accept: "application/json", ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}) },
      signal: AbortSignal.timeout(ECHEANCE_MOTEUR_MS),
    })
    return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json", "cache-control": "no-store" } })
  } catch {
    return Response.json({ error: "Moteur injoignable.", code: "ORIENTIA_UNAVAILABLE" }, { status: 503 })
  }
}

consoleAdmin.get("/formations/recherche", (c) => relayer("/v2/recherche", new URL(c.req.url)))
consoleAdmin.get("/formations/fiches", (c) => relayer("/v2/fiches", new URL(c.req.url)))

// Le droit ouvert d'un compte, pour l'écran des gestes : déjà dans la fiche, gardé ici pour un appel léger après un geste.
consoleAdmin.get("/comptes/:id/droit", async (c) => c.json({ droit: await droitOuvert(c.req.param("id")) }))
