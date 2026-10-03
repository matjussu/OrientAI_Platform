/**
 * Domaines affichés (OrientIA, marche M2 des domaines : docs/domaines/m2/PLAN-M2.md ; contrat du panneau, section 17).
 *
 * Douze libellés d'élève relus par Matteo (11302), copiés de OrientIA `data/reference/domaines/affichage.csv` (copie
 * gardée par sha dans `domaines.test.ts`). Une formation porte un bloc `domaines` (principaux, secondaires, double
 * diplôme) quand ses rangements sont relus ; sinon, elle garde l'affichage d'avant, tiré du champ `domaine` de la base
 * (5 valeurs, trois couloirs K2 de Matteo 11143, dont « Maths et sciences » qui n'existe plus que pour ces anciennes).
 */
export type Domaine =
  | "info" | "maths" | "physique_chimie" | "ingenieur" | "vie" | "sante" | "sport" | "eco_gestion" | "droit"
  | "lettres_com" | "sciences_humaines" | "arts"
  // Affichage d'avant (K2), pour une formation sans bloc : favori enregistré avant M2 et pas encore rafraîchi.
  | "sci"

export const LIBELLE_DOMAINE: Record<Domaine, string> = {
  info: "Informatique",
  maths: "Maths",
  physique_chimie: "Physique-chimie",
  ingenieur: "Sciences de l'ingénieur",
  vie: "Sciences de la vie",
  sante: "Santé",
  sport: "Sport",
  eco_gestion: "Économie et gestion",
  droit: "Droit",
  lettres_com: "Lettres, langues et communication",
  sciences_humaines: "Sciences humaines",
  arts: "Arts, design et image",
  sci: "Maths et sciences",
}

/** Ordre de `affichage.csv` ; l'ancien couloir « Maths et sciences » se range après Maths. */
export const ORDRE_DOMAINES: readonly Domaine[] = [
  "info", "maths", "sci", "physique_chimie", "ingenieur", "vie", "sante", "sport", "eco_gestion", "droit",
  "lettres_com", "sciences_humaines", "arts",
]

const CONNUS = new Set<string>(ORDRE_DOMAINES.filter((d) => d !== "sci"))

export const estDomaine = (cle: string): cle is Domaine => CONNUS.has(cle)

/** Affichage d'avant, depuis le champ `domaine` de la base. `null` quand la base ne dit rien (message stocké avant la
 * v1.2) : l'appelant le dit, il ne devine pas. */
export function domaineAffiche(domaineBase: string | null | undefined): Domaine | null {
  if (!domaineBase) return null
  if (domaineBase === "sante") return "sante"
  if (domaineBase === "sciences_fondamentales") return "sci"
  if (["informatique", "cyber", "data_ia"].includes(domaineBase)) return "info"
  return null
}

interface Libelle {
  cle: string
  libelle?: string
}

export interface DomainesBloc {
  principaux: Libelle[]
  secondaires: Libelle[]
  double_diplome: boolean
}

export interface Rangement {
  principaux: Domaine[]
  secondaires: Domaine[]
  double: boolean
}

/**
 * Rangement à afficher : le bloc `domaines` s'il a au moins un principal connu, sinon l'affichage d'avant. Une clé
 * inconnue du front (libellé ajouté au back sans mise à jour du front) est ignorée ; si elle laisse le bloc sans
 * principal, c'est l'affichage d'avant, jamais un couloir inventé.
 */
export function rangement(f: { domaine?: string | null; domaines?: DomainesBloc | null }): Rangement {
  const cles = (ls: readonly Libelle[] | undefined) => [...new Set((ls ?? []).map((l) => l.cle).filter(estDomaine))]
  const principaux = cles(f.domaines?.principaux)
  if (principaux.length) {
    return {
      principaux,
      secondaires: cles(f.domaines?.secondaires).filter((d) => !principaux.includes(d)),
      double: Boolean(f.domaines?.double_diplome) && principaux.length === 2,
    }
  }
  const d = domaineAffiche(f.domaine)
  return { principaux: d ? [d] : [], secondaires: [], double: false }
}
