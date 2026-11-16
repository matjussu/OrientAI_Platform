/**
 * Le compteur (docs/comptes/CONTRACT.md, sections 3.4 et 4.3). Deux compteurs : le commercial (5 par semaine, mur) et le coût (40 par jour, pause).
 *
 * Toutes les réservations sont des écritures conditionnelles sur une seule ligne : `... DO UPDATE ... WHERE utilises < limite RETURNING`. Deux onglets à une
 * question restante : PostgreSQL verrouille la ligne, le second relit la valeur à jour, une seule écriture passe (mémoire `feedback_check_before_write_vs_conditional_write`).
 * Le levier `quota_non_atomique` remet une lecture suivie d'une écriture : le test de concurrence doit alors rougir.
 *
 * Le navigateur ne décide de rien. Une ligne sans avis après 10 minutes est soldée comme panne, en faveur de l'élève.
 */
import { createHash } from "node:crypto"

import type { PoolClient } from "pg"

import { base, transaction } from "./base"
import { billetDuTour, entreeAdresse, jourDeParis, sujetDe, tourIdDe, type ClasseBillet, type ModeBillet, type MotifPause } from "./billet"
import { droitOuvert } from "./droits"
import { identiteDe, type Identite } from "./identite"
import type { EtatCompteur } from "./moi"
import { lireProfil } from "./profil"
import { reglages } from "./reglages"
import { sabotage } from "./sabotage"
import { compteurActif } from "./interrupteur"
import { repriseOuverte } from "@/lib/reprise/interrupteur"
import { ecarterSansCasser } from "./copies"
import { etatRelecture, relectureOuverte } from "./relecture"

type Client = Pick<PoolClient, "query">

export const hacher = (texte: string) => createHash("sha256").update(texte).digest("hex")
const secretSujet = () => {
  const s = process.env.CLAIRIERE_SUJET_SECRET
  if (!s) throw new Error("CLAIRIERE_SUJET_SECRET absente")
  return s
}
/** Fenêtre unique d'un visiteur : sa question ne revient pas le samedi. */
const FENETRE_VISITEUR = "2000-01-01T00:00:00Z"

async function prendreQuota(c: Client, sujet: string, fenetre: string | Date, limite: number): Promise<boolean> {
  if (sabotage("quota_non_atomique")) {
    const { rows } = await c.query("SELECT utilises FROM quotas WHERE sujet = $1 AND fenetre = $2", [sujet, fenetre])
    if ((rows[0]?.utilises ?? 0) >= limite) return false
    await new Promise((r) => setTimeout(r, 400))
    await c.query("INSERT INTO quotas (sujet, fenetre, utilises) VALUES ($1, $2, 1) ON CONFLICT (sujet, fenetre) DO UPDATE SET utilises = quotas.utilises + 1", [sujet, fenetre])
    return true
  }
  const { rows } = await c.query(
    `INSERT INTO quotas (sujet, fenetre, utilises) SELECT $1, $2, 1 WHERE $3::int > 0
     ON CONFLICT (sujet, fenetre) DO UPDATE SET utilises = quotas.utilises + 1 WHERE quotas.utilises < $3
     RETURNING utilises`,
    [sujet, fenetre, limite],
  )
  return rows.length === 1
}
const rendreQuota = (c: Client, sujet: string, fenetre: string | Date) => c.query("UPDATE quotas SET utilises = utilises - 1 WHERE sujet = $1 AND fenetre = $2 AND utilises > 0", [sujet, fenetre])

async function prendreCout(c: Client, sujet: string, jour: string, limite: number): Promise<boolean> {
  const { rows } = await c.query(
    `INSERT INTO couts_jour (sujet, jour, tours) VALUES ($1, $2, 1)
     ON CONFLICT (sujet, jour) DO UPDATE SET tours = couts_jour.tours + 1 WHERE couts_jour.tours < $3
     RETURNING tours`,
    [sujet, jour, limite],
  )
  return rows.length === 1
}
const rendreCout = (c: Client, sujet: string, jour: string) => c.query("UPDATE couts_jour SET tours = tours - 1 WHERE sujet = $1 AND jour = $2 AND tours > 0", [sujet, jour])

