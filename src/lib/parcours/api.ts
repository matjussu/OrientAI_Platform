/**
 * Les appels du parcours au serveur, contrat commun des deux Claudette (CONTRACT.md, sections 6, 7 et 8). Le navigateur ne
 * décide de rien : chaque réponse vient du serveur. Une panne réseau rend `RESEAU`, jamais une erreur levée dans un écran.
 */
export type Moi = {
  connecte: boolean
  offre: "gratuit" | "mois" | "pack"
  reste: number | null
  retour_le: string | null
  pause: null | { motif: string; leve_le: string | null }
  mineur: boolean | null
  payeur: "eleve" | "parent" | null
  resiliation_le: string | null
  fin_le: string | null
  onboarding: "naissance" | "classe" | "filiere" | "prenom" | null
  email: string | null
  prenom: string | null
  classe: string | null
  voie: string | null
  notifications: boolean
  appareil_marque: string | null
}

export type Issue = { ok: true } | { ok: false; code: string }

async function appel(chemin: string, init?: RequestInit): Promise<Issue> {
  try {
    const r = await fetch(chemin, { ...init, headers: { "content-type": "application/json", ...init?.headers } })
    if (r.ok) return { ok: true }
    const corps = await r.json().catch(() => null)
    // Better Auth rend `code`, le relais rend `error.code` (contrat, section 8). À recouper à la première mesure de L2.
    return { ok: false, code: corps?.code ?? corps?.error?.code ?? `HTTP_${r.status}` }
  } catch {
    return { ok: false, code: "RESEAU" }
  }
}

export const envoyerCode = (email: string) => appel("/api/auth/email-otp/send-verification-otp", { method: "POST", body: JSON.stringify({ email, type: "sign-in" }) })

export const verifierCode = (email: string, otp: string) => appel("/api/auth/sign-in/email-otp", { method: "POST", body: JSON.stringify({ email, otp }) })

export const modifierProfil = (champs: Partial<{ naissance: string; classe: string; voie: string; prenom: string; notifications: boolean; fini: boolean }>) =>
  appel("/api/v1/profil", { method: "PATCH", body: JSON.stringify(champs) })

export async function lireMoi(): Promise<Moi | null> {
  try {
    const r = await fetch("/api/v1/moi", { cache: "no-store" })
    return r.ok ? ((await r.json()) as Moi) : null
  } catch {
    return null
  }
}

export const demanderChangementEmail = (email: string) => appel("/api/v1/compte/email", { method: "POST", body: JSON.stringify({ email }) })
export const confirmerEmail = (email: string, code: string) => appel("/api/v1/compte/email/confirmer", { method: "POST", body: JSON.stringify({ email, code }) })
export const supprimerCompte = () => appel("/api/v1/compte", { method: "DELETE" })
export const seDeconnecter = () => appel("/api/auth/sign-out", { method: "POST", body: "{}" })
export const utiliserCode = (code: string) => appel("/api/v1/codes/utiliser", { method: "POST", body: JSON.stringify({ code }) })
export const resilier = () => appel("/api/v1/abonnement/resilier", { method: "POST", body: "{}" })
export const reprendre = () => appel("/api/v1/abonnement/reprendre", { method: "POST", body: "{}" })
