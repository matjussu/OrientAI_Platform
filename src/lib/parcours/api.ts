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
  relecture: boolean
  relecture_montree: boolean
  appareil_marque: string | null
  /** Questions gratuites par semaine (réglage du serveur) ; absent d'un `moi` gardé avant l'ordre 2026-12-02-0910. */
  quota_semaine?: number
  liste_compte?: boolean
  memoire_allumee?: boolean | null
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

export const modifierProfil = (champs: Partial<{ naissance: string; classe: string; voie: string; prenom: string; notifications: boolean; relecture: boolean; memoire: boolean; fini: boolean }>) =>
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

export const envoyerLienParent = (offre: "mois" | "pack", email: string) => appel("/api/v1/parent/lien", { method: "POST", body: JSON.stringify({ offre, email }) })
/** Casse 1 bis (ordre 2026-11-11-2130) : un nouveau lien à la même adresse ; rend l'adresse masquée et la fin du nouveau lien. */
export const renvoyerLienParent = () => lireJson<{ ok: true; parent: string; expire_le: string }>("/api/v1/parent/lien/renvoyer", { method: "POST", body: "{}" })
export const annulerLienParent = () => appel("/api/v1/parent/lien/annuler", { method: "POST", body: "{}" })

export type SessionPaiement = { clientSecret: string; clePublique: string; sessionId: string }

async function lireJson<T>(chemin: string, init?: RequestInit): Promise<{ ok: true; corps: T } | { ok: false; code: string }> {
  try {
    const r = await fetch(chemin, { ...init, headers: { "content-type": "application/json", ...init?.headers } })
    const corps = await r.json().catch(() => null)
    return r.ok ? { ok: true, corps: corps as T } : { ok: false, code: corps?.code ?? corps?.error?.code ?? `HTTP_${r.status}` }
  } catch {
    return { ok: false, code: "RESEAU" }
  }
}

export type Offres = { prix: { mois: string | null; pack_parcoursup: string | null; pack_monmaster: string | null } | null; fin: { pack_parcoursup: string | null; pack_monmaster: string | null } | null; rappels?: boolean }
export const lireOffres = () => lireJson<Offres>("/api/v1/offres", { cache: "no-store" })
export const creerSession = (offre: string, accord: boolean) => lireJson<SessionPaiement>("/api/v1/paiement/session", { method: "POST", body: JSON.stringify({ offre, accord }) })
export const confirmerPaiement = (session: string, jeton?: string) => lireJson<{ actif: boolean }>("/api/v1/paiement/confirmer", { method: "POST", body: JSON.stringify({ session, jeton }) })
export type LienParent = { etat: "ouvert" | "expire" | "utilise" | "refuse" | "annule"; prenom: string | null; offre: string; classe: string | null }
export const lireLienParent = (jeton: string) => lireJson<LienParent>(`/api/v1/parent/${encodeURIComponent(jeton)}`, { cache: "no-store" })
export const creerSessionParent = (jeton: string) => lireJson<SessionPaiement>(`/api/v1/parent/${encodeURIComponent(jeton)}/session`, { method: "POST", body: "{}" })
export const refuserLienParent = (jeton: string) => appel(`/api/v1/parent/${encodeURIComponent(jeton)}/refus`, { method: "POST", body: "{}" })
// Rétractation (ordre 2026-11-09-1455, pièce A ; serveur : src/lib/comptes/retractation.ts).
export type ContratRetractable = { reference: string; offre: "mois" | "pack"; libelle: string; achete_le: string; jusqu_au: string; demarrage_immediat: boolean; fin_mois_paye: string | null }
export type OffreRetractation = { possible: true; contrat: ContratRetractable; prenom: string; email: string } | { possible: false; faite?: { declaree_le: string } | null }
export type DeclarationRetractation = { prenom: string; nom: string; email: string }
export type ResultatRetractation = { ok: true; declaree_le: string; accuse: boolean; rembourse: boolean }
export const lireRetractation = () => lireJson<OffreRetractation>("/api/v1/retractation", { cache: "no-store" })
export const retracter = (d: DeclarationRetractation) => lireJson<ResultatRetractation>("/api/v1/retractation", { method: "POST", body: JSON.stringify(d) })
export const lireRetractationParent = (jeton: string) => lireJson<OffreRetractation>(`/api/v1/parent/${encodeURIComponent(jeton)}/retractation`, { cache: "no-store" })
export const retracterParent = (jeton: string, d: DeclarationRetractation) =>
  lireJson<ResultatRetractation>(`/api/v1/parent/${encodeURIComponent(jeton)}/retractation`, { method: "POST", body: JSON.stringify(d) })
