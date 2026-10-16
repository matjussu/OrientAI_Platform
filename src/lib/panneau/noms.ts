/**
 * Nom lisible d'une formation pour la frise de « Mes possibilités » (lot du panneau, palier 4, voie b de Matteo, 11169).
 * La fiche garde l'intitulé officiel tel que la base le donne.
 *
 * Une règle par type, appliquée à l'intitulé et à la spécialité de la base, sur le modèle de `nom()` de la maquette v1 :
 * jamais de nom tapé à la main, et aucun sigle qui ne soit pas déjà écrit dans la base (MIAGE, MIASHS dans la mention
 * MonMaster ; PASS, CUPGE, IFSI dans l'intitulé ou le libellé de type). Testée sur les 3 945 formations de la base
 * (`noms.test.ts`) : aucun nom vide, aucun qui perde sa spécialité.
 */

export interface SourceNom {
  nom: string
  specialite?: string | null
  type?: string | null
  type_libelle?: string | null
  espace?: string
  apprentissage?: boolean
}

const APPRENTISSAGE = /\s*-\s*en apprentissage(?=\s*(-|$))/gi
const PREFIXE_SPECIALITE = /^(option|majeure|spécialité|mention|voie)\s+/i

const espaces = (s: string) => s.replace(/\s+/g, " ").trim()
/** « A - B - C » devient « A, B, C » : le tiret de l'intitulé officiel sépare des précisions. */
const virgules = (s: string) => s.replace(/\s+-\s+/g, ", ")
const majuscule = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
/** « ELectronique » (coquille de la base) : deux capitales suivies de minuscules redeviennent un mot normal. */
const coquilles = (s: string) => s.replace(/\b([A-ZÉ])([A-ZÉ])([a-zé]{2,})/g, (_, a, b, c) => a + b.toLowerCase() + c)

/** Mots significatifs, sans accents ni casse : la mesure de « ce nom dit-il déjà cela ». */
export function mots(s: string): Set<string> {
  return new Set(s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 1))
}

function specialite(i: SourceNom): string {
  return espaces((i.specialite ?? "").replace(PREFIXE_SPECIALITE, "").replace(/^portail\s+/i, ""))
}

/** Après le premier « X - » de l'intitulé. */
function apres(nom: string, prefixe: RegExp): string {
  return espaces(nom.replace(prefixe, ""))
}

function master(nom: string): string {
  const [mention, ...reste] = nom.split(/\s+-\s+/)
  const parcours = reste.join(" - ")
  const sigle = /-\s*([A-Z]{3,})\s*$/.exec(mention)?.[1]
  const titre = sigle ?? (mention === mention.toUpperCase() ? majuscule(mention.toLowerCase()) : mention)
  const pareil = parcours.localeCompare(mention, "fr", { sensitivity: "base" }) === 0
  return `Master ${titre}${parcours && !pareil ? `, ${parcours}` : ""}`
}

/**
 * Intitulé brut de la base, par type : seul celui-là est réécrit. Un nom déjà lisible (« BUT Informatique » d'une carte
 * déjà passée par la règle, ou écrit dans l'atelier) passe inchangé : la règle est idempotente (Jarvis 16/10, une seule
 * règle pour tous les affichages).
 */
