/**
 * Qui pose la question (docs/comptes/CONTRACT.md, 2.1) : un compte par sa session, sinon un visiteur par un cookie signé, jamais lisible côté navigateur.
 * Effacer le cookie donne un nouveau visiteur : c'est le plafond par adresse et le plafond global qui protègent vraiment (étude du 03/11, 6.2).
 */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto"

import { compteDepuisSession, type Compte } from "./session"

export const COOKIE_VISITEUR = "clairiere_visiteur"
const UN_AN_S = 365 * 86_400

function signer(id: string): string {
  const secret = process.env.CLAIRIERE_SUJET_SECRET
  if (!secret) throw new Error("CLAIRIERE_SUJET_SECRET absente")
  return createHmac("sha256", secret).update(`visiteur:${id}`).digest("base64url")
}

function lireCookie(entetes: Headers, nom: string): string | null {
  for (const morceau of (entetes.get("cookie") ?? "").split(";")) {
    const [k, ...v] = morceau.trim().split("=")
    if (k === nom) return v.join("=")
  }
  return null
}

/** L'identifiant du visiteur si le cookie est bien signé par nous. Un cookie fabriqué vaut « pas de cookie ». */
export function visiteurDuCookie(entetes: Headers): string | null {
  const brut = lireCookie(entetes, COOKIE_VISITEUR)
  if (!brut) return null
  const [id, sig] = brut.split(".")
  if (!id || !sig) return null
  const attendu = Buffer.from(signer(id))
  const recu = Buffer.from(sig)
  return attendu.length === recu.length && timingSafeEqual(attendu, recu) ? id : null
}

export interface Identite {
  compte: Compte | null
  /** Entrée du sujet : `compte:<id>` ou `visiteur:<id>`. */
  entree: string
  /** À poser sur la réponse si le visiteur vient d'être créé. */
  cookieAPoser: string | null
}

export function cookieVisiteur(id: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
  return `${COOKIE_VISITEUR}=${id}.${signer(id)}; Path=/; Max-Age=${UN_AN_S}; HttpOnly; SameSite=Lax${secure}`
}

export async function identiteDe(entetes: Headers): Promise<Identite> {
  const compte = await compteDepuisSession(entetes)
  if (compte) return { compte, entree: `compte:${compte.id}`, cookieAPoser: null }
  const existant = visiteurDuCookie(entetes)
  if (existant) return { compte: null, entree: `visiteur:${existant}`, cookieAPoser: null }
  const id = randomUUID()
  return { compte: null, entree: `visiteur:${id}`, cookieAPoser: cookieVisiteur(id) }
}