async function prendrePlafond(c: Client, cle: string, jour: string, limite: number): Promise<boolean> {
  const { rows } = await c.query(
    `INSERT INTO plafonds_visiteurs (cle, jour, tours) VALUES ($1, $2, 1)
     ON CONFLICT (cle, jour) DO UPDATE SET tours = plafonds_visiteurs.tours + 1 WHERE plafonds_visiteurs.tours < $3
     RETURNING tours`,
    [cle, jour, limite],
  )
  return rows.length === 1
}
const rendrePlafond = (c: Client, cle: string, jour: string) => c.query("UPDATE plafonds_visiteurs SET tours = tours - 1 WHERE cle = $1 AND jour = $2 AND tours > 0", [cle, jour])

export interface LigneTour {
  tour_id: string
  sujet: string
  compte_id: string | null
  classe: string
  etat: string
  reserve_commercial: boolean
  reserve_cout: boolean
  reserve_plafond: boolean
  fenetre: Date | null
  jour: string
  adresse_hachee: string | null
  conversation_hache: string | null
}

const jourDe = (j: string) => j.slice(0, 10)

/** Rend ce que le tour avait réservé. `commercial` ou `cout` à faux : on garde cette partie. */
async function rendreReservations(c: Client, t: LigneTour, parties: { commercial: boolean; cout: boolean; plafond: boolean }) {
  if (parties.commercial && t.reserve_commercial && t.fenetre) await rendreQuota(c, t.sujet, t.fenetre)
  if (parties.cout && t.reserve_cout) await rendreCout(c, t.sujet, jourDe(t.jour))
  if (parties.plafond && t.reserve_plafond) {
    if (t.adresse_hachee) await rendrePlafond(c, `adresse:${t.adresse_hachee}`, jourDe(t.jour))
    await rendrePlafond(c, "global", jourDe(t.jour))
  }
}

async function solderPannes(c: Client, sujet: string | null, minutes: number): Promise<number> {
  // `RETURNING` rend la ligne APRÈS l'écriture : l'état d'avant se lit à part. Avant la revue du 05/11, `etat` valait toujours `panne` ici, et un tour lancé rendait son coût.
  const { rows } = await c.query<LigneTour & { etat_avant: string }>(
    `WITH avant AS (
       SELECT tour_id, etat FROM tours
       WHERE etat IN ('reserve', 'lance') AND cree_le < now() - ($1 || ' minutes')::interval AND ($2::text IS NULL OR sujet = $2)
       FOR UPDATE
     )
     UPDATE tours t SET etat = 'panne', commercial = 0, solde_le = now() FROM avant WHERE t.tour_id = avant.tour_id
     RETURNING t.*, avant.etat AS etat_avant`,
    [String(minutes), sujet],
  )
  // Le coût réel n'est pas connu : l'élève ne paie rien, mais un tour lancé a pu coûter. Il reste au compteur de coût et au plafond des visiteurs.
  for (const t of rows) await rendreReservations(c, t, { commercial: true, cout: t.etat_avant !== "lance", plafond: t.etat_avant !== "lance" })
  // Soldé en panne, sans avis : on ne sait pas s'il était sensible. Les copies de sa conversation partent (contrat, 12.4).
  for (const t of rows) if (t.conversation_hache) await ecarterSansCasser(c, t.conversation_hache)
  return rows.length
}

export type IssueIntrouvable = "rien" | "en_preparation" | "panne" | "rendue"

