/**
 * Timeline calendrier administratif étudiant — année académique 2025-2026 (rentrée septembre 2026).
 *
 * Source unique des dates : `docs/calendar-data-2026-05-01.md` (vérification croisée
 * sur sites .gouv.fr le 1er mai 2026 par Jarvis pour le dossier INRIA Module 3).
 *
 * Les dates ISO sont volontairement explicites (`YYYY-MM-DD`) — pas de calcul dérivé,
 * pas de timezone runtime. La data est statique : refresh manuel annuel par Frontia/Jarvis.
 *
 * Structure data : audiences = quel persona voit l'événement ;
 * `etudiantSubcase` filtre les événements visibles selon le sous-cas étudiant
 * choisi sur la page (M1 candidature / réorientation / renouvellement annuel).
 */

import { z } from "zod"

export const PortalSchema = z.enum([
  "parcoursup",
  "monmaster",
  "dse",
  "cvec",
  "caf",
  "ameli",
  "etablissement",
  "etudiant_gouv",
])
export type Portal = z.infer<typeof PortalSchema>

export const CriticalitySchema = z.enum(["blocking", "important", "recommended"])
export type Criticality = z.infer<typeof CriticalitySchema>

export const CalendarAudienceSchema = z.enum(["lyceen", "etudiant"])
export type CalendarAudience = z.infer<typeof CalendarAudienceSchema>

export const EtudiantSubcaseSchema = z.enum(["m1", "reorientation", "renouvellement"])
export type EtudiantSubcase = z.infer<typeof EtudiantSubcaseSchema>

export const CalendarEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  portal: PortalSchema,
  audiences: z.array(CalendarAudienceSchema).min(1),
  /**
   * Filtre additionnel pour l'audience "etudiant".
   * Si `audiences` ne contient que "lyceen", ce champ est ignoré.
   * Si vide ou absent côté étudiant, l'événement est universel (tous sous-cas).
   */
  etudiantSubcase: z.array(EtudiantSubcaseSchema).optional(),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "ISO YYYY-MM-DD"),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "ISO YYYY-MM-DD"),
  criticality: CriticalitySchema,
  action: z.string().min(1),
  detailUrl: z.string().url(),
  reminderWindow: z.array(z.number().int().nonnegative()).optional(),
  warning: z.string().optional(),
  /**
   * Liste d'IDs d'événements rendus obsolètes lorsque celui-ci est marqué
   * comme fait. Exemple : faire le DSE en mai supprime l'utilité du dépôt
   * tardif post-31 mai. Les events superseded sont filtrés silencieusement
   * (ils n'apparaissent ni en actif, ni en "Démarches faites").
   */
  supersedes: z.array(z.string()).optional(),
})
export type CalendarEvent = z.infer<typeof CalendarEventSchema>

const ALL_ETUDIANT_SUBCASES: readonly EtudiantSubcase[] = [
  "m1",
  "reorientation",
  "renouvellement",
] as const

/**
 * Timeline 2026 — 27 événements répartis sur 9 mois.
 *
 * Conventions :
 * - Pour les deadlines fermes (DSE 31 mai, confirmation Parcoursup 1er avril),
 *   `start` et `end` sont la même date (l'événement se "termine" le jour où il est dû).
 * - Pour les fenêtres ouvertes (formulation des vœux), `start` = ouverture, `end` = clôture.
 * - `audiences` indique qui voit l'événement. Pour "etudiant", `etudiantSubcase` affine.
 */
