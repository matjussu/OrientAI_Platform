/**
 * La réception de l'envoi signé du moteur, `POST /api/v1/moteur/memoire` (ordre 2026-11-14-1855, lot 3 ; CONTRAT v1.8, 5.1, 5.2, 5.4 et
 * 3.1 bis ; PLAN-SITE v4, 6.2). Sur le modèle de `recevoirCopie` (copies.ts) : taille, signature, forme, puis tout se revérifie contre la base
 * dans une transaction, ligne du tour verrouillée. Une condition qui manque suffit pour ne rien écrire ; le moteur reçoit 204 sans savoir
 * pourquoi, et le refus est compté au journal par motif, sans contenu.
 *
 * En-tête `x-clairiere-copie` (celui que pose le moteur, `src/relecture/copie.py:30` d'OrientIA, relu le 15/11 sur 32f53ee2), signé au secret
 * dédié `CLAIRIERE_MEMOIRE_SECRET` : c'est le secret qui protège (CONTRAT v1.8, tranché par Jarvis le 15/11). Signé au secret des copies ou
 * des avis : 401 (M-E1).
 *
 * Ordre des règles (PLAN-SITE 6.2) : le tour (existe, a un compte, pas déjà écrit, soldé avec un avis sûr), la conversation (ni détresse ni
 * santé), puis l'oubli (3.1 bis : conversation d'avant l'oubli, reprise jamais rangée et changements ignorés, Ma liste appliquée), puis
 * l'interrupteur à la réception (éteinte : la reprise seule, M-E4).
 */
import type { PoolClient } from "pg"
import { z } from "zod"

import { FichesReponseSchema } from "@/lib/api/fiches-schemas"
import { instantaneDeLaFiche, type Instantane } from "@/lib/storage/possibilites"

import { alerterMatteo } from "./alertes"
import { signatureValide } from "./avis"
import { transaction } from "./base"
import { cleSante, conversationSensible } from "./conversations"
import { appliquerClaire, changerListe, type IssueClaire } from "./liste"
import {
  appliquerEnvoi,
  CHAMPS_LISTES,
  CHAMPS_SIMPLES,
  changerMemoire,
  conversationAvantOubli,
  memoireOuverte,
  sansLaConversation,
  tablesMemoire,
  valeurValide,
  type MotifIgnore,
} from "./memoire"
import { effacerReprise, rangerPartMoteur } from "./reprises"
import { sabotage } from "./sabotage"

type Client = Pick<PoolClient, "query">

export const ENTETE_MEMOIRE = "x-clairiere-copie"
export const MEMOIRE_MAX_OCTETS = 65_536

// Les bornes viennent des vecteurs (`bornes`, CONTRAT-memoire-vecteurs.json, sha f52ad939384e) : identifiants, tour, 3 propositions, 27
// formations citées. Les autres (changements par tour, ecartes) sont supposées larges : le moteur en produit un par appel d'outil.
const ID_FICHE = /^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$/
const TOUR_ID = /^[A-Za-z0-9_-]{8,64}$/
const CITEES_MAX = 27
const PROPOSITIONS_MAX = 3
const LISTE_MOUVEMENTS_MAX = 3

const CHAMPS_PROFIL = [...CHAMPS_SIMPLES, ...CHAMPS_LISTES] as string[]
const Lies = z.strictObject({ code_insee: z.string().regex(/^[0-9][0-9AB][0-9]{3}$/) })

const ChangementSchema = z.strictObject({
  champ: z.string().max(40),
  type: z.enum(["ajout", "modif", "retrait"]),
  valeur: z.unknown(),
  lies: Lies.optional(),
  avant: z.unknown(),
  avant_de: z.enum(["memoire", "reprise"]).nullable(),
  confirme: z.literal("ecrit").nullable(),
})
const PropositionSchema = z.strictObject({
  n: z.number().int().min(1).max(PROPOSITIONS_MAX),
  champ: z.string().max(40),
  type: z.enum(["modif", "retrait"]),
  valeur: z.unknown(),
  lies: Lies.optional(),
})
/** Le profil de la conversation après le tour (5.2) : les champs du profil, plus le code de la commune et les formations citées (M-F11). */
const ProfilSchema = z
  .strictObject({
    ...Object.fromEntries(CHAMPS_PROFIL.map((k) => [k, z.unknown()])),
    code_insee: z.string().regex(/^[0-9][0-9AB][0-9]{3}$/).optional(),
    formations_citees: z.array(z.string().regex(ID_FICHE)).max(CITEES_MAX).optional(),
  })
  .partial()

