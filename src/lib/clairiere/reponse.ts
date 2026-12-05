/**
 * Modèle d'affichage d'une réponse de Claire (refonte Clairière, lot 1) : du texte du moteur (`token`) et de la trame
 * `done` à ce que montre l'atelier. Contrats C1 à C4 (docs/refonte-clairiere/contrats/) ; le test rejoue la colonne
 * `affichage` de leurs vecteurs, le moteur rejoue `entree -> trame`.
 *
 * Fonctions pures, sans React : la conversation, l'historique enregistré et les tests les partagent.
 */
import { z } from "zod"

import { sansMemoire } from "./memoire-tour"

import { sansIdentifiants, type Ouverture } from "./corps"

const NumeroSchema = z.object({ libelle: z.string(), numero: z.string(), detail: z.string(), tel: z.string() })

export const CriseSchema = z.object({
  intro: z.string(),
  titre: z.string(),
  numeros: z.array(NumeroSchema).min(1),
  fin: z.string(),
  mention: z.string(),
})

export const AideSchema = z
  .object({
    niveau: z.enum(["leger", "fort"]),
    type: z.enum(["complet", "doux"]),
    position: z.enum(["tete", "fin"]),
    texte: z.string(),
    // C2 : présents pour un encart complet quand le moteur M1 est servi ; absents avec le moteur de prod (repli).
    titre: z.string().optional(),
    intro: z.string().optional(),
    numeros: z.array(NumeroSchema).optional(),
    autour: z.string().optional(),
  })
  .passthrough()

export const FicheLueSchema = z.object({
  id: z.string(),
  etablissement: z.string().nullable(),
  formation: z.string(),
  commune: z.string().nullable(),
  session: z.string(),
})
export const PageSchema = z.object({ provenance: z.string(), titre: z.string().nullable(), lien: z.string().nullable() })
export const RechercheVideSchema = z.object({
  outil: z.string(),
  filtres: z.record(z.string(), z.unknown()),
  libelle: z.string().nullable(),
  note: z.string(),
})