/**
 * Contrat de reprise, 6.1 : le moteur ne retrouve pas ce tour. Une question ne reste jamais comptée sans que sa réponse ait pu être
 * retrouvée, et ne devient jamais gratuite par une reprise (relecture indépendante du 16/11, trois scénarios reproduits) :
 * - `reserve` : le relais n'a pas encore lancé le tour au moteur ; rien n'est soldé, la reprise est à refaire (`en_preparation`) ;
 * - `lance` : le moteur a rangé le tour avant que le relais ne le marque lancé (OrientIA `demarrer_production`, appelé avant la réponse
 *   du flux) ; s'il ne le connaît plus, il a redémarré, et aucun avis ne viendra : panne tout de suite ;
 * - `solde`, compté, texte jamais parti : la question est rendue ;
 * et toujours sous LA conversation du tour : une reprise envoyée sous une autre conversation reçoit aussi « inconnu », et ne solde rien.
 * Un tour arrêté répond `TOUR_ARRETE` au relais, qui n'appelle pas cette fonction. Le plafond des visiteurs suit le coût (revue du 05/11).
 * `compte` : la question compte-t-elle après coup ; `null` si le site n'en sait rien (comptes fermés, tour inconnu de la base).
 */
export async function solderIntrouvable(tourId: string, cid: string): Promise<{ issue: IssueIntrouvable; compte: boolean | null }> {
  if (!compteurActif() || !repriseOuverte()) return { issue: "rien", compte: null }
  return transaction(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [tourId])
    // `perime` : réservé depuis plus que le délai de panne. Le relais est mort entre la réservation et l'appel au moteur ; sans cette borne,
    // le client relançait « en préparation » sans fin, et un visiteur n'était soldé qu'à la tâche quotidienne (contre-relecture du 16/11).
    const { rows } = await c.query<LigneTour & { commercial: number | null; texte_envoye: boolean; rendue_introuvable_le: Date | null; perime: boolean }>(
      "SELECT *, cree_le < now() - ($2 || ' minutes')::interval AS perime FROM tours WHERE tour_id = $1 FOR UPDATE",
      [tourId, String(reglages().soldePanneMinutes)],
    )
    const t = rows[0]
    if (!t) return { issue: "rien" as const, compte: null }
    const compteAvant = t.etat === "solde" ? t.commercial === 1 : t.etat === "panne" || t.etat === "rendu" ? false : null
    if (t.conversation_hache !== hacher(cid) && !sabotage("introuvable_sans_conversation")) return { issue: "rien" as const, compte: compteAvant }
    if (t.etat === "reserve" && !t.perime && !sabotage("introuvable_reserve_solde")) return { issue: "en_preparation" as const, compte: null }
    if (t.etat === "reserve" || t.etat === "lance") {
      await c.query("UPDATE tours SET etat = 'panne', commercial = 0, solde_le = now() WHERE tour_id = $1", [tourId])
      await rendreReservations(c, t, { commercial: true, cout: t.etat !== "lance", plafond: t.etat !== "lance" })
      if (t.conversation_hache) await ecarterSansCasser(c, t.conversation_hache)
      return { issue: "panne" as const, compte: false }
    }
    const aRendre = t.etat === "solde" && t.commercial === 1 && !t.texte_envoye && !t.rendue_introuvable_le
    if (!aRendre || sabotage("introuvable_sans_rendu")) return { issue: "rien" as const, compte: compteAvant }
    if (t.fenetre) await rendreQuota(c, t.sujet, t.fenetre)
    await c.query("UPDATE tours SET commercial = 0, rendue_introuvable_le = now() WHERE tour_id = $1", [tourId])
    return { issue: "rendue" as const, compte: false }
  })
}

/** Ce que la base sait du décompte de ce tour, sans rien écrire (reprise coupée) : vrai, faux, ou `null` si elle n'en sait rien. */
export async function questionCompte(tourId: string): Promise<boolean | null> {
  if (!compteurActif() || !repriseOuverte()) return null
  const { rows } = await base().query<{ etat: string; commercial: number | null }>("SELECT etat, commercial FROM tours WHERE tour_id = $1", [tourId])
  const t = rows[0]
  return !t ? null : t.etat === "solde" ? t.commercial === 1 : t.etat === "panne" || t.etat === "rendu" ? false : null
}