export const EnvoiSchema = z.strictObject({
  v: z.literal(1),
  tour_id: z.string().regex(TOUR_ID),
  le: z.string().datetime({ offset: true }),
  depart: z.enum(["memoire", "reprise", "etat"]),
  profil: ProfilSchema,
  changements: z.array(ChangementSchema).max(40),
  propositions: z
    .array(PropositionSchema)
    .max(PROPOSITIONS_MAX)
    .refine((p) => new Set(p.map((x) => x.n)).size === p.length, "n unique"),
  ecartes: z.array(z.string().max(40)).max(40),
  liste: z.strictObject({ ajouts: z.array(z.string().regex(ID_FICHE)).max(LISTE_MOUVEMENTS_MAX), retraits: z.array(z.string().regex(ID_FICHE)).max(LISTE_MOUVEMENTS_MAX) }),
})
export type Envoi = z.infer<typeof EnvoiSchema>

/**
 * Le profil rangé comme reprise : chaque champ revalidé comme dans Mon compte (bornes, listes fermées, filet M-E5). Une valeur refusée
 * part seule, le reste est rangé. Les formations citées passent telles quelles : le moteur les a coupées aux 27 plus récentes (M-F11).
 */
export function profilRange(p: Envoi["profil"]): { profil: Record<string, unknown>; refuses: string[] } {
  const profil: Record<string, unknown> = {}
  const refuses: string[] = []
  for (const [champ, v] of Object.entries(p)) {
    if (v === undefined || v === null) continue
    if (champ === "code_insee" || champ === "formations_citees") {
      profil[champ] = v
      continue
    }
    if ((CHAMPS_LISTES as string[]).includes(champ)) {
      if (!Array.isArray(v)) {
        refuses.push(champ)
        continue
      }
      const garde = v.flatMap((e) => {
        const lu = valeurValide(champ, e)
        return lu.ok ? [lu.valeur] : []
      })
      if (garde.length !== v.length) refuses.push(champ)
      if (garde.length) profil[champ] = garde
      continue
    }
    const lu = valeurValide(champ, v)
    if (lu.ok) profil[champ] = lu.valeur
    else refuses.push(champ)
  }
  return { profil, refuses }
}

