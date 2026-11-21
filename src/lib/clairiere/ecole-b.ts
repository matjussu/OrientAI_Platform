/**
 * Fiche d'école, variante B « chiffres d'abord » (ordre 2026-11-21-1625, choix de Matteo 15887). Fonctions pures : le bloc
 * `ecole` de la route (contrat OrientIA docs/catalogue/v3b/fiche_ecole_b/CONTRACT.md) devient le titre, le bandeau de quatre
 * chiffres et les sections. Les règles du bandeau sont celles de l'oracle du contrat (`extraire_vecteurs.affichage`) ;
 * les vecteurs partagés les vérifient (ecole-b.test.ts).
 */
import type { Ecole, Fiche } from "@/lib/api/fiches-schemas"
import { nombre } from "@/lib/clairiere/fiche"

/** Au-delà de cette part d'« autre situation », le devenir n'est pas mis en avant (B578, B632) : 50 %, décision de
 * Matteo 15892 du 21/11 (option A, 20 fiches sur 379 ; 40 % en aurait touché 32). */
export const SEUIL_AUTRE_PCT = 50
/** Sous ce nombre de diplômés suivis, l'effectif s'écrit dans la tuile (B577, validé par Jarvis le 21/11). */
export const SEUIL_PETIT_EFFECTIF = 50
export const REPLI_TITRE = "Diplôme visé par l'État"
export const SANS_DEVENIR = "L'école ne publie pas encore le devenir de ses diplômés."
export const PORTEE_PLACES = "Chiffres du ministère pour tout le programme, tous campus confondus."
/** Seulement quand la fiche a des places Parcoursup : une fiche d'école hors Parcoursup n'a pas de bloc Admission
 * (oracle vision du 21/11, univ:ed51e2fcf34). */
export const RENVOI_ADMISSION = "Les places de cette formation sur Parcoursup sont dans le bloc Admission."
export const PEU_SUIVI = "Plus de la moitié des diplômés ne sont pas suivis par la source : ces chiffres disent peu de leur emploi réel."

const pct = (v: number) => `${v} %`
const euros = (v: number) => `${nombre(v)} €`

export const ecoleDe = (f: Fiche | null): Ecole | null => (f?.ecole ? f.ecole : null)

export interface Tuile {
  valeur: string
  libelle: string
  vide?: boolean
}

export function titreEcole(e: Ecole): { titre: string; sous: string | null } {
  return { titre: e.titre.libelle, sous: e.titre.intitule ?? null }
}

/** Quatre chiffres : niveau, prix, places, devenir ; une tuile sans donnée utile est absente ou dite « Non publié ». */
export function bandeau(e: Ecole, f: Fiche): Tuile[] {
  const out: Tuile[] = []
  const r = e.reconnaissance
  if (e.niveau)
    out.push({ valeur: `Bac+${e.niveau.sortie_bac_plus}`, libelle: r.grade ? `visé, grade de ${r.grade}` : r.vise ? "visé, sans grade" : "non visé" })
  const p = e.prix
  out.push(
    p?.par_an_eur ? { valeur: euros(p.par_an_eur), libelle: "par an environ" } : p?.texte ? { valeur: "Selon le parcours", libelle: "prix, voir le coût" } : { valeur: "Non publié", libelle: "prix", vide: true },
  )
  const ps = f.rubriques.places
  const voies = (e.places?.voies ?? []).filter((x) => (x.colonne === "principale" || x.colonne === "prepa") && x.nombre)
  const principal = voies.reduce((s, x) => s + (x.nombre ?? 0), 0)
  const campus = new Set(voies.map((x) => x.campus ?? null))
  const portee = campus.size === 1 && !campus.has(null) ? `campus de ${[...campus][0]}` : "tout le programme"
  if (ps && typeof ps.valeur === "number") out.push({ valeur: String(nombre(ps.valeur)), libelle: `places sur Parcoursup en ${ps.session ?? ""}`.trim() })
  else if (principal) out.push({ valeur: String(nombre(principal)), libelle: `places au concours, ${portee}` })
  const d = e.devenir
  if (!d) out.push({ valeur: "Non publié", libelle: "devenir des diplômés", vide: true })
  else if (d.parts_pct.autre > SEUIL_AUTRE_PCT) out.push({ valeur: "Peu suivi", libelle: `${pct(d.parts_pct.autre)} en situation non détaillée`, vide: true })
  else {
    const { emploi_salarie_fr: em, poursuite_etudes: et } = d.parts_pct
    out.push({
      valeur: pct(Math.max(em, et)),
      libelle: (et > em ? "poursuivent leurs études" : "en emploi 12 mois après") + (d.suivis < SEUIL_PETIT_EFFECTIF ? `, sur ${nombre(d.suivis)} diplômés` : ""),
    })
  }
  return out
}

