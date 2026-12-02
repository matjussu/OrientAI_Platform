/**
 * `GET /api/v1/moi` (docs/comptes/CONTRACT.md, section 6). Sans cache : la barre lit cette réponse, le serveur garde le dernier mot.
 * L2 : compte, profil, droit. L3 ajoute le compteur (`reste`, `retour_le`, `pause`) par `lireCompteur`.
 */
import { AGE_MAJORITE, anniversaire, aujourdhuiParis } from "./age"
import { base } from "./base"
import { cleDuCompte, dechiffrer } from "./chiffre"
import { droitOuvert } from "./droits"
import { etapeDe, lireProfil, prenomDe } from "./profil"
import { etatRelecture } from "./relecture"
import { reglages } from "./reglages"
import { listeSurLeCompte } from "./routes-liste"
import { compteDepuisSession } from "./session"

export interface EtatCompteur {
  reste: number | null
  retour_le: string | null
  pause: null | { motif: "quarante" | "blocage" | "budget" | "indisponible"; leve_le: string | null }
}

export interface Moi extends EtatCompteur {
  connecte: boolean
  offre: "gratuit" | "mois" | "pack"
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
  /** La case « Aider à améliorer Claire » telle qu'elle vaut, et si elle est montrée à ce compte (`relecture.ts`). */
  relecture: boolean
  relecture_montree: boolean
  appareil_marque: string | null
  /** Ma liste vit sur le compte (lot 2 de la mémoire, `routes-liste.ts`) : le navigateur lit et écrit par `/v1/liste`. Faux : liste locale, comme avant. */
  liste_compte: boolean
  /**
   * Questions gratuites par semaine d'un compte, lues au réglage (CLAIRIERE_QUOTA_SEMAINE, reglages.ts) : la carte du mur et
   * l'écran des offres les disent sans figer le nombre (ordre 2026-12-02-0910, point 4).
   */
  quota_semaine: number
  /** L'interrupteur « Claire se souvient de vous » (lot 6 : la ligne « Claire a mis à jour… » ne paraît que mémoire allumée). `null` : mémoire fermée. */
  memoire_allumee: boolean | null
}

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null)

export const MOI_SANS_COMPTE: Omit<Moi, "quota_semaine"> = {
  connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null,
  onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, relecture: false, relecture_montree: false, appareil_marque: null,
  liste_compte: false,
  memoire_allumee: null,
}

export async function lireMoi(
  entetes: Headers,
  compteur: (c: { compteId: string | null; premium: boolean }) => Promise<EtatCompteur> = async ({ premium }) => ({ reste: premium ? null : 5, retour_le: null, pause: null }),
  marque: (compteId: string) => string | null = () => null,
): Promise<Moi> {
  const compte = await compteDepuisSession(entetes)
  if (!compte) return { ...MOI_SANS_COMPTE, quota_semaine: reglages().quotaSemaine, ...(await compteur({ compteId: null, premium: false })) }
  const [profil, droit, relecture] = await Promise.all([lireProfil(compte.id), droitOuvert(compte.id), etatRelecture(compte.id)])
  // Une seule écriture par jour de Paris au plus : sert à l'effacement après 12 mois sans connexion, et au nombre d'actifs du jour de la console
  // (`activite_jours`, migration 0007), compté dans la même requête : un compte compte une fois par jour, et aucune ligne par élève ne garde ses jours.
  await base().query(
    `WITH maj AS (
       UPDATE profils SET derniere_activite = now(), compte_le = (now() AT TIME ZONE 'Europe/Paris')::date
       WHERE compte_id = $1 AND compte_le IS DISTINCT FROM (now() AT TIME ZONE 'Europe/Paris')::date RETURNING 1)
     INSERT INTO activite_jours (jour, comptes) SELECT (now() AT TIME ZONE 'Europe/Paris')::date, count(*) FROM maj HAVING count(*) > 0
     ON CONFLICT (jour) DO UPDATE SET comptes = activite_jours.comptes + EXCLUDED.comptes`,
    [compte.id],
  )
  // La date chiffrée, pas `majeur_le`, arrondi au mois (`profil.ts`).
  const naissance = profil?.naissance_chiffree ? dechiffrer(profil.naissance_chiffree, await cleDuCompte(base(), compte.id), `naissance:${compte.id}`) : null
  return {
    connecte: true,
    offre: droit?.offre ?? "gratuit",
    ...(await compteur({ compteId: compte.id, premium: Boolean(droit) })),
    mineur: naissance ? anniversaire(naissance, AGE_MAJORITE) > aujourdhuiParis() : null,
    payeur: droit?.payeur ?? null,
    resiliation_le: iso(droit?.fin_prevue),
    fin_le: iso(droit?.fin_le),
    onboarding: etapeDe(profil),
    email: compte.email,
    prenom: await prenomDe(compte.id, profil?.prenom_chiffre ?? null),
    classe: profil?.classe ?? null,
    voie: profil?.voie ?? null,
    notifications: profil?.notifications ?? false,
    relecture: relecture.relecture,
    relecture_montree: relecture.montree,
    appareil_marque: marque(compte.id),
    quota_semaine: reglages().quotaSemaine,
    ...(await (async () => {
      const ouverte = await listeSurLeCompte()
      // `SELECT *` (lireProfil) : la colonne `memoire` n'existe qu'avec la 0014, que `listeSurLeCompte` vérifie.
      return { liste_compte: ouverte, memoire_allumee: ouverte ? ((profil as { memoire?: boolean } | null)?.memoire ?? true) : null }
    })()),
  }
}
