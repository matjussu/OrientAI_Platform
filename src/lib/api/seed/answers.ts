/**
 * Seeds de réponses OrientAI utilisées par :
 * - Le mode mock du `askOrientiaStream` (dev sans backend exposé)
 *
 * Note 2026-05-13 : route `/demo` retirée (cleanup pages éditoriales),
 * mais les seeds restent utiles pour tests / preview futur.
 *
 * Les seeds sont basées sur les exemples auditées Sprint 11 P1.1 v5b
 * (`~/projets/OrientIA/docs/sprint11-P1-1-rerun-v5b-raw-2026-05-01.jsonl`).
 *
 * Q10 ⭐ "le bac L n'existe plus depuis 2021" est le différenciateur narratif
 * INRIA — il montre que OrientAI connaît un changement réglementaire que
 * ChatGPT (cutoff janvier 2026) ignore.
 *
 * **Format brut OrientIA** (révision 2026-05-08) : les sources suivent le
 * schéma natif du pipeline (`source`, `nom`, `etablissement`, `ville`, etc.).
 * Voir docs/integration/02-http-contract.md.
 */

import type { Source } from "@/lib/api/schemas"

export interface SeedAnswer {
  /** Pattern matching minuscules sans accents pour matcher la question utilisateur */
  matchPatterns: readonly string[]
  /** Texte complet de la réponse (sera streamé caractère par caractère) */
  answer: string
  /** Sources RAG citées (format brut natif OrientIA) */
  sources: readonly Source[]
  /** Score de fidélité (Faithfulness, dérivé de honesty_score continu) */
  faithfulness_score: number
  /** Verdict du juge (dérivé de flagged: bool) */
  faithfulness_verdict?: "FIDELE" | "INFIDELE"
}

const FALLBACK_ANSWER: SeedAnswer = {
  matchPatterns: [],
  answer: `Pour le moment OrientAI fonctionne en mode démo local — le backend n'est pas exposé sur cet environnement. Voici une réponse type qui illustre le format attendu.

**TL;DR** : OrientAI te répondra avec des sources concrètes, des chiffres sourcés et un avertissement clair quand une information sort du périmètre des fiches officielles indexées.

**3 pistes concrètes** :
1. Vérifier ta voie d'accès auprès du CIO le plus proche
2. Croiser avec une fiche Parcoursup ou ONISEP
3. Demander à OrientAI une réponse plus précise quand tu auras formulé ta question

**Limites** : sans backend live, je ne peux pas faire le RAG sur les ~47 000 fiches indexées. La démo seedée affiche cependant des réponses calibrées sur des cas réels audités Sprint 11.`,
  sources: [
    {
      source: "onisep",
      phase: "initial",
      nom: "Bien choisir son orientation",
      etablissement: "ONISEP — Office national d'information sur les enseignements et les professions",
      provenance: "https://www.onisep.fr/orientation",
      labels: [],
    },
    {
      source: "parcoursup",
      phase: "initial",
      nom: "Guide candidat 2026",
      etablissement: "Parcoursup",
      annee: "2026",
      provenance: "https://www.parcoursup.gouv.fr/Web/public/guide-candidat",
      labels: [],
    },
  ],
  faithfulness_score: 0.85,
  faithfulness_verdict: "FIDELE",
}

