/**
 * Seeds de réponses OrientAI utilisées par :
 * - Le mode mock du `askOrientiaStream` (dev sans backend exposé)
 * - La route `/demo` (anti-fragilité jury INRIA si backend down jour J)
 *
 * Les seeds sont basées sur les exemples auditées Sprint 11 P1.1 v5b
 * (`~/projets/OrientIA/docs/sprint11-P1-1-rerun-v5b-raw-2026-05-01.jsonl`).
 *
 * Q10 ⭐ "le bac L n'existe plus depuis 2021" est le différenciateur narratif
 * INRIA — il montre que OrientAI connaît un changement réglementaire que
 * ChatGPT (cutoff janvier 2026) ignore.
 */

import type { Source } from "@/lib/api/schemas"

export interface SeedAnswer {
  /** Pattern matching minuscules sans accents pour matcher la question utilisateur */
  matchPatterns: readonly string[]
  /** Texte complet de la réponse (sera streamé caractère par caractère) */
  answer: string
  /** Sources RAG citées */
  sources: readonly Source[]
  /** Score de fidélité (Faithfulness Item 3) */
  faithfulness_score: number
  /** Verdict du juge */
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

**Limites** : sans backend live, je ne peux pas faire le RAG sur les 55 606 fiches indexées. La démo seedée affiche cependant des réponses calibrées sur des cas réels audités Sprint 11.`,
  sources: [
    {
      fiche_id: "demo-fallback-1",
      fiche_nom: "ONISEP — Bien choisir son orientation",
      score: 0.72,
    },
    {
      fiche_id: "demo-fallback-2",
      fiche_nom: "Parcoursup — Guide candidat 2026",
      score: 0.65,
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
        fiche_id: "onisep-reforme-bac-2021",
        fiche_nom: "ONISEP — Réforme du baccalauréat général (2021)",
        score: 0.94,
      },
      {
        fiche_id: "parcoursup-cpge-al",
        fiche_nom: "Parcoursup — CPGE A/L Lettres",
        score: 0.87,
      },
      {
        fiche_id: "onisep-licence-lettres-modernes",
        fiche_nom: "ONISEP — Licence Lettres modernes",
        score: 0.82,
      },
      {
        fiche_id: "sciences-po-admission-bachelor",
        fiche_nom: "Sciences Po — Procédure d'admission Bachelor",
        score: 0.74,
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
        fiche_id: "parcoursup-pass-univ-paris",
        fiche_nom: "Parcoursup — PASS Université Paris Cité",
        score: 0.89,
      },
      {
        fiche_id: "parcoursup-las-bio",
        fiche_nom: "Parcoursup — L.AS Biologie",
        score: 0.84,
      },
      {
        fiche_id: "onisep-etudes-sante-2026",
        fiche_nom: "ONISEP — Études de santé : PASS et L.AS",
        score: 0.92,
      },
      {
        fiche_id: "ministere-sante-pluriprofessionnel",
        fiche_nom: "Ministère — Réforme MMOPK 2020",
        score: 0.71,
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
        fiche_id: "etudiant-gouv-reprendre-etudes",
        fiche_nom: "Étudiant.gouv — Reprendre ses études",
        score: 0.88,
      },
      {
        fiche_id: "france-vae",
        fiche_nom: "France VAE — Validation des Acquis",
        score: 0.81,
      },
      {
        fiche_id: "parcoursup-candidat-en-reorientation",
        fiche_nom: "Parcoursup — Candidat en réorientation",
        score: 0.79,
      },
      {
        fiche_id: "monmaster-2026",
        fiche_nom: "MonMaster — Calendrier 2026",
        score: 0.73,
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
        fiche_id: "onisep-but-informatique",
        fiche_nom: "ONISEP — BUT Informatique",
        score: 0.93,
      },
      {
        fiche_id: "parcoursup-but-info-iut-paris",
        fiche_nom: "Parcoursup — BUT Informatique IUT Paris",
        score: 0.85,
      },
      {
        fiche_id: "apec-developpeur-junior-2025",
        fiche_nom: "APEC — Salaires développeurs juniors 2025",
        score: 0.78,
      },
      {
        fiche_id: "rome-dev-info",
        fiche_nom: "France Travail — Métiers du développement informatique",
        score: 0.72,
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
 * Liste publique des seeds — utilisée par la route `/demo` pour afficher
 * une conversation pré-remplie qui montre les capabilities OrientAI.
 */
export const DEMO_SEED_QUESTIONS = [
  "Le bac L existe-t-il toujours ?",
  "Comment choisir entre PASS et L.AS pour kiné ?",
  "Reconversion à 22 ans, par où commencer ?",
  "Mon BUT informatique, ça mène à quels métiers ?",
] as const

export { FALLBACK_ANSWER }
export type { SeedAnswer as Seed }
