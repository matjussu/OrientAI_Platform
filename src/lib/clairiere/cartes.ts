/**
 * Ce que montrent les cartes de formation d'une réponse (atelier : 2.3 Conv-3-formations, 3.4 Cas-4-phrase-douce, 4.1
 * Pan-1-reponse-incomplete), tiré de la trame `formations` du moteur. Fonctions pures, partagées par Cartes.tsx,
 * Reponse.tsx et leurs tests.
 */
import type { FormationBloc, Formations } from "@/lib/api/forme-schemas"

import { typographie } from "./corps"

/**
 * Chiffres d'une carte, dans cet ordre, chacun s'il est dans la trame : places, candidats, taux d'accès (accord Jarvis
 * 15/10 23h30, point 4 : 2.3 et 4.1 montrent places et proposition, 3.4 les trois). `candidats_ont_postule` est porté
 * par 128 cartes sur 411 des trames réelles (trames_v2f_72.jsonl, relevé du 15/10). La règle du README de l'atelier
 * (« les 3 chiffres choisis par le code selon la question ») arrive au lot 2 avec C5. Le taux est dit « taux d'accès »,
 * sans explication (option A de Matteo, 16191, ordre 2026-12-01-0951) : « ont reçu une proposition » était un raccourci
 * faux ; l'explication est sur la fiche.
 */
const FAITS = [
  { champ: "places", legende: "places", note: "places" },
  { champ: "candidats_ont_postule", legende: "candidats", note: "candidats" },
  { champ: "taux_acces", legende: "taux d'accès", note: "taux d'accès" },
] as const

const NBSP = " "
/** Nombre entier en groupes de trois (« 9 891 » de l'atelier, espace insécable). */
const entier = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)

export interface Fait {
  champ: string
  valeur: string
  legende: string
}

export function faits(f: FormationBloc): Fait[] {
  const out: Fait[] = []
  for (const x of FAITS) {
    const c = f.chiffres.find((c) => c.champ === x.champ)
    if (!c) continue
    const valeur = x.champ === "taux_acces" ? typographie(`${c.valeur} %`) : typeof c.valeur === "number" ? entier(c.valeur) : c.valeur
    out.push({ champ: x.champ, valeur, legende: x.legende })
  }
  return out
}

/**
 * Carte compacte (nom et lieu, signet à droite, chiffres en rangée dessous, sans étiquette) et pas d'en-tête « N
 * formations » pour 2 cartes ou moins ; carte large et en-tête pour 3 ou plus. Seule règle qui reproduit les trois
 * écrans validés : 2.3 (4 cartes, Conv-3-formations-ordi), 3.4 (2, Cas-4-phrase-douce-ordi), 4.1 (1,
 * Pan-1-reponse-incomplete-ordi) ; le moteur ne les distingue pas autrement (forme « liste » pour 2.3 et 3.4, OrientIA
 * src/api/forme.py:117). Accord Jarvis 15/10 23h33. Le téléphone a toujours la carte compacte.
 */
export const compacte = (nombreDeCartes: number) => nombreDeCartes <= 2

/** « Places, candidats et taux d'accès : Parcoursup 2025. » : les chiffres affichés et leur session, ou null. */
export function noteChiffres(formations: Formations): string | null {
  const sessions = new Set<string>()
  const montres = new Set<string>()
  for (const b of formations.blocs)
    for (const f of b.formations)
      for (const fait of faits(f)) {
        montres.add(fait.champ)
        const c = f.chiffres.find((c) => c.champ === fait.champ)
        if (c?.session) sessions.add(`${{ monmaster: "MonMaster", universite: "Site de l'université", parcoursup: "Parcoursup", ecole: "Onisep" }[b.plateforme]} ${c.session}`)
      }
  if (!sessions.size) return null
  const mots = FAITS.filter((x) => montres.has(x.champ)).map((x) => x.note)
  const liste = mots.length > 1 ? `${mots.slice(0, -1).join(", ")} et ${mots.at(-1)}` : mots[0]
  return typographie(`${liste.charAt(0).toUpperCase()}${liste.slice(1)} : ${[...sessions].sort().join(", ")}.`)
}

/**
 * Sources des chiffres affichés sur les cartes, une par source distincte, dans l'ordre d'apparition : pastilles d'une
 * réponse de secours (4.1), dont le texte n'a pas de « Sources : » (OrientIA pipeline._secours ; 29 secours réels des
 * bancs sur 29). Libellé de la trame sans sa parenthèse finale (« Parcoursup 2025 (MESR) » -> « Parcoursup 2025 »).
 * Aucune source dans la trame : aucune pastille (accord Jarvis 15/10 23h30, point 3 : on n'invente rien).
 */
export function sourcesDesCartes(formations: Formations): { nom: string; lien: string | null }[] {
  const vues = new Map<string, { nom: string; lien: string | null }>()
  for (const b of formations.blocs)
    for (const f of b.formations)
      for (const fait of faits(f)) {
        const s = f.chiffres.find((c) => c.champ === fait.champ)?.source
        if (!s?.id || vues.has(s.id)) continue
        const nom = (s.libelle ?? "").replace(/\s*\([^)]*\)\s*$/, "").trim()
        if (nom) vues.set(s.id, { nom, lien: s.url ?? null })
      }
  return [...vues.values()]
}