const SEEDS: readonly SeedAnswer[] = [
  // Q10 ⭐ — Le bac L n'existe plus depuis 2021 (différenciateur narratif INRIA)
  {
    matchPatterns: [
      "bac l",
      "bac litteraire",
      "littéraire",
      "litteraire",
      "terminale l",
    ],
    answer: `**À noter d'emblée** : la série « Bac L » (littéraire) n'existe plus depuis la réforme du baccalauréat de 2021. Les terminales générales choisissent désormais des spécialités au lieu d'une série fixée.

**Si tu es en terminale 2025-2026 et que tu cibles des études littéraires**, voici les spécialités qui te correspondent :

1. **Humanités, Littérature et Philosophie** (HLP) — la voie royale pour les études de lettres, philosophie, sciences politiques
2. **Langues, Littératures et Cultures Étrangères et Régionales** (LLCER) — pour préparer LLCE, traduction, métiers internationaux
3. **Histoire-Géographie, Géopolitique et Sciences Politiques** (HGGSP) — pour Sciences Po, droit, journalisme

**Formations supérieures cohérentes** :
- **CPGE A/L** (lettres classiques) ou **B/L** (lettres et sciences sociales)
- **Licence Lettres modernes / Lettres classiques** à l'université
- **Sciences Po** Paris ou IEP de région
- **Hypokhâgne** dans les lycées sélectifs

**Pour vérifier** : croise avec ton CIO et la fiche officielle Parcoursup de chaque formation que tu vises (les attendus changent d'un établissement à l'autre).`,
    sources: [
      {
        source: "onisep",
        phase: "initial",
        nom: "Réforme du baccalauréat général (2021)",
        etablissement: "ONISEP",
        annee: "2024",
        type_diplome: "Information réglementaire",
        labels: [],
        provenance: "https://www.onisep.fr/actualites/le-bac-general",
      },
      {
        source: "parcoursup",
        phase: "initial",
        nom: "CPGE A/L Lettres",
        etablissement: "Lycée public — formations sélectives",
        ville: "France entière",
        niveau: "Bac+2",
        type_diplome: "CPGE",
        statut: "Public",
        labels: [],
        debouches: ["École normale supérieure", "Sciences Po", "Licence puis Master Lettres"],
        provenance: "https://www.parcoursup.gouv.fr/Web/public/recherche-formations",
      },
      {
        source: "onisep",
        phase: "initial",
        nom: "Licence Lettres modernes",
        etablissement: "Universités françaises",
        niveau: "Bac+3",
        type_diplome: "Licence",
        statut: "Public",
        labels: [],
        debouches: ["Master Lettres", "Préparation CAPES/Agrégation", "Édition", "Journalisme"],
        provenance: "https://www.onisep.fr/ressources/univers-formation/formations/Post-bac/licence-mention-lettres",
      },
      {
        source: "monmaster",
        phase: "master_pro",
        nom: "Bachelor Sciences Po Paris — Programme général",
        etablissement: "Sciences Po Paris",
        ville: "Paris",
        region: "Île-de-France",
        niveau: "Bac+3",
        type_diplome: "Bachelor",
        statut: "Établissement public à statut spécifique",
        labels: ["EQUIS"],
        provenance: "https://www.sciencespo.fr/admissions/fr/college/bachelor",
      },
    ],
    faithfulness_score: 0.91,
    faithfulness_verdict: "FIDELE",
  },

  // PASS / L.AS — études de santé
  {
    matchPatterns: ["pass", "l.as", "las", "kine", "kiné", "medecine", "médecine", "sante"],
    answer: `**PASS et L.AS** sont les deux voies d'accès aux études de santé depuis 2020 (fin du PACES). Voici comment elles s'articulent :

**PASS — Parcours d'Accès Spécifique Santé**
- Filière dédiée à la santé en 1ʳᵉ année universitaire
- Une « mineure » dans une autre discipline (droit, biologie, etc.) pour permettre une réorientation si tu n'es pas admis(e) en santé
- Fonctionne en **une seule chance** : si tu rates l'admission, tu bascules en L2 de ta mineure mais tu ne peux pas redoubler le PASS

**L.AS — Licence Accès Santé**
- Tu suis une licence classique (biologie, chimie, droit, STAPS, etc.) avec une **option santé** transversale
- Tu peux candidater aux études de santé en fin de L1, L2 ou L3 (jusqu'à 2 chances)
- Si tu n'es jamais admis, ton diplôme de licence reste valide

**Comment choisir** :
- Si tu es **certain(e) de vouloir santé** → PASS, plus intense mais focalisé
- Si tu veux **garder un plan B clair** → L.AS, plus de chances d'admission étalées
- Si tu vises **kiné, sage-femme, dentaire ou pharmacie** → ces filières sont accessibles via PASS et L.AS, vérifie les seuils par université

**Important** : les capacités d'accueil et les modalités diffèrent fortement d'une université à l'autre. Croise toujours avec la fiche Parcoursup de l'université qui t'intéresse.`,
    sources: [
      {
        source: "parcoursup",
        phase: "initial",
        nom: "PASS",
        etablissement: "Université Paris Cité",
        ville: "Paris",
        region: "Île-de-France",
        uai: "0751723M",
        annee: "2024",
        niveau: "Bac+1",
        domaine: "Santé",
        type_diplome: "PASS",
        statut: "Public",
        labels: [],
        debouches: ["Médecine", "Pharmacie", "Maïeutique", "Odontologie", "Kinésithérapie"],
        provenance: "https://www.parcoursup.gouv.fr/Web/public/recherche-formations",
      },
      {
        source: "parcoursup",
        phase: "initial",
        nom: "L.AS Biologie",
        etablissement: "Université Lyon 1 Claude Bernard",
        ville: "Lyon",
        region: "Auvergne-Rhône-Alpes",
        uai: "0691774D",
        annee: "2024",
        niveau: "Bac+1",
        domaine: "Sciences / Santé",
        type_diplome: "L.AS",
        statut: "Public",
        labels: [],
        provenance: "https://www.parcoursup.gouv.fr/Web/public/recherche-formations",
      },
      {
        source: "onisep",
        phase: "initial",
        nom: "Études de santé : PASS et L.AS",
        etablissement: "ONISEP",
        annee: "2026",
        type_diplome: "Information générale",
        labels: [],
        provenance: "https://www.onisep.fr/ressources/univers-formation/formations/Post-bac/PASS",
      },
      {
        source: "onisep",
        phase: "initial",
        nom: "Réforme MMOPK 2020",
        etablissement: "Ministère de la Santé",
        annee: "2020",
        type_diplome: "Texte réglementaire",
        labels: [],
        provenance: "https://sante.gouv.fr/professionnels/se-former-s-installer-exercer/reforme-des-etudes-de-sante",
      },
    ],
    faithfulness_score: 0.88,
    faithfulness_verdict: "FIDELE",
  },

  // Reconversion 22 ans
  {
    matchPatterns: ["reconversion", "reconvertir", "recommencer", "22 ans", "21 ans", "23 ans"],
    answer: `**Reprendre des études à 22 ans, c'est très courant** — environ 30% des étudiants en France ont plus de 22 ans. Tu n'es pas en retard, tu as juste un parcours plus mûr.

**Trois voies principales selon ta situation** :

1. **Tu as un bac mais pas de diplôme du supérieur** → Parcoursup t'est ouvert sans limite d'âge. Postule sur une licence ou un BUT, mentionne ta motivation et ton expérience dans la rubrique « Activités et centres d'intérêts ».

2. **Tu as un diplôme du supérieur (bac+2 minimum)** → tu peux candidater en L3 ou en M1 via MonMaster (deadlines : 17 février → 17 mars 2026 pour M1). Les jurys universitaires regardent l'adéquation de ton parcours antérieur.

3. **Tu travailles déjà** → la **VAE** (Validation des Acquis de l'Expérience) permet de valider tout ou partie d'un diplôme par ton expérience pro. Aussi : les formations en **alternance** (apprentissage ou contrat de professionnalisation) qui paient pendant les études.

**Aides financières** :
- Bourse CROUS sur critères sociaux (DSE, deadline 31 mai 2026)
- Pôle emploi / France Travail si tu es demandeur d'emploi (AIF, AREF)
- CPF (Compte Personnel de Formation) si tu as travaillé
- Bourses régionales (très variables selon région)

**Premier réflexe à 22 ans** : prends RDV avec un **CIO** (gratuit) ou un **conseiller en évolution professionnelle** (CEP) pour clarifier ton projet avant de t'inscrire à Parcoursup. C'est le filtre qui évite les erreurs.`,
    sources: [
      {
        source: "onisep",
        phase: "reorientation",
        nom: "Reprendre ses études",
        etablissement: "Étudiant.gouv",
        annee: "2026",
        type_diplome: "Information générale",
        labels: [],
        provenance: "https://www.etudiant.gouv.fr/fr/reprendre-ses-etudes",
      },
      {
        source: "rncp",
        phase: "reorientation",
        nom: "Validation des Acquis",
        etablissement: "France VAE",
        annee: "2026",
        type_diplome: "Dispositif VAE",
        labels: ["RNCP"],
        provenance: "https://vae.gouv.fr",
      },
      {
        source: "parcoursup",
        phase: "reorientation",
        nom: "Candidat en réorientation",
        etablissement: "Parcoursup",
        annee: "2026",
        type_diplome: "Information procédurale",
        labels: [],
        provenance: "https://www.parcoursup.gouv.fr/Web/public/parcours/reorientation",
      },
      {
        source: "monmaster",
        phase: "master_pro",
        nom: "Calendrier 2026",
        etablissement: "MonMaster",
        annee: "2026",
        type_diplome: "Information procédurale",
        labels: [],
        provenance: "https://www.monmaster.gouv.fr/calendrier",
      },
    ],
    faithfulness_score: 0.86,
    faithfulness_verdict: "FIDELE",
  },

  // BUT informatique débouchés
  {
    matchPatterns: ["but informatique", "but info", "but informatique debouches", "but informatique débouchés"],
    answer: `**Le BUT Informatique** (Bachelor Universitaire de Technologie, ex-DUT) est un diplôme bac+3 délivré par les IUT. Il est très orienté insertion professionnelle.

**Les 5 parcours du BUT Informatique** (tu choisis en 2ème année) :
1. **Réalisation d'Applications** : web, mobile, logiciel métier
2. **Déploiement d'Applications Communicantes et Sécurisées** : DevOps, cloud, cybersécurité
3. **Administration, Gestion et Exploitation des Données Informatiques** : data, BI, BDD
4. **Intégration d'Applications et Management du SI** : intégration, ESN
5. **Informatique, Automatique et Outils pour les Sciences** : R&D, calcul scientifique

**Débouchés directs (bac+3)** :
- Développeur(se) full-stack / front / back / mobile
- Administrateur(rice) systèmes & réseaux
- Technicien(ne) data / data analyst junior
- Intégrateur(rice) applicatif
- Salaires moyens à l'embauche : **28 000 à 35 000 € brut/an** selon parcours et région

**Poursuites d'études** (très fréquentes) :
- **Écoles d'ingénieurs en alternance** (CESI, EPSI, ESGI, INSA via passerelle, etc.)
- **Master universitaire** (informatique, IA, cybersécurité, data science)
- **Licence professionnelle** dans certains cas

**Important** : le BUT est plus pratique que la licence universitaire (cours, TP, stages, projets longs, alternance possible en B2/B3). Si tu veux un parcours plus théorique (recherche, doctorat), licence + master classique reste plus adapté.`,
    sources: [
      {
        source: "onisep",
        phase: "initial",
        nom: "BUT Informatique",
        etablissement: "ONISEP",
        annee: "2026",
        niveau: "Bac+3",
        domaine: "Informatique",
        type_diplome: "BUT",
        statut: "Public",
        labels: [],
        debouches: ["Développeur", "Admin sys", "Data analyst", "Intégrateur"],
        provenance: "https://www.onisep.fr/ressources/univers-formation/formations/Post-bac/BUT",
      },
      {
        source: "parcoursup",
        phase: "initial",
        nom: "BUT Informatique",
        etablissement: "IUT Paris-Pantheon-Assas",
        ville: "Paris",
        region: "Île-de-France",
        uai: "0750706L",
        annee: "2024",
        niveau: "Bac+3",
        domaine: "Informatique",
        type_diplome: "BUT",
        statut: "Public",
        labels: [],
        provenance: "https://www.parcoursup.gouv.fr/Web/public/recherche-formations",
      },
      {
        source: "apec",
        phase: "master_pro",
        nom: "Salaires développeurs juniors 2025",
        etablissement: "APEC — Association pour l'emploi des cadres",
        annee: "2025",
        type_diplome: "Étude de marché",
        labels: [],
        insertion_pro: {
          source: "apec",
          annee: "2025",
          salaire_median_brut: 32000,
        },
        provenance: "https://www.apec.fr/etudes-jeunes-diplomes",
      },
      {
        source: "rome",
        phase: "master_pro",
        nom: "Métiers du développement informatique",
        etablissement: "France Travail — Code ROME M1805",
        annee: "2024",
        type_diplome: "Référentiel ROME",
        labels: ["RNCP"],
        provenance: "https://www.francetravail.fr/recherche/metiers",
      },
    ],
    faithfulness_score: 0.89,
    faithfulness_verdict: "FIDELE",
  },
]

/**
 * Trouve le seed le plus pertinent pour une question donnée.
 * Match par mot-clé minuscule sans accents (pragmatique pour le mock).
 */
export function findSeedForQuestion(question: string): SeedAnswer {
  const normalized = question
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")

  for (const seed of SEEDS) {
    if (seed.matchPatterns.some((pattern) => normalized.includes(pattern))) {
      return seed
    }
  }
  return FALLBACK_ANSWER
}

/**
 * Liste publique des seeds — historiquement utilisée par la route `/demo`
 * (retirée 2026-05-13). Conservée pour tests / preview futur si réactivation.
 */
export const DEMO_SEED_QUESTIONS = [
  "Le bac L existe-t-il toujours ?",
  "Comment choisir entre PASS et L.AS pour kiné ?",
  "Reconversion à 22 ans, par où commencer ?",
  "Mon BUT informatique, ça mène à quels métiers ?",
] as const

export { FALLBACK_ANSWER }
export type { SeedAnswer as Seed }