/** Ce que la réponse lit de `done` (les clés existantes et celles de M1, toutes facultatives). */
export const DoneClairiereSchema = z
  .object({
    court_circuit: z.boolean().optional(),
    secours: z.string().optional(),
    aide: AideSchema.nullable().optional(),
    crise: CriseSchema.optional(),
    tour_id: z.string().optional(),
    verification: z
      .object({
        etapes: z.array(z.object({ n: z.number(), texte: z.string() }).passthrough()).optional(),
        chiffres_verifies: z.number(),
        fiches: z.number(),
        pages_procedure: z.number(),
        ouvrir: z.boolean(),
        fiches_lues: z.array(FicheLueSchema).optional(),
        pages: z.array(PageSchema).optional(),
        recherches_vides: z.array(RechercheVideSchema).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()
  // `memoire` ne se range jamais (S1, M-PR15, memoire-tour.ts) : retiré ici, à l'écriture (use-tour.ts) comme à la relecture (StoredMessageSchema).
  .transform((d) => sansMemoire(d))
export type DoneClairiere = z.infer<typeof DoneClairiereSchema>
export type Numero = z.infer<typeof NumeroSchema>

// ───────────────────────────── corps, sources, aide ─────────────────────────────

const SOURCES = "\n\nSources :\n"

/** Texte de la réponse sans le bloc « Sources : » final, et les lignes de ce bloc. */
export function separerSources(texte: string): { corps: string; sources: string[] } {
  const i = texte.lastIndexOf(SOURCES)
  if (i < 0) return { corps: texte, sources: [] }
  const lignes = texte
    .slice(i + SOURCES.length)
    .split("\n")
    .map((l) => l.replace(/^- /, "").trim())
    .filter(Boolean)
  return { corps: texte.slice(0, i), sources: lignes }
}

export type PlacementAide = "avant" | "apres_sources" | null

export interface AideAffichee {
  placement: PlacementAide
  /** Encart complet structuré (C2) ; null avec le moteur de prod : le texte du moteur est rendu dans l'encart. */
  structure: { titre: string; intro: string; numeros: Numero[]; autour: string } | null
  texteMoteur: string
  /** Phrase douce (encart de type doux), placée à la fin du corps, avant les sources. */
  doux: string | null
}

/**
 * Retire l'aide du texte (le moteur l'y insère, routeur.placer_aide) pour la rendre à part. Si le texte n'est pas là
 * où `position` le dit, le texte est rendu tel quel, sans encart séparé : aucune perte de texte (contrat C2).
 */
export function retirerAide(texte: string, aide: z.infer<typeof AideSchema> | null | undefined): { texte: string; aide: AideAffichee | null } {
  if (!aide) return { texte, aide: null }
  const t = aide.texte
  let reste: string | null = null
  if (aide.position === "tete" && texte.startsWith(`${t}\n\n`)) reste = texte.slice(t.length + 2)
  if (aide.position === "fin") {
    const { corps, sources } = separerSources(texte)
    if (corps.endsWith(`\n\n${t}`)) {
      const avant = corps.slice(0, -(t.length + 2))
      reste = sources.length ? `${avant}${texte.slice(corps.length)}` : avant
    }
  }
  if (reste === null) return { texte, aide: null }
  if (aide.type === "doux") return { texte: reste, aide: { placement: null, structure: null, texteMoteur: t, doux: t } }
  const structure =
    aide.titre && aide.intro && aide.numeros && aide.autour ? { titre: aide.titre, intro: aide.intro, numeros: aide.numeros, autour: aide.autour } : null
  return { texte: reste, aide: { placement: aide.position === "tete" ? "avant" : "apres_sources", structure, texteMoteur: t, doux: null } }
}

// ───────────────────────────── Vérifié ─────────────────────────────

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`

/**
 * Nos propres pages (provenance « Clairière », page « Repères et renvois ») ne sont pas des sources officielles
 * (Matteo 12886, 16/10, défaut 10 des planches réelles) : elles restent citées sous leur nom, hors du compte. Le compte
 * se fait sur la liste `pages` du moteur (C4) ; 10 réponses live sur 10 la portent, sans écart avec `pages_procedure`
 * (16/10). Sans liste (moteur d'avant C4), le nombre du moteur sert tel quel.
 * `provenance` est le champ `organisme` de la page (OrientIA src/api/clairiere.py:192, origin/main fb5bf25d) ; dans
 * data/procedures/sources.json (93 pages), nos pages sont exactement deux, clairiere-fonctionnement (l.1245-1246) et
 * clairiere-reperes (l.1258-1259), toutes deux « Clairière », lu le 16/10. Une page ajoutée sous un autre organisme ne
 * serait pas reconnue ici.
 */
export const PROVENANCE_CLAIRIERE = "Clairière"
const pagesOfficielles = (v: NonNullable<DoneClairiere["verification"]>) =>
  v.pages ? v.pages.filter((p) => p.provenance !== PROVENANCE_CLAIRIERE).length : v.pages_procedure
const pagesClairiere = (v: NonNullable<DoneClairiere["verification"]>) => (v.pages ?? []).filter((p) => p.provenance === PROVENANCE_CLAIRIERE)

/**
 * Libellé du badge (« D'après les données officielles des 4 formations citées », « D'après 3 sources officielles »), ou null.
 * « fiches » est devenu « les données officielles de N formation(s) » (le mot « fiche » ne dit rien à un élève ; mots
 * validés par Matteo, 16308). Les sources et les informations de Clairière ne changent pas. Décision de Matteo 14059
 * (02/11) : « Vérifié » promettait une garantie que le moteur ne donne plus quand le vérificateur est en observation
 * (OrientIA docs/verificateur/CONCEPTION-observation.md, section 5 bis) ; même libellé dans les deux modes. Le panneau
 * (« N chiffres retrouvés ») ne change pas. Seules nos
 * pages citées : « D'après les informations de Clairière » (état sans maquette, décision Jarvis du 16/10 ; « informations »
 * plutôt que « repères » : Matteo 12897).
 */
/**
 * M1, C6 (ordre 2026-12-05-1405) : le badge dit ce qu'il compte, les formations dont un chiffre est adossé ou qui sont
 * désignées dans la réponse (OrientIA `src/api/forme.py`, `verification.fiches`) : « des 16 formations citées » (Matteo
 * 16456, choix 8). Au singulier, « des 1 formations citées » ne se dit pas : forme soumise à Jarvis le 05/12 (proposition A).
 */
export const BADGE_UNE_FORMATION = "D'après les données officielles de la formation citée"

export function badgeVerifie(v: DoneClairiere["verification"]): string | null {
  if (!v) return null
  if (v.fiches === 1) return BADGE_UNE_FORMATION
  if (v.fiches > 1) return `D'après les données officielles des ${v.fiches}\u00a0formations citées`
  const n = pagesOfficielles(v)
  if (n >= 1) return `D'après ${pluriel(n, "source")} officielle${n > 1 ? "s" : ""}`
  if (pagesClairiere(v).length) return "D'après les informations de Clairière"
  return null
}

export interface LigneVerifie {
  titre: string
  sous: string
  lien: boolean
  href?: string
}
export interface PanneauVerifie {
  /**
   * « N chiffres de cette réponse retrouvés… », coché ; null sans chiffre vérifié : « 0 chiffre… retrouvé », coché,
   * s'affichait sur 8 réponses réelles sur les 67 qui ont un panneau (72 tours v2f et 10 réponses live, 16/10), et
   * n'annonce rien (décision Jarvis du 16/10, vue sur la planche du badge « D'après les informations de Clairière »).
   */
  resume: string | null
  sections: { titre: string; lignes: LigneVerifie[] }[]
}

export function panneauVerifie(v: NonNullable<DoneClairiere["verification"]>): PanneauVerifie {
  const n = v.chiffres_verifies
  const resume = n > 0 ? `${n} chiffre${n > 1 ? "s" : ""} de cette réponse retrouvé${n > 1 ? "s" : ""} dans les données officielles.` : null
  const etape = (i: number) => v.etapes?.[i]?.texte ?? ""
  const sections: PanneauVerifie["sections"] = []
  const vides = v.recherches_vides ?? []
  if (vides.length)
    sections.push({ titre: "CHERCHÉ SANS RÉSULTAT", lignes: vides.map((r, i) => ({ titre: r.libelle ?? majuscule(etape(i)), sous: r.note, lien: false })) })
  const fiches = v.fiches_lues ?? []
  if (fiches.length)
    sections.push({
      // « FICHE(S) LUE(S) » de l'atelier, renommée (Matteo 16308) ; « PAGES OFFICIELLES » reste celle des pages web.
      titre: fiches.length > 1 ? "FORMATIONS CONSULTÉES" : "FORMATION CONSULTÉE",
      lignes: fiches.map((f) => ({
        titre: f.etablissement ?? f.formation,
        sous: [f.formation, f.commune, f.session].filter(Boolean).join(" · "),
        lien: true,
        href: `?fiche=${encodeURIComponent(f.id)}`,
      })),
    })
  const ligne = (p: { provenance: string; titre: string | null; lien: string | null }): LigneVerifie => ({ titre: p.provenance, sous: p.titre ?? "", lien: p.lien !== null, ...(p.lien ? { href: p.lien } : {}) })
  const pages = (v.pages ?? []).filter((p) => p.provenance !== PROVENANCE_CLAIRIERE)
  if (pages.length) sections.push({ titre: pages.length > 1 ? "PAGES OFFICIELLES" : "PAGE OFFICIELLE", lignes: pages.map(ligne) })
  const reperes = pagesClairiere(v)
  if (reperes.length) sections.push({ titre: "INFORMATIONS DE CLAIRIÈRE", lignes: reperes.map(ligne) })
  return { resume, sections }
}

export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// ───────────────────────────── secours (écran 4.1) ─────────────────────────────

/**
 * Réponse de secours du moteur à l'échéance (OrientIA src/v2/pipeline.py `_secours`, 094f628), sans appel au modèle :
 * - `fiches` : SECOURS_TETE, la liste des fiches lues (« - **Nom** » puis « - chiffre »), SECOURS_FIN ;
 * - `vide` : « SECOURS_RIEN SECOURS_FIN » en un paragraphe ;
 * - `brouillon` : un brouillon nettoyé, affiché comme une réponse normale (README de l'atelier, Pannes).
 *
 * L'atelier (4.1) met la première phrase en gras, la suite en texte, remplace la liste par les cartes de la trame
 * `formations` (le moteur désigne les fiches lues, `_designer`) et ajoute « Reprendre la question ». La liste n'est pas
 * affichée : ses chiffres sont ceux des cartes, plus l'insertion nationale de la mention, que l'atelier exclut.
 * Forme inattendue : null, la réponse est rendue telle quelle (aucune perte de texte).
 */
export interface Secours {
  /** Première phrase, en gras (« Je n'ai pas pu terminer ma réponse à temps. »). */
  tete: string
  /** Suite de la première phrase (« Voici ce que j'ai déjà vérifié… ») ; null pour un secours vide. */
  suite: string | null
  /** Invitation du moteur (« Repose-moi la question… »). */
  fin: string
}

const PHRASE = /^(.+?[.!?])\s+(\S[\s\S]*)$/

export function lireSecours(texte: string, genre: string | undefined): Secours | null {
  if (genre !== "fiches" && genre !== "vide") return null
  const paragraphes = texte.trim().split(/\n{2,}/)
  if (genre === "vide") {
    const m = paragraphes.length === 1 ? paragraphes[0].match(PHRASE) : null
    return m ? { tete: m[1], suite: null, fin: m[2].trim() } : null
  }
  if (paragraphes.length < 3) return null
  const liste = paragraphes.slice(1, -1).join("\n").split("\n")
  if (!liste.every((l) => /^\s*- /.test(l))) return null
  const m = paragraphes[0].match(PHRASE)
  return m ? { tete: m[1], suite: m[2].trim(), fin: paragraphes.at(-1)!.trim() } : null
}

// ───────────────────────────── réponse entière ─────────────────────────────

export interface ModeleReponse {
  /** Titre neutre « Conversation » (crise, ou tout court-circuit tant que C1 n'est pas servi : repli C1-R1). */
  titreNeutre: boolean
  badge: string | null
  crise: z.infer<typeof CriseSchema> | null
  aide: AideAffichee | null
  /** Texte à rendre (sans aide, sans « Sources : ») ; vide pour une crise structurée (le token n'est pas affiché). */
  corps: string
  sources: string[]
  /** Drapeau « Signaler une erreur » : seulement si le tour a un identifiant (C3). */
  drapeau: boolean
  verifie: PanneauVerifie | null
  /** Réponse de secours (4.1) lue dans le corps ; null pour une réponse normale. */
  secours: Secours | null
  /** Ouverture du corps (corps.ts) : phrase d'accueil (encart d'aide complet), aucun essentiel (court-circuit), ou commune. */
  ouverture: Ouverture
}

export function modeleReponse(token: string, done: DoneClairiere): ModeleReponse {
  const v = done.verification
  if (done.crise) {
    return { titreNeutre: true, badge: null, crise: done.crise, aide: null, corps: "", sources: [], drapeau: Boolean(done.tour_id), verifie: null, secours: null, ouverture: "texte" }
  }
  // Identifiants internes de la base retirés avant tout découpage (défaut 3 des planches réelles, corps.ts).
  const sansAide = retirerAide(sansIdentifiants(token), done.aide)
  const { corps, sources } = separerSources(sansAide.texte)
  const court = Boolean(done.court_circuit)
  return {
    // Un `done` du moteur M1 porte toujours `tour_id`, et `crise` quand il y a crise : sans `crise`, c'est un hors
    // sujet, titre habituel. Sans `tour_id` (moteur de prod, repli C1-R1), une crise et un hors sujet ne se
    // distinguent pas : tout court-circuit reçoit le titre neutre (Q13, repli transitoire, M1 en prod avant la bascule).
    titreNeutre: court && done.tour_id === undefined,
    badge: court ? null : badgeVerifie(v),
    crise: null,
    aide: sansAide.aide,
    corps,
    sources,
    drapeau: Boolean(done.tour_id),
    verifie: !court && v ? panneauVerifie(v) : null,
    secours: court ? null : lireSecours(corps, done.secours),
    ouverture: court ? "texte" : done.aide?.type === "complet" ? "accueil" : "essentiel",
  }
}