/** Contrat de reprise, 6.1 : une reprise a livré la trame du texte. « Jamais rendue si lue » : la règle introuvable ne la rendra plus. */
export async function noterTexteLivre(tourId: string): Promise<void> {
  if (!compteurActif() || !repriseOuverte() || sabotage("texte_jamais_note")) return
  await base().query("UPDATE tours SET texte_envoye = true, texte_livre_le = COALESCE(texte_livre_le, now()) WHERE tour_id = $1", [tourId])
}

/** Pour une tâche planifiée : les sujets qui ne reviennent pas gardent sinon leurs réservations. */
// Dans une transaction : l'effacement des copies d'une conversation se fait sous un point de sauvegarde (copies.ts, `ecarterSansCasser`), qui
// n'existe qu'en transaction ; et le solde des pannes devient atomique.
export const solderToutesPannes = () => transaction((c) => solderPannes(c, null, reglages().soldePanneMinutes))

export async function pauseActive(c: Client, sujet: string): Promise<{ motif: "quarante" | "blocage"; leve_le: Date | null } | null> {
  const { rows } = await c.query(`SELECT motif, leve_le FROM pauses WHERE sujet = $1 AND (leve_le IS NULL OR leve_le > now()) ORDER BY id DESC LIMIT 1`, [sujet])
  return rows[0] ?? null
}

/** Minuit à Paris, le lendemain (D16 : levée seule à minuit, sauf blocage). */
const LENDEMAIN_PARIS = `(date_trunc('day', now() AT TIME ZONE 'Europe/Paris') + interval '1 day') AT TIME ZONE 'Europe/Paris'`

export type Reservation =
  | { refus: true; statut: 403 | 409; code: "ONBOARDING_REQUIS" | "BILLET_DEJA_UTILISE"; message: string; identite: Identite | null }
  | { refus: false; billet: string | null; tourId: string; classe: ClasseBillet; mode: ModeBillet; motif: MotifPause | null; identite: Identite | null; suivi: boolean; alerte: string | null; murLocal?: false }
  /** Rafale d'une adresse sans compte : le relais répond sans appeler le moteur, avec l'encart d'aide (contrat, 3.4). */
  | { refus: false; murLocal: true; identite: Identite | null }

function billetDe(entree: string, classe: ClasseBillet, mode: ModeBillet, motif: MotifPause | null, tourCle: string, cid: string, sansCerveau = false, relecture?: boolean) {
  return billetDuTour({ entreeSujet: entree, classe, mode, tourCle, cid, ...(motif ? { motifPause: motif } : {}), ...(sansCerveau ? { sansCerveau } : {}), ...(relecture !== undefined ? { relecture } : {}) })
}

/**
 * Le déroulé de l'étude du 03/11, 6.2, étapes 1 à 3. Base injoignable : mode `pause`, motif `indisponible` : le filtre tourne, la détresse reste servie, et rien ne part
 * au cerveau sans compter. Comptes fermés ou sans `DATABASE_URL`, c'est L1 seul : pas de compteur.
 */
export async function reserverTour(entetes: Headers, tourCle: string, cid: string): Promise<Reservation> {
  if (!compteurActif()) {
    const b = billetDe(entreeAdresse(entetes), "gratuit", "complet", null, tourCle, cid)
    return { refus: false, billet: b.billet, tourId: b.tourId, classe: "gratuit", mode: "complet", motif: null, identite: null, suivi: false, alerte: null }
  }
  // Sans secret, pas de billet, et un moteur en `verifie` servirait `gratuit` en `complet`, quoi que le compteur ait décidé (revue du 05/11). Une erreur de configuration ne rouvre rien.
  if (!process.env.CLAIRIERE_BILLET_SECRET || !process.env.CLAIRIERE_SUJET_SECRET) {
    console.error(JSON.stringify({ route: "reserverTour", erreur: "secret du billet absent" }))
    return { refus: false, murLocal: true, identite: null }
  }
  let identite: Identite | null = null
  try {
    identite = await identiteDe(entetes)
    return await reserverAvecBase(identite, entetes, tourCle, cid)
  } catch (e) {
    console.error(JSON.stringify({ route: "reserverTour", erreur: (e as Error).name, message: (e as Error).message.slice(0, 200) }))
    const b = billetDe(identite?.entree ?? entreeAdresse(entetes), "sans_compte", "pause", "indisponible", tourCle, cid)
    return { refus: false, billet: b.billet, tourId: b.tourId, classe: "sans_compte", mode: "pause", motif: "indisponible", identite, suivi: false, alerte: null }
  }
}