const propositionsRangees = (ps: Envoi["propositions"]) =>
  ps.filter((p) => p.valeur === null || valeurValide(p.champ, p.valeur).ok).map((p) => ({ ...p }) as Record<string, unknown>)

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Les fiches de Claire (CONTRAT 5.2 `liste` : le site construit l'instantané à la réception, depuis la route des fiches du moteur).

/** `null` dans la carte : fiche introuvable (M-L4). La fonction entière rend `null` si la route ne répond pas : les ajouts sont alors refusés. */
export type ChercherFiches = (ids: string[]) => Promise<Map<string, Instantane | null> | null>

export const fichesDuMoteur: ChercherFiches = async (ids) => {
  const api = process.env.ORIENTIA_API_URL
  if (!api) return null
  try {
    const r = await fetch(`${api.replace(/\/$/, "")}/v2/fiches?ids=${encodeURIComponent(ids.join(","))}`, {
      headers: { accept: "application/json", ...(process.env.ORIENTIA_API_KEY ? { authorization: `Bearer ${process.env.ORIENTIA_API_KEY}` } : {}) },
      signal: AbortSignal.timeout(8_000),
    })
    if (!r.ok) return null
    const lu = FichesReponseSchema.safeParse(await r.json())
    if (!lu.success) return null
    const carte = new Map<string, Instantane | null>(ids.map((id) => [id, null]))
    for (const f of lu.data.fiches) carte.set(f.id, instantaneDeLaFiche(f))
    return carte
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------

export type ReceptionMemoire = { statut: 204 | 400 | 401 | 413; ecrite: boolean; motif?: string; issue?: Issue }
interface Issue {
  reprise: "rangee" | "plus_ancienne" | "non_rangee"
  changements: { ecrits: number; ignores: MotifIgnore[] } | "ignores"
  liste: IssueClaire | "ignoree"
}

type LigneTour = { compte_id: string | null; conversation_hache: string | null; etat: string; sensible: boolean | null; memoire: boolean; avis_sur: boolean; cree_le: Date; solde_le: Date | null }

const journal = (x: Record<string, unknown>) => console.info(JSON.stringify({ level: "info", route: "/api/v1/moteur/memoire", ...x }))

export async function recevoirMemoire(
  corps: string,
  entete: string | null | undefined,
  o: { maintenant?: number; fiches?: ChercherFiches } = {},
): Promise<ReceptionMemoire> {
  if (Buffer.byteLength(corps, "utf8") > MEMOIRE_MAX_OCTETS) return { statut: 413, ecrite: false }
  if (!signatureValide(corps, entete, process.env.CLAIRIERE_MEMOIRE_SECRET, o.maintenant)) return { statut: 401, ecrite: false }
  let brut: unknown
  try {
    brut = JSON.parse(corps)
  } catch {
    return { statut: 400, ecrite: false }
  }
  const lu = EnvoiSchema.safeParse(brut)
  if (!lu.success) return { statut: 400, ecrite: false }
  const envoi = lu.data
  const refus = (motif: string): ReceptionMemoire => {
    journal({ refus: motif })
    return { statut: 204, ecrite: false, motif }
  }
  if (!memoireOuverte()) return refus("fermee")
  // Les fiches avant la transaction : pas d'appel réseau pendant que la ligne du tour est verrouillée.
  const instantanes = envoi.liste.ajouts.length ? await (o.fiches ?? fichesDuMoteur)(envoi.liste.ajouts) : new Map<string, Instantane | null>()

  return transaction(async (c) => {
    if (!(await tablesMemoire(c))) return refus("fermee")
    const { rows } = await c.query<LigneTour>(
      "SELECT compte_id, conversation_hache, etat, sensible, memoire, avis_sur, cree_le, solde_le FROM tours WHERE tour_id = $1 FOR UPDATE",
      [envoi.tour_id],
    )
    const t = rows[0]
    if (!t) return refus("tour_inconnu")
    // Un tour sensible est anonymisé à son avis (compte et conversation à NULL) : il tombe ici.
    if (!t.compte_id || !t.conversation_hache) return refus("sans_compte")
    if (t.memoire && !sabotage("reception_sans_idempotence")) return refus("deja_ecrit")
    if (!sabotage("reception_sans_avis") && (t.etat !== "solde" || !t.avis_sur || t.sensible)) return refus("avis")
    if (await conversationSensible(c, t.conversation_hache)) return refus("detresse")
    const { rows: sante } = await c.query("SELECT 1 FROM conversations_sante WHERE cle = $1", [cleSante(t.conversation_hache)])
    if (sante.length && !sabotage("reception_sans_avis")) return refus("sante")

    const compte = t.compte_id
    const conversation = t.conversation_hache
    const { rows: p } = await c.query<{ memoire: boolean }>("SELECT memoire FROM profils WHERE compte_id = $1", [compte])
    const allumee = p[0]?.memoire ?? true
    const avantOubli = await conversationAvantOubli(c, compte, conversation)
    const maintenant = new Date()
    const issue: Issue = { reprise: "non_rangee", changements: "ignores", liste: "ignoree" }

    const { profil, refuses } = profilRange(envoi.profil)
    if (!avantOubli || sabotage("reprise_apres_oubli_rangee")) {
      issue.reprise = await rangerPartMoteur(c, compte, conversation, {
        tour_id: envoi.tour_id, le: envoi.le, depart: envoi.depart, profil, propositions: propositionsRangees(envoi.propositions), reserve_le: t.cree_le.toISOString(),
      })
    }
    // Propositions : jamais appliquées à la mémoire (5.2), rangées avec la reprise seulement.
    if ((allumee || sabotage("eteinte_ecrit")) && (!avantOubli || sabotage("changements_apres_oubli")) && envoi.changements.length) {
      let resultat: { ecrits: number; ignores: MotifIgnore[] } = { ecrits: 0, ignores: [] }
      await changerMemoire(
        compte,
        (m, quand) => {
          const r = appliquerEnvoi(m, envoi.changements, { conversation, reserveLe: t.cree_le, maintenant: quand })
          resultat = { ecrits: r.ecrits, ignores: r.ignores }
          return r.m
        },
        { client: c },
      )
      issue.changements = resultat
    }
    // Ma liste n'est pas touchée par l'oubli (3.1 bis, point 5 ; M-O4) ; mémoire éteinte, elle est ignorée (M-E4).
    if ((allumee || sabotage("eteinte_ecrit")) && (envoi.liste.ajouts.length || envoi.liste.retraits.length)) {
      const ajouts = envoi.liste.ajouts.map((id) => ({ id, instantane: instantanes?.get(id) ?? null }))
      const { r } = await changerListe(compte, (l, le) => appliquerClaire(l, { ajouts, retraits: envoi.liste.retraits }, conversation, le), { client: c })
      issue.liste = r
    }
    await c.query("UPDATE tours SET memoire = true WHERE tour_id = $1", [envoi.tour_id])
    journal({
      ecrit: true,
      allumee,
      avant_oubli: avantOubli,
      depart: envoi.depart,
      reprise: issue.reprise,
      changements: issue.changements === "ignores" ? "ignores" : { ecrits: issue.changements.ecrits, ignores: issue.changements.ignores },
      liste: issue.liste === "ignoree" ? "ignoree" : { ajoutees: issue.liste.ajoutees.length, pleine: issue.liste.pleine.length, introuvables: issue.liste.introuvables.length, retirees: issue.liste.retirees.length },
      fiches_indisponibles: instantanes === null,
      profil_refuses: refuses,
      // Mesure du délai de l'avis (PLAN-SITE 11, lot 3) : réservation et solde du tour jusqu'à l'arrivée de l'envoi. Sert au lot 6 (409 puis réessais).
      delai_reservation_ms: maintenant.getTime() - t.cree_le.getTime(),
      delai_solde_ms: t.solde_le ? maintenant.getTime() - new Date(t.solde_le).getTime() : null,
    })
    return { statut: 204, ecrite: true, issue }
  })
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Le crochet de l'avis (PLAN-SITE 6.2, « Effacements qui suivent la détresse et la santé »), appelé par `solderAvis` dans sa transaction.

/**
 * - avis sûr (v2, `sensible` faux, `sante_ecartee` faux lisible) : `tours.avis_sur` vrai. Rien d'autre ne le pose ; un avis v1, illisible,
 *   ou un tour soldé en panne sans avis le laissent faux, et rien de ce tour ne sera rangé (M-E2) ;
 * - santé vue (v2 avec `sante_ecartee` vrai ou illisible) : la conversation est marquée `conversations_sante`. Ce qui était rangé avant reste
 *   (CONTRAT 7, M-S7) ; les envois suivants de cette conversation sont refusés ;
 * - détresse (`sensible`) : ce que la conversation a appris part de la mémoire, de la trace, des résumés, sa reprise, et les formations que
 *   Claire a ajoutées pendant elle (M-S3 ; D4 du contrat des comptes : toute la conversation).
 *
 * Sous un point de sauvegarde, comme `ecarterSansCasser` (copies.ts) : un échec ici ne casse jamais le solde du tour. Rien à faire sans la 0014.
 */
export async function apresAvisMemoire(
  c: Client,
  t: { tour_id: string; compte_id: string | null; conversation_hache: string | null },
  a: { sur: boolean; sante: boolean; sensible: boolean },
): Promise<void> {
  if (!(await tablesMemoire(c))) return
  await c.query("SAVEPOINT memoire_avis")
  try {
    const sur = sabotage("avis_sur_toujours") ? true : a.sur && !a.sante && !a.sensible
    if (sur) await c.query("UPDATE tours SET avis_sur = true WHERE tour_id = $1", [t.tour_id])
    if (t.conversation_hache && a.sante && !a.sensible && !sabotage("sante_sans_marque")) {
      await c.query("INSERT INTO conversations_sante (cle) VALUES ($1) ON CONFLICT DO NOTHING", [cleSante(t.conversation_hache)])
    }
    if (t.conversation_hache && t.compte_id && a.sensible && !sabotage("sensible_garde_memoire")) await oublierLaConversation(c, t.compte_id, t.conversation_hache)
    await c.query("RELEASE SAVEPOINT memoire_avis")
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT memoire_avis")
    console.error(JSON.stringify({ route: "memoire-avis", erreur: (e as Error).message.slice(0, 200) }))
    await alerterMatteo("memoire-avis", `Mémoire : crochet de l'avis en échec : ${(e as Error).message.slice(0, 200)}`).catch(() => {})
  }
}

async function oublierLaConversation(c: Client, compteId: string, conversation: string): Promise<void> {
  await effacerReprise(c, compteId, conversation)
  await changerMemoire(compteId, (m) => sansLaConversation(m, conversation), { client: c })
  await changerListe(compteId, (l) => ({ l: { ...l, items: l.items.filter((i) => !(i.origine === "claire" && i.conversation === conversation)) }, r: null }), { client: c })
}
