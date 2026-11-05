import { lireProfil, prenomDe } from "./profil"

/** Ce que le paiement relit au serveur : jamais l'âge dit par le navigateur. `mineur` null : date inconnue, onboarding pas fini. */
export async function lireProfilPourPaiement(compteId: string) {
  const profil = await lireProfil(compteId)
  const majeurLe = profil?.majeur_le ? new Date(`${profil.majeur_le}T00:00:00+01:00`) : null
  return {
    mineur: majeurLe ? majeurLe.getTime() > Date.now() : null,
    classe: profil?.classe ?? null,
    prenom: await prenomDe(compteId, profil?.prenom_chiffre ?? null),
  }
}