async function reserverAvecBase(identite: Identite, entetes: Headers, tourCle: string, cid: string): Promise<Reservation> {
  const R = reglages()
  const secret = secretSujet()
  const sujet = sujetDe(identite.entree, secret)
  const tourId = tourIdDe(sujet, tourCle, secret)
  const compteId = identite.compte?.id ?? null
  let classe: ClasseBillet = "sans_compte"
  if (compteId) {
    const profil = await lireProfil(compteId)
    if (!profil?.naissance_chiffree) return { refus: true, statut: 403, code: "ONBOARDING_REQUIS", message: "Aucune question ne part sans âge connu.", identite }
    classe = (await droitOuvert(compteId)) ? "premium" : "gratuit"
  }
  const jour = jourDeParis()
  const adresse = classe === "sans_compte" ? sujetDe(entreeAdresse(entetes), secret) : null

  return transaction(async (c) => {
    // Un seul passage à la fois pour un même tour : la reprise après 409 et un double envoi ne réservent jamais deux fois.
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [tourId])
    await solderPannes(c, sujet, R.soldePanneMinutes)
    // Sans cookie, chaque appel est un visiteur neuf : ni verrou, ni limite de débit par sujet au moteur. Une rafale paierait le filtre sans fin, et le budget du jour avec (revue du 05/11).
    // Avant toute écriture sur le tour : ce refus ne touche à rien de réservé.
    if (classe === "sans_compte" && !(await prendrePlafond(c, `minute:${adresse}:${Math.floor(Date.now() / 60_000)}`, jour, R.visiteursParMinute))) return { refus: false as const, murLocal: true as const, identite: null }
    const { rows: existants } = await c.query<LigneTour>("SELECT * FROM tours WHERE tour_id = $1", [tourId])
    const existant = existants[0]
    if (existant && !["reserve", "rendu"].includes(existant.etat)) return { refus: true as const, statut: 409 as const, code: "BILLET_DEJA_UTILISE" as const, message: "Cette question a déjà été envoyée.", identite }
    if (existant?.etat === "reserve") await rendreReservations(c, existant, { commercial: true, cout: true, plafond: true })

    let mode: ModeBillet = "complet"
    let motif: MotifPause | null = null
    let reserveCommercial = false, reserveCout = false, reservePlafond = false, sansCerveau = false, alerte: string | null = null
    let fenetre: string | Date | null = null

    const pause = await pauseActive(c, sujet)
    if (pause) {
      mode = "pause"
      motif = pause.motif
    } else if (classe === "sans_compte") {
      fenetre = FENETRE_VISITEUR
      reserveCommercial = await prendreQuota(c, sujet, fenetre, R.questionsSansCompte)
      if (reserveCommercial) {
        const parAdresse = await prendrePlafond(c, `adresse:${adresse}`, jour, R.parAdresseJour)
        const global = parAdresse && (await prendrePlafond(c, "global", jour, R.visiteursJour))
        if (parAdresse && !global) await rendrePlafond(c, `adresse:${adresse}`, jour)
        if (!global) {
          await rendreQuota(c, sujet, fenetre)
          reserveCommercial = false
        }
        reservePlafond = global
      }
      if (!reserveCommercial) {
        mode = "quota"
        // Une détresse au mur va au cerveau (contrat, 3.3), et personne ne compte ces tours d'un visiteur sans lendemain : au-delà du plafond de l'adresse, l'aide seule (D1).
        sansCerveau = !(await prendrePlafond(c, `mur:${adresse}`, jour, R.parAdresseJour))
      } else reserveCout = await prendreCout(c, sujet, jour, R.seuilJour)
    } else {
      // Cette écriture verrouille déjà la ligne du sujet jusqu'au COMMIT : deux onglets passent l'un après l'autre. La garantie tient donc deux fois, et le levier doit retirer
      // les deux écritures conditionnelles pour la faire rougir (mesuré le 05/11 : sans ça, il restait vert).
      reserveCout = sabotage("quota_non_atomique") ? true : await prendreCout(c, sujet, jour, R.seuilJour)
      if (!reserveCout) {
        // Le seuil de 40 : la pause s'écrit et s'annonce une seule fois, levée à minuit sauf blocage (D16).
        await c.query(`INSERT INTO pauses (compte_id, sujet, motif, leve_le) VALUES ($1, $2, 'quarante', ${LENDEMAIN_PARIS})`, [compteId, sujet])
        mode = "pause"
        motif = "quarante"
        alerte = `Compte en pause : ${R.seuilJour} tours aujourd'hui.`
      } else if (classe === "gratuit") {
        const { rows } = await c.query<{ f: Date }>("SELECT fenetre_samedi(now(), $1) AS f", [R.samediHeure])
        fenetre = rows[0].f
        reserveCommercial = await prendreQuota(c, sujet, fenetre, R.quotaSemaine)
        if (!reserveCommercial) mode = "quota"
      }
    }

    await c.query(
      `INSERT INTO tours (tour_id, sujet, compte_id, tour_cle, conversation_hache, classe, mode, etat, reserve_commercial, reserve_cout, reserve_plafond, fenetre, jour, adresse_hachee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'reserve', $8, $9, $10, $11, $12, $13)
       ON CONFLICT (tour_id) DO UPDATE SET etat = 'reserve', conversation_hache = $5, classe = $6, mode = $7, reserve_commercial = $8, reserve_cout = $9, reserve_plafond = $10, fenetre = $11, jour = $12, adresse_hachee = $13, cree_le = now()`,
      [tourId, sujet, compteId, tourCle, hacher(cid), classe, mode, reserveCommercial, reserveCout, reservePlafond, fenetre, jour, adresse],
    )
    // Le bit de relecture (contrat, 12.1) : seulement avec CLAIRIERE_RELECTURE, seulement pour un compte, tel que la case vaut à cet instant.
    const relecture = relectureOuverte() && compteId ? (await etatRelecture(compteId, c)).relecture : undefined
    const b = billetDe(identite.entree, classe, mode, motif, tourCle, cid, sansCerveau, relecture)
    return { refus: false as const, billet: b.billet, tourId, classe, mode, motif, identite, suivi: true, alerte }
  })
}

