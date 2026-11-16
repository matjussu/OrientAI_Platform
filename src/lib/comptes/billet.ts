/**
 * Billet signé du site vers le moteur (contrat comptes, docs/comptes/CONTRACT.md, section 2). Côté serveur seulement : les secrets
 * ne vont jamais au navigateur. Vecteurs : docs/comptes/CONTRACT-vecteurs.json, rejoués par billet.test.ts et par le moteur.
 *
 * Levier de falsification (règle 9), jamais posé en prod : CLAIRIERE_SABOTAGE_BILLET=non_signe, le relais n'envoie plus de billet.
 */
import { createHmac } from "node:crypto"

export type ClasseBillet = "sans_compte" | "gratuit" | "premium" | "temoin"
export type ModeBillet = "complet" | "quota" | "pause"
export type MotifPause = "quarante" | "blocage" | "indisponible" | "budget"

export const DUREE_BILLET_S = 300

const b64u = (octets: Buffer) => octets.toString("base64url")
const hmac = (secret: string, texte: string) => createHmac("sha256", secret).update(texte, "utf8").digest()

export function signerBillet(charge: Record<string, unknown>, secret: string): string {
  const entete = `v1.${b64u(Buffer.from(JSON.stringify(charge), "utf8"))}`
  return `${entete}.${b64u(hmac(secret, entete))}`
}

/** Contrat, 2.1 : opaque, le moteur ne peut pas retrouver le compte. */
export const sujetDe = (entree: string, secret: string) => b64u(hmac(secret, entree)).slice(0, 32)

/** Contrat, 2.2 : la même clé donne le même tour, donc la reprise après 409 ne crée pas un second tour. */
export const tourIdDe = (sujet: string, tourCle: string, secret: string) => b64u(hmac(secret, `tour:${sujet}:${tourCle}`)).slice(0, 32)

/** L'adresse hachée avec le jour : jamais l'adresse en clair, et elle ne suit personne d'un jour à l'autre. */
export const jourDeParis = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d)

export interface DemandeBillet {
  tourCle: string
  cid: string
  entreeSujet: string
  classe: ClasseBillet
  mode: ModeBillet
  motifPause?: MotifPause
  /** Mode `quota` : une détresse reçoit l'aide seule, sans cerveau (contrat, 2). Un moteur qui ne connaît pas ce champ l'ignore. */
  sansCerveau?: boolean
  /**
   * La case « Aider à améliorer Claire » telle qu'elle vaut à l'émission (amendement F, O1) : le billet reste en `v: 1`, le champ est
   * facultatif, absent = faux, et le moteur ne copie jamais sans lui. Jamais levé pour un visiteur ni un témoin (vecteurs BR5, BR6).
   */
  relecture?: boolean
  /** Contrat de reprise, 4.2 et 4.3 : absent pour un envoi ; `reprise` ou `arret` pour ces routes du moteur, qui refusent tout autre billet. */
  usage?: "reprise" | "arret"
  maintenant?: number
}

export interface BilletSigne {
  /** Absent : secrets non posés, le moteur en `verifie` tolère encore l'absence (contrat, 2.4). */
  billet: string | null
  tourId: string
  sujet: string | null
}

export function billetDuTour(d: DemandeBillet): BilletSigne {
  const secret = process.env.CLAIRIERE_BILLET_SECRET
  const secretSujet = process.env.CLAIRIERE_SUJET_SECRET
  if (!secret || !secretSujet || process.env.CLAIRIERE_SABOTAGE_BILLET === "non_signe") {
    return { billet: null, tourId: crypto.randomUUID(), sujet: null }
  }
  const sujet = sujetDe(d.entreeSujet, secretSujet)
  const tourId = tourIdDe(sujet, d.tourCle, secretSujet)
  const iat = d.maintenant ?? Math.floor(Date.now() / 1000)
  const charge = {
    v: 1, tour_id: tourId, sujet, cid: d.cid, classe: d.classe, mode: d.mode, iat, exp: iat + DUREE_BILLET_S,
    ...(d.motifPause ? { motif_pause: d.motifPause } : {}),
    ...(d.sansCerveau ? { sans_cerveau: true } : {}),
    ...(d.relecture !== undefined ? { relecture: d.relecture && d.classe !== "sans_compte" && d.classe !== "temoin" } : {}),
    ...(d.usage ? { usage: d.usage } : {}),
  }
  return { billet: signerBillet(charge, secret), tourId, sujet }
}

/** Sujet d'un appel sans compte : l'adresse réelle, que Vercel réécrit lui-même (documentation Vercel, 03/11). */
export function entreeAdresse(entetes: Headers): string {
  const adresse = entetes.get("x-vercel-forwarded-for") ?? entetes.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"
  return `ip:${adresse}:${jourDeParis()}`
}