/** Titre de la section du devenir : « APRÈS LE BACHELOR », « APRÈS LE DIPLÔME » au repli. */
export const titreApres = (e: Ecole) =>
  !e.titre.type ? "APRÈS LE DIPLÔME" : e.titre.type === "Programme grande école" ? "APRÈS LE PROGRAMME GRANDE ÉCOLE" : `APRÈS LE ${e.titre.type.toUpperCase()}`

export function coutEcole(e: Ecole): { fort: string | null; texte: string } | null {
  const p = e.prix
  if (!p) return null
  if (p.total_eur) {
    const duree = e.niveau ? ` pour les ${e.niveau.duree_ans} ans` : " pour le cursus"
    return { fort: euros(p.total_eur), texte: `${duree}${p.par_an_eur ? `, environ ${euros(p.par_an_eur)} par an` : ""}` }
  }
  return p.texte ? { fort: null, texte: p.texte.replace(/\s*\(selon l'Onisep, tarif \d{4}\)/, "") + " (selon l'Onisep)." } : null
}

export interface GroupePlaces {
  quand: string
  voies: string[]
}

/** Portes rangées par moment d'entrée ; une porte sans nombre est dite « non communiqué », jamais 0. */
export function placesEcole(e: Ecole, f: Fiche): { groupes: GroupePlaces[]; notes: string[] } | null {
  const p = e.places
  if (!p || !p.voies.length) return null
  const groupes = new Map<string, string[]>()
  for (const x of p.voies) {
    const debut = x.debut_programme ?? 0
    let quand: string
    let voie: string
    if (x.colonne === "principale" || x.colonne === "prepa") {
      quand = x.colonne === "prepa" ? "Après une prépa" : debut === 0 ? "Après le bac" : `Après un bac+${debut}`
      // « Admission sur dossier » n'est pas un concours (oracle vision du 21/11, univ:ed51e2fcf34).
      voie = !x.voie ? "au concours" : /admission/i.test(x.voie) ? `en ${x.voie.toLowerCase()}` : /^concours/i.test(x.voie) ? `au ${x.voie[0].toLowerCase()}${x.voie.slice(1)}` : `au concours ${x.voie}`
    } else {
      const an = Number(/ast_(\d)/.exec(x.colonne)?.[1] ?? 1)
      const niveau = debut + an - 1
      quand = niveau === 0 ? "Après le bac" : `Après un bac+${niveau}`
      voie = !x.voie ? "sur titres" : x.voie === "AST" ? "sur titres (AST)" : /admission/i.test(x.voie) ? `en ${x.voie.toLowerCase().replace(/^admissions internationales$/, "admission internationale")}` : `par ${x.voie}`
    }
    const nb = x.nombre === null || x.nombre === undefined ? "non communiqué" : String(nombre(x.nombre))
    groupes.set(quand, [...(groupes.get(quand) ?? []), `${nb} ${voie}`.replace(/^non communiqué par .*$/i, "non communiqué")])
  }
  const notes = f.rubriques.places ? `${PORTEE_PLACES} ${RENVOI_ADMISSION}` : PORTEE_PLACES
  return { groupes: [...groupes].map(([quand, voies]) => ({ quand, voies })), notes: [notes] }
}

export function devenirEcole(e: Ecole) {
  const d = e.devenir
  if (!d) return null
  const { emploi_salarie_fr: em, poursuite_etudes: et, autre } = d.parts_pct
  return {
    faits: [
      { valeur: pct(em), libelle: "en emploi salarié en France" },
      { valeur: pct(et), libelle: "poursuivent leurs études" },
      { valeur: pct(autre), libelle: "autre situation, non détaillée" },
    ],
    note:
      `${nombre(d.suivis)} diplômés suivis 12 mois après${d.promotion ? `, promotion ${d.promotion}` : ""}${d.portee === "ecole_tous_campus" ? ", chiffres de l'école, tous campus confondus" : ""}.` +
      (d.salaire_median_net_eur ? ` Salaire net médian : ${euros(d.salaire_median_net_eur)} par mois (promotion ${d.salaire_promotion}).` : ""),
    avertissement: autre > SEUIL_AUTRE_PCT ? PEU_SUIVI : null,
  }
}