/** Le moteur a accepté : le tour est lancé. */
export async function marquerLance(tourId: string): Promise<void> {
  await base().query("UPDATE tours SET etat = 'lance' WHERE tour_id = $1 AND etat = 'reserve'", [tourId])
}

/** Le moteur a refusé (409, panne avant le flux) : la réservation revient, la tentative suivante la reprend (contrat, 3.4). */
export async function rendreTour(tourId: string): Promise<void> {
  await transaction(async (c) => {
    const { rows } = await c.query<LigneTour>("UPDATE tours SET etat = 'rendu' WHERE tour_id = $1 AND etat = 'reserve' RETURNING *", [tourId])
    if (rows[0]) {
      await rendreReservations(c, rows[0], { commercial: true, cout: true, plafond: true })
      await c.query("UPDATE tours SET reserve_commercial = false, reserve_cout = false, reserve_plafond = false WHERE tour_id = $1", [tourId])
    }
  })
}

export interface Avis {
  tour_id: string
  fin: "normale" | "erreur" | "quitte" | "mur" | "aide_seule"
  court_circuit: boolean
  erreur: string | null
  secours: string
  sensible: boolean
  texte_envoye?: boolean
  cout_usd: number | null
}

/** La règle du contrat, 4.3 : elle tient ici, et nulle part ailleurs côté site. */
export function solde(a: Pick<Avis, "fin" | "court_circuit" | "erreur" | "secours" | "sensible" | "texte_envoye">): { commercial: 0 | 1; cout: 0 | 1 } {
  // Quittée une fois le texte envoyé, elle est reçue : elle compte (décision 14329). Un tour ne se solde qu'une fois (`solderAvis`), donc une reprise ne compte pas deux fois.
  const recue = a.fin === "normale" || (a.fin === "quitte" && Boolean(a.texte_envoye) && !sabotage("quitte_gratuit"))
  const vraie = recue && !a.court_circuit && !a.erreur && a.secours === "aucun" && !a.sensible
  return { commercial: vraie ? 1 : 0, cout: a.fin === "mur" || a.fin === "aide_seule" || a.court_circuit ? 0 : 1 }
}