export const TIMELINE_2026: readonly CalendarEvent[] = [
  // ───── Parcoursup (lycéens + étudiants en réorientation L1) ─────
  {
    id: "parcoursup-decouverte",
    title: "Découverte Parcoursup",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2025-12-04",
    end: "2026-01-19",
    criticality: "recommended",
    action: "Explorer les formations et lire les attendus",
    detailUrl: "https://www.parcoursup.gouv.fr/calendrier",
    reminderWindow: [7],
  },
  {
    id: "parcoursup-voeux",
    title: "Formulation des vœux Parcoursup",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2026-01-19",
    end: "2026-03-12",
    criticality: "blocking",
    action: "Formuler jusqu'à 10 vœux + 10 vœux apprentissage",
    detailUrl: "https://www.parcoursup.gouv.fr/",
    reminderWindow: [30, 14, 3],
  },
  {
    id: "parcoursup-confirmation",
    title: "Confirmation des vœux Parcoursup",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2026-03-12",
    end: "2026-04-01",
    criticality: "blocking",
    action: "Confirmer chaque vœu et déposer les pièces (sinon supprimé)",
    detailUrl: "https://www.parcoursup.gouv.fr/",
    reminderWindow: [14, 7, 3, 1, 0],
  },
  {
    id: "parcoursup-apprentissage",
    title: "Vœux Parcoursup en apprentissage",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2026-04-02",
    end: "2026-07-11",
    criticality: "important",
    action: "Continuer à formuler des vœux apprentissage",
    detailUrl: "https://www.parcoursup.gouv.fr/",
    reminderWindow: [30],
  },
  {
    id: "parcoursup-phase-principale",
    title: "Phase principale d'admission Parcoursup",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2026-06-02",
    end: "2026-07-11",
    criticality: "blocking",
    action: "Répondre OUI / OUI-SI / EN ATTENTE sous délai (5j puis 3j)",
    detailUrl: "https://www.parcoursup.gouv.fr/",
    reminderWindow: [3, 1, 0],
    warning: "À surveiller chaque jour pendant 6 semaines",
  },
  {
    id: "parcoursup-classement-attente",
    title: "Classement des vœux en attente",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2026-06-05",
    end: "2026-06-08",
    criticality: "important",
    action: "Ordonner les vœux en attente par préférence",
    detailUrl: "https://www.parcoursup.gouv.fr/",
    reminderWindow: [3, 1],
  },
  {
    id: "parcoursup-phase-complementaire",
    title: "Phase complémentaire Parcoursup",
    portal: "parcoursup",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ["reorientation"],
    start: "2026-06-11",
    end: "2026-09-10",
    criticality: "important",
    action: "Formuler 10 vœux supplémentaires sur les places vacantes",
    detailUrl: "https://www.parcoursup.gouv.fr/",
    reminderWindow: [14, 7],
  },

  // ───── MonMaster (étudiants L3 → M1 uniquement) ─────
  {
    id: "monmaster-compte",
    title: "Création du compte MonMaster",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-02-02",
    end: "2026-02-17",
    criticality: "important",
    action: "Créer le compte candidat et repérer les formations",
    detailUrl: "https://www.monmaster.gouv.fr/",
    reminderWindow: [7],
  },
  {
    id: "monmaster-candidatures",
    title: "Dépôt des candidatures MonMaster",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-02-17",
    end: "2026-03-16",
    criticality: "blocking",
    action: "Jusqu'à 15 vœux formation initiale + 15 vœux alternance",
    detailUrl: "https://www.monmaster.gouv.fr/",
    reminderWindow: [14, 3, 1],
  },
  {
    id: "monmaster-examen",
    title: "Examen des candidatures par les jurys",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-03-21",
    end: "2026-06-02",
    criticality: "important",
    action: "Compléter les pièces complémentaires si demandées",
    detailUrl: "https://www.monmaster.gouv.fr/",
  },
  {
    id: "monmaster-reponses-alternance",
    title: "Réponses MonMaster alternance",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-04-30",
    end: "2026-04-30",
    criticality: "blocking",
    action: "Répondre OUI / NON sous délai aux propositions alternance",
    detailUrl: "https://www.monmaster.gouv.fr/",
    reminderWindow: [3, 1, 0],
  },
  {
    id: "monmaster-reponses-principales",
    title: "Phase principale d'admission MonMaster",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-06-03",
    end: "2026-06-16",
    criticality: "blocking",
    action: "Répondre aux propositions de formation initiale (délais 48-72h)",
    detailUrl: "https://www.monmaster.gouv.fr/",
    reminderWindow: [3, 1, 0],
  },
  {
    id: "monmaster-phase-comp-candidatures",
    title: "Phase complémentaire MonMaster — candidatures",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-06-19",
    end: "2026-06-25",
    criticality: "important",
    action: "Formuler jusqu'à 20 nouveaux vœux si pas de place",
    detailUrl: "https://www.monmaster.gouv.fr/",
    reminderWindow: [3, 1],
  },
  {
    id: "monmaster-phase-comp-admissions",
    title: "Phase complémentaire MonMaster — admissions",
    portal: "monmaster",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-07-10",
    end: "2026-07-19",
    criticality: "blocking",
    action: "Répondre aux propositions phase complémentaire",
    detailUrl: "https://www.monmaster.gouv.fr/",
    reminderWindow: [3, 1, 0],
  },

  // ───── DSE — Bourse + logement CROUS (tous étudiants critères sociaux) ─────
  {
    id: "dse",
    title: "Dossier Social Étudiant (DSE)",
    portal: "dse",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-03-02",
    end: "2026-05-31",
    criticality: "blocking",
    action: "Déposer ton dossier bourse + logement CROUS (revenus parents, formation visée)",
    detailUrl: "https://www.messervices.etudiant.gouv.fr/envole/",
    reminderWindow: [30, 14, 7, 3, 1, 0],
    warning: "Deadline ferme : après le 31 mai, le dossier perd sa priorité logement.",
    supersedes: ["dse-tardif"],
  },
  {
    id: "dse-tardif",
    title: "DSE — dépôt tardif (sans priorité)",
    portal: "dse",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-06-01",
    end: "2026-12-31",
    criticality: "recommended",
    action: "Dépôt encore accepté mais sans priorité d'attribution",
    detailUrl: "https://www.messervices.etudiant.gouv.fr/envole/",
  },

  // ───── CVEC — bloque l'inscription administrative ─────
  {
    id: "cvec",
    title: "CVEC — paiement ou exonération",
    portal: "cvec",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-07-01",
    end: "2026-09-30",
    criticality: "blocking",
    action: "Récupérer ton attestation (105 € ou exonération boursier)",
    detailUrl: "https://cvec.etudiant.gouv.fr/",
    reminderWindow: [7, 3, 1],
    warning: "Sans attestation CVEC, l'inscription administrative ne peut pas démarrer.",
  },

  // ───── Inscription administrative établissement ─────
  {
    id: "inscription-admin",
    title: "Inscription administrative",
    portal: "etablissement",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-07-01",
    end: "2026-09-30",
    criticality: "blocking",
    action: "Pièces à prévoir : attestation CVEC, RIB, copie bac/diplôme, justificatif domicile",
    detailUrl: "https://www.etudiant.gouv.fr/fr/s-inscrire-en-licence-1-1063",
    reminderWindow: [14, 7, 3],
  },

  // ───── Logement & APL ─────
  {
    id: "crous-logement",
    title: "Vagues d'attribution logement CROUS",
    portal: "etudiant_gouv",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-07-01",
    end: "2026-08-31",
    criticality: "important",
    action: "Accepter ou refuser sous délai court (souvent 48-72h)",
    detailUrl: "https://trouverunlogement.lescrous.fr/",
    reminderWindow: [3, 1],
  },
  {
    id: "apl",
    title: "Demande APL / ALS / ALF",
    portal: "caf",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-08-01",
    end: "2026-11-30",
    criticality: "important",
    action: "À demander dès la signature du bail (la demande n'est pas rétroactive)",
    detailUrl: "https://www.caf.fr/allocataires/aides-et-demarches/ma-situation/logement",
    reminderWindow: [7, 0],
    warning: "L'APL n'est pas rétroactive — chaque mois oublié = mois perdu.",
  },

  // ───── Aides à la mobilité (boursiers) ─────
  {
    id: "aide-mobilite-parcoursup",
    title: "Aide à la mobilité Parcoursup (500 €)",
    portal: "etudiant_gouv",
    audiences: ["lyceen"],
    start: "2026-06-15",
    end: "2026-09-30",
    criticality: "important",
    action: "Boursiers néo-bacheliers changeant de région académique",
    detailUrl: "https://www.messervices.etudiant.gouv.fr/envole/",
    reminderWindow: [14],
  },
  {
    id: "aide-mobilite-master",
    title: "Aide à la mobilité Master (1 000 €)",
    portal: "etudiant_gouv",
    audiences: ["etudiant"],
    etudiantSubcase: ["m1"],
    start: "2026-06-15",
    end: "2026-10-31",
    criticality: "important",
    action: "Boursiers M1 changeant de région académique post-L3",
    detailUrl: "https://www.etudiant.gouv.fr/fr/aide-la-mobilite-en-master-1504",
    reminderWindow: [14],
  },

  // ───── Santé (étudiants à 18 ans / nouveaux entrants) ─────
  {
    id: "compte-ameli",
    title: "Compte ameli personnel",
    portal: "ameli",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-09-01",
    end: "2026-12-31",
    criticality: "recommended",
    action: "Créer ton compte personnel et récupérer ta carte vitale (à 18 ans)",
    detailUrl: "https://www.ameli.fr/",
  },
  {
    id: "visite-ssu",
    title: "Visite Service Santé Étudiante (SSU)",
    portal: "etablissement",
    audiences: ["lyceen", "etudiant"],
    etudiantSubcase: ALL_ETUDIANT_SUBCASES.slice(),
    start: "2026-09-15",
    end: "2027-06-30",
    criticality: "recommended",
    action: "Au moins une visite recommandée dans l'année (gratuit, sur ton campus)",
    detailUrl: "https://www.etudiant.gouv.fr/fr/sante-etudiante-44",
  },
] as const

