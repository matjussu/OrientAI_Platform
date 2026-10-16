/**
 * Suites générales d'un type de formation, rubrique « Et après » du panneau (OrientIA docs/panneau/CONTRAT-panneau.md,
 * section 6.2, table validée par Matteo, 11143). Repères éditoriaux, pas des données : le panneau les présente comme
 * tels (« Repères généraux, à vérifier sur la fiche officielle »), sans chiffre ni nom d'établissement.
 */

const PAR_TYPE: Record<string, readonly string[]> = {
  bts: ["BUT en 3e année, licence professionnelle ou prépa ATS"],
  but: ["Master", "École d'ingénieurs en admission parallèle"], // sans virgule : texte de l'atelier (5.1, 16/10)
  licence: ["Master"],
  las: ["Études de santé, après validation", "Master"],
  pass: ["2e année d'études de santé, ou L2 en LAS"],
  cpge: ["Écoles d'ingénieurs, sur concours"],
  cupge: ["Écoles d'ingénieurs, sur concours ou sur dossier"],
  ifsi: ["Exercice, puis spécialisations"],
  diplome_sante: ["Exercice, ou spécialisation"],
  master: ["Emploi, ou doctorat"],
}

/** Les écoles d'ingénieurs mêlent bachelors (bac+3) et cycles d'ingénieur (bac+5) : le libellé de la base tranche. */
export function suitesGenerales(type: string | null | undefined, typeLibelle?: string | null): readonly string[] {
  if (type === "ecole_ingenieur") {
    return /bac \+ 5/i.test(typeLibelle ?? "") ? ["Emploi, ou doctorat"] : ["Master ou cycle ingénieur"]
  }
  return (type && PAR_TYPE[type]) || []
}