export type ResultatAvis = "solde" | "deja" | "inconnu"

/** Le tour avait été rendu, et le moteur l'a lancé quand même (réponse perdue entre les deux) : l'avis fait foi. Sans condition de plafond, le tour a eu lieu. */
async function recompter(c: Client, t: LigneTour, s: { commercial: 0 | 1; cout: 0 | 1 }) {
  if (s.commercial && t.fenetre) await c.query("INSERT INTO quotas (sujet, fenetre, utilises) VALUES ($1, $2, 1) ON CONFLICT (sujet, fenetre) DO UPDATE SET utilises = quotas.utilises + 1", [t.sujet, t.fenetre])
  if (!s.cout) return
  await c.query("INSERT INTO couts_jour (sujet, jour, tours) VALUES ($1, $2, 1) ON CONFLICT (sujet, jour) DO UPDATE SET tours = couts_jour.tours + 1", [t.sujet, jourDe(t.jour)])
  if (t.classe === "sans_compte" && t.adresse_hachee) {
    for (const cle of [`adresse:${t.adresse_hachee}`, "global"]) await c.query("INSERT INTO plafonds_visiteurs (cle, jour, tours) VALUES ($1, $2, 1) ON CONFLICT (cle, jour) DO UPDATE SET tours = plafonds_visiteurs.tours + 1", [cle, jourDe(t.jour)])
  }
}

/**
 * Une détresse ne laisse pas de trace qui remonte à l'élève (D4, revue du 05/11). La ligne de coût reste, pour la dépense et pour refuser un rejeu ; elle ne dit plus de qui elle vient.
 * Le tableau de bord de Matteo compte donc un tour de moins pour ce compte : c'est voulu.
 */
const anonymiser = (c: Client, tourId: string) =>
  c.query("UPDATE tours SET compte_id = NULL, sujet = 'anonyme:' || tour_id, tour_cle = tour_id, conversation_hache = NULL, adresse_hachee = NULL WHERE tour_id = $1", [tourId])

/** Idempotent : le premier avis solde, les suivants ne changent rien. Un avis après le solde de panne met à jour le coût, jamais le compteur commercial. */
/**
 * `premier` : joué au premier solde seulement, dans la même transaction, avant l'anonymisation d'un tour sensible (le comptage lit le profil
 * à ce moment-là, puis le lien se coupe). Un avis rejoué rend « deja » et ne le rejoue pas : un tour ne compte qu'une fois.
 */