const BRUT: Readonly<Record<string, RegExp>> = {
  bts: /^BTS\s+-\s+/,
  but: /^BUT\s+-\s+/,
  las: /^Licence\s+-\s+/,
  cpge: /^CPGE\s+-\s+/,
  cupge: /^CUPGE\s+-\s+/,
  ecole_ingenieur: /^Formation\s+(d'ingénieur\s+)?Bac\s*\+/i,
}

function selonType(i: SourceNom, nom: string): string {
  const sp = specialite(i)
  if (i.type && BRUT[i.type] && !BRUT[i.type].test(nom)) return nom
  if (i.type === "master" && i.espace === "mm" && /^Master\b/i.test(nom)) return nom
  switch (i.type) {
    // BTS, BUT, LAS : depuis l'intitulé et non la spécialité, qui perdrait les précisions (« Entièrement en
    // distanciel », « Internat obligatoire »...), mesuré sur la base le 02/10.
    case "bts":
      return `BTS ${virgules(apres(nom, /^BTS\s+-\s+((Production|Services)\s+-\s+)?/))}`
    case "but":
      return `BUT ${virgules(apres(nom, /^BUT\s+-\s+/))}`
    case "las":
      return `LAS ${virgules(apres(nom, /^Licence\s+-\s+(Portail\s+)?/))}`
    case "pass":
      return sp ? `PASS, option ${sp}` : "PASS"
    case "licence": {
      const m = /^(Double licence|Licence)\s+-\s+(.*)$/.exec(nom)
      return m ? `${m[1]} ${virgules(m[2])}` : virgules(nom)
    }
    // CPGE : la voie et son développé, « Prépa MP2I (mathématiques, physique, ingénierie et informatique) ».
    case "cpge": {
      const reste = virgules(apres(nom, /^CPGE\s+-\s+/))
      if (!sp) return `Prépa ${reste}`
      const suite = apres(reste, new RegExp(`^${sp.split(/\s+\(/)[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[,\\s]*`))
      return `Prépa ${sp}${suite ? `, ${suite}` : ""}`
    }
    case "cupge": {
      const reste = virgules(
        apres(nom, /^CUPGE\s+-\s+/)
          .replace(/cycle universitaire préparatoire aux grandes [eé]coles( d'ingénieurs?)?/gi, "")
          .replace(/classe préparatoire universitaire/gi, "")
          .replace(/\bCUPGE\b/g, ""),
      )
      const net = espaces(reste.replace(/^[\s,-]+|[\s,-]+$/g, "").replace(/(,\s*)+/g, ", "))
      return `Prépa universitaire (CUPGE)${net ? `, ${net}` : ""}`
    }
    case "ifsi": {
      const m = /^D\.?E\.?\s+Infirmier\s*(?:-\s+(.*))?$/i.exec(nom)
      return m ? `Infirmier (IFSI)${m[1] ? `, ${virgules(m[1])}` : ""}` : nom
    }
    case "diplome_sante": {
      const de = /^D\.?E\.?\s+(.*)$/.exec(nom)
      if (de) return `${majuscule(de[1])} (diplôme d'État)`
      const cc = /^Certificat de capacité d['’](.*)$/i.exec(nom)
      if (cc) return `${majuscule(cc[1])} (certificat de capacité)`
      return nom
    }
    case "ecole_ingenieur": {
      const reste = virgules(apres(nom, /^Formation\s+(d'ingénieur\s+)?Bac\s*\+\s*\d\s*(-\s+)?/i))
      if (/^Bachelors?\b/i.test(reste)) return `${reste.replace(/^Bachelors\b/i, "Bachelor")} (école d'ingénieurs)`
      const base = /bac \+ 5/i.test(i.type_libelle ?? "") ? "Formation d'ingénieur" : "Bachelor d'école d'ingénieurs"
      return `${base}${reste ? `, ${reste}` : ""}`
    }
    case "master":
      return i.espace === "mm" ? master(nom) : nom
    case "titre_pro":
      return virgules(apres(nom, /^Formation professionnelle\s+-\s+/))
    default:
      return virgules(nom)
  }
}

/**
 * La spécialité de la base porte parfois ce que l'intitulé ne dit pas (mention d'une licence « Portail Sciences et
 * technologies », parcours d'une LAS, site) : sans elle, deux formations différentes auraient le même nom. Chaque
 * segment de la spécialité absent du nom y est ajouté, le premier avec son mot (« mention », « majeure »...).
 */
function completer(lisible: string, i: SourceNom): string {
  if (!i.specialite) return lisible
  const prefixe = PREFIXE_SPECIALITE.exec(espaces(i.specialite))?.[1]?.toLowerCase()
  const segments = specialite(i)
    .split(/\s+-\s+|\s*:\s+|\s*\/\s*/)
    .map((s) => s.replace(/^[\s:-]+|[\s:-]+$/g, "").trim())
    .filter(Boolean)
  let nom = lisible
  segments.forEach((seg, k) => {
    const dit = mots(nom)
    if ([...mots(seg)].some((m) => !dit.has(m))) nom += `, ${k === 0 && prefixe ? `${prefixe} ` : ""}${seg}`
  })
  return nom
}

export function nomLisible(i: SourceNom): string {
  const brut = espaces(i.nom ?? "")
  const nom = espaces(brut.replace(APPRENTISSAGE, ""))
  const enApprentissage = nom !== brut || !!i.apprentissage
  const lisible = completer(espaces(coquilles(selonType(i, nom))), i)
  const resultat = lisible || brut
  return enApprentissage && !/apprentissage/i.test(resultat) ? `${resultat}, en apprentissage` : resultat
}

/** « I.U.T » devient « IUT » : sigle à points de la base, normalisé (Jarvis 16/10). */
const SIGLE_A_POINTS = /\b((?:[A-Z]\.){2,}[A-Z]?)\.?(?=\s|$|,)/g

export function etablissementLisible(etablissement: string): string {
  return espaces(etablissement.replace(SIGLE_A_POINTS, (s) => s.replace(/\./g, "")))
}

/**
 * Établissement et commune pour l'affichage (cartes, fiche, frise) : la commune n'est pas répétée quand elle est déjà
 * dans le nom de l'établissement (« Université de Toulouse », pas « Université de Toulouse, Toulouse »). 111 cartes sur
 * 313 dans les trames réelles (mesure du 16/10).
 */
/** Ville répétée retirée, même là où l'atelier la répète (décision Jarvis 16/10 sur la règle 11169 : une seule règle pour tout ; écarts déclarés dans ecarts-acceptes-lot2.json). */
export const CHOIX_VILLE_REPETEE_RETIREE = true

export function lieuLisible(etablissement: string | null | undefined, commune: string | null | undefined, retirer = CHOIX_VILLE_REPETEE_RETIREE): string {
  const e = etablissement ? etablissementLisible(etablissement) : ""
  const c = commune ? espaces(commune) : ""
  if (!c) return e
  if (!retirer) return [e, c].filter(Boolean).join(", ")
  const dits = mots(e)
  const repetee = [...mots(c)].every((m) => dits.has(m))
  return e && repetee ? e : [e, c].filter(Boolean).join(", ")
}