/**
 * Bandeaux warning cross-flow — gèrent les pièges classiques signalés dans la
 * documentation INRIA (cf calendar-data-2026-05-01.md §PS).
 *
 * Affichés uniquement si la fenêtre temporelle correspond + persona compatible.
 */
export interface CrossFlowWarning {
  id: string
  audiences: readonly CalendarAudience[]
  start: string
  end: string
  title: string
  body: string
}

export const CROSS_FLOW_WARNINGS: readonly CrossFlowWarning[] = [
  {
    id: "dse-pendant-parcoursup",
    audiences: ["lyceen", "etudiant"],
    start: "2026-03-01",
    end: "2026-05-31",
    title: "N'oublie pas le DSE pendant Parcoursup",
    body: "Le dossier social étudiant ferme le 31 mai. Beaucoup d'élèves l'oublient en se concentrant sur Parcoursup — c'est le piège classique.",
  },
  {
    id: "cvec-avant-inscription",
    audiences: ["lyceen", "etudiant"],
    start: "2026-06-15",
    end: "2026-09-30",
    title: "CVEC avant inscription administrative",
    body: "Sans ton attestation CVEC (105 € ou exonération), ton inscription administrative sera bloquée le jour J. C'est le drame récurrent du 1er septembre.",
  },
] as const