export async function solderAvis(a: Avis, apres?: (c: PoolClient, t: LigneTour) => Promise<void>, premier?: (c: PoolClient, t: LigneTour) => Promise<void>): Promise<ResultatAvis> {
  return transaction(async (c) => {
    const s = solde(a)
    const { rows: avant } = await c.query<{ etat: string }>("SELECT etat FROM tours WHERE tour_id = $1 FOR UPDATE", [a.tour_id])
    const condition = sabotage("solde_double") ? "" : "AND etat IN ('reserve', 'lance', 'rendu')"
    const { rows } = await c.query<LigneTour>(
      `UPDATE tours SET etat = 'solde', fin = $2, commercial = $3, cout = $4, cout_usd = $5, sensible = $6, solde_le = now() WHERE tour_id = $1 ${condition} RETURNING *`,
      [a.tour_id, a.fin, s.commercial, s.cout, a.cout_usd, a.sensible],
    )
    const t = rows[0]
    if (!t) {
      const { rowCount } = await c.query("UPDATE tours SET cout_usd = COALESCE($2, cout_usd), sensible = COALESCE(sensible, false) OR $3 WHERE tour_id = $1", [a.tour_id, a.cout_usd, a.sensible])
      if (rowCount === 0) return "inconnu"
      if (premier && sabotage("comptage_double")) {
        const { rows: l } = await c.query<LigneTour>("SELECT * FROM tours WHERE tour_id = $1", [a.tour_id])
        await premier(c, l[0])
      }
      if (a.sensible) {
        const { rows: l } = await c.query<LigneTour>("SELECT * FROM tours WHERE tour_id = $1", [a.tour_id])
        if (apres) await apres(c, l[0])
        await anonymiser(c, a.tour_id)
      }
      return "deja"
    }
    // Contrat de reprise, 6.1 : la règle « réponse introuvable » lit si le texte est parti. Colonne de la migration 0015, écrite seulement
    // reprise ouverte, la migration étant jouée avant l'allumage.
    // Une reprise qui a déjà livré le texte (`texte_livre_le`) l'emporte sur un avis arrivé après elle (avis relancé).
    if (repriseOuverte()) await c.query("UPDATE tours SET texte_envoye = ($2 OR texte_livre_le IS NOT NULL) WHERE tour_id = $1", [a.tour_id, a.texte_envoye === true && !sabotage("texte_jamais_note")])
    if (avant[0]?.etat === "rendu") await recompter(c, t, s)
    // Le plafond des visiteurs borne la dépense, pas la question de l'élève : il suit le coût. Avant la revue du 05/11, il suivait le compteur commercial : quitter le flux le rendait.
    else await rendreReservations(c, t, { commercial: s.commercial === 0, cout: s.cout === 0, plafond: s.cout === 0 })
    if (apres) await apres(c, t)
    if (premier) await premier(c, t)
    if (a.sensible) await anonymiser(c, a.tour_id)
    return "solde"
  })
}

/** `/moi` (contrat, section 6). Lu sans rien réserver. Ne pose pas de cookie : un visiteur neuf a sa question. */
export async function lireCompteur(entetes: Headers, compteId: string | null, premium: boolean): Promise<EtatCompteur> {
  const R = reglages()
  const secret = secretSujet()
  if (!compteId) {
    const { visiteurDuCookie } = await import("./identite")
    const id = visiteurDuCookie(entetes)
    if (!id) return { reste: R.questionsSansCompte, retour_le: null, pause: null }
    const { rows } = await base().query("SELECT utilises FROM quotas WHERE sujet = $1 AND fenetre = $2", [sujetDe(`visiteur:${id}`, secret), FENETRE_VISITEUR])
    return { reste: Math.max(0, R.questionsSansCompte - (rows[0]?.utilises ?? 0)), retour_le: null, pause: null }
  }
  const sujet = sujetDe(`compte:${compteId}`, secret)
  // En transaction, comme `solderToutesPannes` : l'effacement des copies se fait sous un point de sauvegarde.
  await transaction((c) => solderPannes(c, sujet, R.soldePanneMinutes))
  const pause = await pauseActive(base(), sujet)
  const etatPause = pause ? { motif: pause.motif, leve_le: pause.leve_le ? new Date(pause.leve_le).toISOString() : null } : null
  if (premium) return { reste: null, retour_le: null, pause: etatPause }
  const { rows } = await base().query<{ f: Date; retour: Date; utilises: number | null }>(
    `SELECT f.f, (f.f AT TIME ZONE 'Europe/Paris' + interval '7 days') AT TIME ZONE 'Europe/Paris' AS retour, q.utilises
     FROM (SELECT fenetre_samedi(now(), $2) AS f) f LEFT JOIN quotas q ON q.sujet = $1 AND q.fenetre = f.f`,
    [sujet, R.samediHeure],
  )
  return { reste: Math.max(0, R.quotaSemaine - (rows[0].utilises ?? 0)), retour_le: new Date(rows[0].retour).toISOString(), pause: etatPause }
}