// La case au paiement (pièce B) : chaque coche s'écrit au serveur, rattachée à la session, avant le paiement.
export const noterDemarrage = (session: string, valeur: boolean, jeton?: string) => appel("/api/v1/paiement/demarrage", { method: "POST", body: JSON.stringify({ session, valeur, jeton }) })
export const resilierParent = (jeton: string) => appel(`/api/v1/parent/${encodeURIComponent(jeton)}/resilier`, { method: "POST", body: "{}" })

export async function ouvrirPortail(): Promise<string | null> {
  const r = await lireJson<{ url: string }>("/api/v1/paiement/portail", { method: "POST", body: "{}" })
  return r.ok ? r.corps.url : null
}
/** `parent` (adresse masquée), `expire_le` et `offre` : seulement avec « attente ». */
export const lireEtatPaiement = () => lireJson<{ etat: "attente" | "parentok" | "refuse" | "fin" | ""; parent?: string; expire_le?: string; offre?: "mois" | "pack" }>("/api/v1/paiement/etat", { cache: "no-store" })
export const lireExport = () => lireJson<unknown>("/api/v1/donnees/export", { cache: "no-store" })
export const effacerConversationsServeur = () => appel("/api/v1/conversations", { method: "DELETE" })
export const prevenirRendezVous = () => appel("/api/v1/rendez-vous/prevenir", { method: "POST", body: "{}" })

/**
 * « Ce que Claire sait de vous » (ordre 2026-11-14-1855, lot 5 ; routes-memoire.ts). Fermée (variable absente ou 0014 manquante) : 404, et
 * `lireMemoire` rend `null` : le bloc de Mon compte ne s'affiche pas. La vue a la forme de `vueMemoire` (memoire.ts), plus `annee_differe`.
 */
export type ElementVu = { valeur: string | number | boolean | Record<string, string>; libelle: string; origine: "claire" | "eleve"; le: string }
export type RubriqueVue = { champ: string; rubrique: string; liste: boolean; elements: ElementVu[] }
export type ChangementVu = { id: string; le: string; champ: string; rubrique: string; type: "ajout" | "modif" | "retrait"; valeur: string | null; avant: string | null; par: "compte" | "bouton" | "ecrit" | "envoi"; annulable: boolean }
export type VueMemoire =
  | { allumee: false }
  | { allumee: true; rubriques: RubriqueVue[]; resumes: { id: string; texte: string; le: string }[]; changements: ChangementVu[]; retenus: number; recents: number; annee_differe: boolean }
export type GesteMemoire =
  | { geste: "modifier"; champ: string; valeur: unknown; ancienne?: unknown }
  | { geste: "ajouter"; champ: string; valeur: unknown }
  | { geste: "retirer"; champ: string; valeur?: unknown }
  | { geste: "annuler"; trace: string }
  | { geste: "retirer_resume"; resume: string }

/** Un corps sans `allumee` booléen n'est pas une vue (doublure, page d'erreur d'un intermédiaire) : `null`, pas de bloc plutôt qu'un bloc faux. */
export async function lireMemoire(): Promise<VueMemoire | null> {
  const r = await lireJson<VueMemoire>("/api/v1/memoire", { cache: "no-store" })
  return r.ok && typeof (r.corps as { allumee?: unknown } | null)?.allumee === "boolean" ? r.corps : null
}
export const gesteMemoire = (g: GesteMemoire) => lireJson<VueMemoire>("/api/v1/memoire/gestes", { method: "POST", body: JSON.stringify(g) })
export const oublierMemoire = () => lireJson<VueMemoire>("/api/v1/memoire/oublier", { method: "POST", body: "{}" })
