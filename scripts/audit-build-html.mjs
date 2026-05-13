/**
 * AD-HOC SCRIPT — Génère le document HTML d'audit visuel 2026-05-13.
 *
 * ⚠️ Script ad-hoc pour l'audit design du 13/05. PAS un test/build pérenne.
 * Lit les JPG redimensionnés depuis /tmp/audit-2026-05-13/resized/ + assemble
 * `public/audit-design-2026-05-13.html` self-contained (CSS inline, images
 * base64 inline). Mobile-first responsive 375px → desktop.
 *
 * Usage : node scripts/audit-build-html.mjs
 * Pré-requis : avoir lancé audit-screenshots.mjs + redimensionné JPG.
 */

import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const SCREENSHOTS_DIR = "/tmp/audit-2026-05-13/resized"
const OUT_PATH = "public/audit-design-2026-05-13.html"

function img(filename) {
  const buf = readFileSync(join(SCREENSHOTS_DIR, filename))
  return `data:image/jpeg;base64,${buf.toString("base64")}`
}

// ─── DATA ────────────────────────────────────────────────────────────────────

const PAGES = [
  {
    slug: "home",
    title: "Home (/) — Chat & suggestions",
    role: "Entrée principale après onboarding. AppShell + EmptyState + MessageInput + 4 prompt cards.",
    desktop: img("home-desktop.jpg"),
    mobile: img("home-mobile.jpg"),
    observations: [
      "Sidebar Bleu Marine très contrastée vs background ivoire — institutionnel cohérent OrientAI.",
      "Hero serif italique 'Bonjour {prénom}.' suivi de question d'orientation : copywriting bienveillant validé.",
      "4 prompt cards en grille 2x2 desktop / 1 colonne mobile avec icône + tag domaine + question complète.",
      "Badge 'Sources officielles uniquement' en bas MessageInput : promesse anti-hallu visible dès l'entrée.",
      "TopBar mobile : burger gauche + 3 pills persona centre + Settings2 droite — parité 1-clic A11y desktop/mobile OK.",
    ],
  },
  {
    slug: "onboarding",
    title: "Onboarding (/onboarding) — Profil & audience",
    role: "Page d'entrée obligatoire (gate). 2 questions séquentielles : prénom + audience (Lycéen/Étudiant/Salarié).",
    desktop: img("onboarding-desktop.jpg"),
    mobile: img("onboarding-mobile.jpg"),
    observations: [
      "Layout éditorial centré, hero serif 'Faisons connaissance.' chaleureux.",
      "3 cards profil avec icône + titre + description courte (Je prépare l'après-bac... / Je suis dans le supérieur... / Je travaille et j'envisage une reconversion).",
      "Note privacy 'Vos réponses restent privées. Aucune donnée n'est partagée sans votre accord.' — argument RGPD INRIA.",
      "Mobile parfaitement adapté, single column.",
    ],
  },
  {
    slug: "inria",
    title: "INRIA (/inria) — Showroom AI Grand Challenge",
    role: "Page éditoriale magazine. Numéro '01' watermark. Pitch dossier 3 axes (technique / accessibilité / méthodologie).",
    desktop: img("inria-desktop.jpg"),
    mobile: img("inria-mobile.jpg"),
    observations: [
      "Layout magazine très éditorial : numéro géant '01' en watermark top-right, badge 'CONCOURS', H1 serif italique sérieux.",
      "Chapitrage numéroté '01.01 Le défi' + '01.02 Les trois axes du dossier' — codes presse spécialisée.",
      "Cards axes du dossier : Excellence technique (RAG + retrieve→rerank→filter→generate→judge), Accessibilité rigoureuse (RGAA niveau 1 natif + N2 actionnable).",
      "Sidebar AppShell présente, peut alourdir une page de lecture longue.",
    ],
  },
  {
    slug: "a-propos",
    title: "À propos (/a-propos) — Vision & équipe",
    role: "Page éditoriale 'Qu'est-ce qu'OrientAI ?'. Numéro '04'. Story de la plateforme.",
    desktop: img("a-propos-desktop.jpg"),
    mobile: img("a-propos-mobile.jpg"),
    observations: [
      "Magazine layout cohérent avec /inria. Numéro '04', badge 'À PROPOS'.",
      "Hero serif italique 'Qu'est-ce qu'OrientAI ?' — ton honnête sans sur-promesse.",
      "Sous-titre : 'Une proposition de plateforme d'orientation augmentée par l'IA, en bêta, pensée pour les étudiants français — du lycéen face à Parcoursup à l'étudiant en réorientation. Voici ce qu'on a essayé de faire et pourquoi.' Cohérent feedback_public_tone.md.",
      "Chapitres : 04.01 En une phrase, 04.02 Pourquoi ce projet (avec mention ChatGPT/Mistral/Perplexity 'inventent parfois des écoles, se trompent sur les sigles, citent des chiffres qui ne sont nulle part').",
    ],
  },
  {
    slug: "donnees",
    title: "Données (/donnees) — Corpus 47 214 fiches",
    role: "Page éditoriale data-driven. Numéro '05'. Stats sources + bar chart répartition.",
    desktop: img("donnees-desktop.jpg"),
    mobile: img("donnees-mobile.jpg"),
    observations: [
      "Hero stat '47 214 fiches issues de 25 sources publiques.' visible dès le fold.",
      "4 stats cards : 47 214 fiches / 25 sources distinctes / 1 024 dimensions FAISS / Mensuel rafraîchissement (cible).",
      "Bar chart répartition sources (Parcoursup 8 191, MonMaster 7 573, RNCP 5 181, RNCP blocs 4 891, ONISEP 4 758, InserJeunes CFA 4 865, La Bonne Alternance 4 008, InserJeunes lycée pro 2 693).",
      "Couleurs bar chart mix Bleu Marine + Corail : intentionnel ou pas ? Pas de légende visible.",
      "'47 214' diffère du backend live `index_size:47220` — page statique non-sync avec API.",
    ],
  },
  {
    slug: "llm",
    title: "LLM (/llm) — Pipeline RAG",
    role: "Page éditoriale technique. Numéro '06'. Comment fonctionne le moteur en 11 étapes.",
    desktop: img("llm-desktop.jpg"),
    mobile: img("llm-mobile.jpg"),
    observations: [
      "Hero 'Comment fonctionne le moteur IA d'OrientAI.' + intro 'pipeline qui orchestre trois modèles Mistral autour d'un corpus de 47 214 fiches officielles'.",
      "Callout warning corail dès le fold : 'Cette page explique nos choix techniques en cours d'évolution. Le moteur est en bêta : il peut encore se tromper, mettre du temps à répondre, ou refuser des questions qu'il devrait pouvoir traiter. Vos retours nous sont utiles.' → CALIBRAGE TON OrientAI parfait.",
      "Chapitrage 06.01 En une phrase + 06.02 Le pipeline en onze étapes avec cards par étape (Scope, Routes, Retrieve, Rerank, Filter, Generate, Judge, etc.).",
      "Termes techniques (factualité, génération de langage, RAG) en mots-clés colorés mais explicités.",
    ],
  },
  {
    slug: "demo",
    title: "Démo (/demo) — 4 conversations seeded jury",
    role: "Page démonstration statique pour jury INRIA. 4 questions/réponses pre-rendered sans appel backend.",
    desktop: img("demo-desktop.jpg"),
    mobile: img("demo-mobile.jpg"),
    observations: [
      "Header propre : 'Retour à l'app' + logo + badge 'Démo' avec icône play.",
      "Hero '4 questions, 4 réponses sourcées.' + intro 'Cette page montre l'expérience OrientAI sur des cas réels audités. Aucun appel backend en direct — les réponses sont identiques à ce qu'OrientAI génère en production.'",
      "4 cas : terminale L disparue 2021 / PASS vs L.AS pour kiné / Reconversion 22 ans / BUT informatique métiers.",
      "Capture full-page très longue : 20MB desktop, 11MB mobile (croppée au premier viewport sur le doc).",
      "Tout en scroll vertical, pas de navigation entre les 4 cas (tabs/accordéon serait utile pour jury qui veut sauter).",
    ],
  },
  {
    slug: "calendrier",
    title: "Calendrier (/calendrier) — Échéances Parcoursup",
    role: "Page calendrier d'actions à préparer dans le mois courant, persona-aware.",
    desktop: img("calendrier-desktop.jpg"),
    mobile: img("calendrier-mobile.jpg"),
    observations: [
      "Header 'CALENDRIER · LYCÉEN' (persona affichée) + 'Mai 2026' + serif italique 'Ce mois-ci, à préparer.'",
      "Hero stat '18 jours' en Corail (timing urgent) + action principale 'Dossier Social Étudiant (DSE)' avec deadline + lien officiel messervices.etudiant.gouv.",
      "Timeline mensuelle 12 mois (JAN→DÉC) avec dots colorés densité actions + 'MAI 2' badge actif cerclé.",
      "Section 'MAI 2026 · 2 ACTIONS' avec cards déroulables (date, lien officiel, bouton 'Marquer comme fait').",
      "Très bon match UX lycéen : clair, urgent visible, lien officiel sécurisé.",
    ],
  },
  {
    slug: "rendez-vous",
    title: "Rendez-vous (/rendez-vous) — Prendre RDV conseiller",
    role: "Wizard 5 étapes pour prendre rendez-vous avec un conseiller d'orientation.",
    desktop: img("rendez-vous-desktop.jpg"),
    mobile: img("rendez-vous-mobile.jpg"),
    observations: [
      "Hero 'Prendre rendez-vous avec un conseiller d'orientation.' + sous-titre 'Gratuit, confidentiel, et toujours avec un humain. En visio ou sur place — vous choisissez.'",
      "Wizard 5 étapes : Conseiller / Format / Date / Créneau / Contexte (étape 1 active).",
      "4 cards conseillers visibles + indicateur '7 disponibles · faites défiler →' (scroll horizontal).",
      "Conseillers : Claire Lefèvre (CIO Paris 11, 4.9 / 312 séances), Mehdi Naceri (Académie de Versailles, 4.8 / 198), Anne Rousseau (France Travail 13, 4.9 / 421), Julien Bertrand (PsyEN Lyon 3, 4.7 / 256).",
      "Note rassurance : 'Tous les conseillers sont agréés par l'Éducation nationale ou France Travail. Confidentialité garantie.'",
      "Section 2 Format avec cards 'En visio' (Whereby e-mail) + 'Sur place' (Métro Voltaire 15 min à pied) — données très spécifiques.",
    ],
  },
  {
    slug: "accessibilite",
    title: "Accessibilité (/accessibilite) — Déclaration RGAA",
    role: "Page de déclaration de conformité accessibilité (obligation légale loi 2005-102 art. 47).",
    desktop: img("accessibilite-desktop.jpg"),
    mobile: img("accessibilite-mobile.jpg"),
    observations: [
      "Watermark 'A11Y' (texte) au lieu d'un numéro magazine — incohérent avec /inria (01), /a-propos (04), /donnees (05), /llm (06).",
      "Hero 'Déclaration d'accessibilité.' serif italique + badge 'CONFORMITÉ' bleu.",
      "Mention loi 2005-102 du 11 février 2005 art. 47 — institutionnel français correct.",
      "Chapitres A11Y.01 État de conformité + A11Y.02 Résultats des tests avec outils mobilisés (axe-core 22 cas, eslint-plugin-jsx-a11y 18 règles, Playwright navigation clavier, mesures contraste foreground 14:1 AAA / primaire 8.5:1 AAA / texte secondaire 5:1 AA).",
      "Affirmation 'OrientAI Platform est en conformité avec RGAA 4.1' — fort vs ton humble cohérent reste plateforme ('vise la conformité' utilisé dans le drawer A11y).",
    ],
  },
]

const SPECIAL_STATES = [
  {
    slug: "a11y-drawer",
    title: "A11ySettings drawer (depuis Home)",
    role: "Drawer side-right pour les 4 préférences a11y (Mode dyslexie / Mode lecture facilitée / Synthèse vocale / Désactiver effet machine à écrire).",
    desktop: img("a11y-drawer-desktop.jpg"),
    mobile: null,
    observations: [
      "Drawer side-right propre avec titre 'Accessibilité', close X top-right, intro 'OrientAI vise la conformité RGAA 4.1 niveau 2. Vos préférences sont stockées localement sur cet appareil.' (RGPD-friendly ✅).",
      "Section LECTURE : Mode dyslexie (OpenDyslexic + espacements BDA) + Mode lecture facilitée (typo agrandie, espacements aérés, boutons +tactile, mention 'La reformulation FALC automatique des réponses arrivera Sprint 14').",
      "Section AUDIO & ANIMATION : Synthèse vocale (bouton d'écoute sur chaque réponse, voix française) + Désactiver l'effet machine à écrire (utile pour les lecteurs d'écran).",
      "Footer : Tout réinitialiser + 'RGAA 4.1 · conforme / Voir la déclaration →'.",
      "Mobile : capture indisponible (sélecteur ambigu Playwright entre TopBar Settings2 et sidebar gear).",
    ],
  },
  {
    slug: "sidebar-mobile",
    title: "Sidebar mobile (drawer plein écran)",
    role: "Navigation principale mobile via Sheet drawer (burger TopBar).",
    desktop: null,
    mobile: img("home-mobile-sidebar-open.jpg"),
    observations: [
      "Drawer plein écran Bleu Marine cohérent avec sidebar desktop : logo + 'Nouvelle conversation' + sections MES RESSOURCES / COMPRENDRE / RÉCENTS + avatar footer.",
      "Avatar utilisateur en bas-gauche (initiale Corail) + gear icon à droite pour A11ySettings.",
      "Mais Settings2 aussi présent dans TopBar mobile (md:hidden) — accès 1-clic au drawer A11y depuis n'importe quelle page.",
      "Badge `7` à côté de 'Calendrier' (vs `?` desktop) — incohérent (probablement count d'actions ouvertes).",
    ],
  },
]

const FINDINGS = [
  // HIGH
  {
    id: "H1",
    severity: "high",
    title: "Date obsolète « 25 mai 2026 » dans 7+ endroits du code prod",
    category: "Copywriting/Cohérence",
    pages: ["/inria", "/a-propos", "/components/calendar/SalarieStub", "+ docs internes"],
    description:
      "Le dossier INRIA a été soumis le 11/05 23h59. La mention 'Livrable jury : 25 mai 2026' visible sur les pages publiques /inria et /a-propos donne au jury (et tout visiteur) l'impression que la soumission est encore à venir. Décrédibilise la cohérence narrative et risque d'être mal interprété.",
    evidence: [
      "src/app/inria/page.tsx : intro 'Réduire l'anxiété... Livrable jury : 25 mai 2026.' + footer 'soumission INRIA livrable 25/05/2026'",
      "src/app/a-propos/page.tsx : 2 mentions '25 mai 2026' + footer identique",
      "src/components/calendar/SalarieStub.tsx : 'Cette page sera livrée au Sprint 12+, après la soumission INRIA du 25 mai.'",
    ],
    recommendation:
      "Remplacer par : 'Dossier soumis le 11 mai 2026 — annexes consultables (plateforme, LLM, repos).' Cohérent post-soumission, met en avant transparence.",
    effort: "5-15 min",
    audience: "Jury INRIA (impact crédibilité) + visiteurs publics.",
  },
  {
    id: "H2",
    severity: "high",
    title: "Page /demo extrêmement longue (20MB capture, scroll vertical massif)",
    category: "UX/Perf",
    pages: ["/demo"],
    description:
      "La page démo enchaîne 4 conversations Q/R complètes (chaque réponse contient sources + chiffres + paragraphes longs) sans navigation. Un jury INRIA qui veut sauter à la 3e question doit scroller longtemps. Aussi page lourde côté DOM (markdown rendu × 4 + sources tags).",
    evidence: [
      "Capture pleine page : 20 MB desktop, 11 MB mobile (croppé au premier viewport dans ce doc).",
      "src/lib/api/seed/answers.ts : 410 lignes de seed data.",
      "Structure HTML : tout en pile verticale unique, pas de TOC ni tabs.",
    ],
    recommendation:
      "Option (a) tabs Q1/Q2/Q3/Q4 en haut de page (1 conversation visible à la fois). Option (b) sommaire ancré 'Sauter à Q1 / Q2 / Q3 / Q4' en sticky sub-header. Option (a) recommandée pour jury qui veut naviguer rapidement.",
    effort: "30-60 min",
    audience: "Jury INRIA (parcours principal de la démo) + lycéens curieux.",
  },
  {
    id: "H3",
    severity: "high",
    title: "Page /rendez-vous montre 4 conseillers fictifs sans badge « Démo »",
    category: "UX/Éthique",
    pages: ["/rendez-vous"],
    description:
      "Claire Lefèvre / Mehdi Naceri / Anne Rousseau / Julien Bertrand affichés avec photos, notes (4.7-4.9 ⭐), nombres de séances précis (198 à 421), affectations CIO/Académies, et badge rassurance 'Tous les conseillers sont agréés par l'Éducation nationale ou France Travail. Confidentialité garantie.' Si data mock pour la démo, le lycéen ne peut pas le deviner. Risque : il pense pouvoir prendre RDV, va jusqu'à l'étape 5 'Contexte', clique 'Confirmer' → vide. Rupture de confiance majeure.",
    evidence: [
      "Captures /rendez-vous desktop + mobile : 4 cards conseillers identifiés nominativement.",
      "Note 'Tous les conseillers sont agréés...' renforce la crédibilité apparente.",
      "Pas de mention 'Démonstration', 'Mock', 'Conseillers fictifs', ni de désactivation submit.",
    ],
    recommendation:
      "Court terme (5-15 min) : ajouter en tête de page un callout `Démo • Conseillers fictifs pour la maquette` + désactiver le CTA final 'Confirmer'. Moyen terme (30-60 min) : brancher 2-3 vrais conseillers partenaires, sinon masquer la route tant que pas live.",
    effort: "5-15 min (court terme) / 30-60 min (long terme)",
    audience: "Lycéens utilisateurs (impact confiance) + jury INRIA (éthique IA).",
  },
  // MEDIUM
  {
    id: "M1",
    severity: "medium",
    title: "A11ySettings : « Mode lecture facilitée » annonce une feature Sprint 14",
    category: "A11y/UX",
    pages: ["A11ySettings drawer"],
    description:
      "Le toggle 'Mode lecture facilitée' est actif mais le sub-texte dit 'La reformulation FALC automatique des réponses arrivera Sprint 14.' Un lycéen qui active ce toggle peut s'attendre à un effet FALC sur les réponses et ne pas l'avoir — confusion entre 'ce qui est actif maintenant' (typo agrandie + espacements + boutons tactiles) et 'ce qui arrivera plus tard' (reformulation FALC).",
    evidence: [
      "Capture a11y-drawer-desktop.jpg : sous-texte du toggle visible.",
    ],
    recommendation:
      "Séparer clairement : (a) toggle 'Lecture facilitée (typo agrandie, espacements aérés)' actif maintenant, (b) item future grisé/disabled 'Reformulation FALC — bientôt' avec badge 'Sprint 14'. Évite la fausse promesse.",
    effort: "5-15 min",
    audience: "Utilisateurs a11y (parité promesse/réalité).",
  },
  {
    id: "M2",
    severity: "medium",
    title: "/accessibilite affirme « conformité RGAA 4.1 » alors que drawer A11y dit « vise la conformité »",
    category: "Copywriting/Cohérence",
    pages: ["/accessibilite", "A11ySettings drawer"],
    description:
      "Page Accessibilité : 'OrientAI Platform est en conformité avec le RGAA 4.1 sur les pages testées listées plus bas.' Drawer A11y : 'OrientAI vise la conformité RGAA 4.1 niveau 2.' Incohérence narrative sur un thème pourtant central de l'identité INRIA. La tournure plus forte pourrait être contredite par un test exhaustif des 156 critères RGAA (mentionnés comme 'inspection visuelle manuelle' dans le texte même).",
    evidence: [
      "src/app/accessibilite/page.tsx : 'est en conformité'.",
      "src/components/a11y/A11ySettings.tsx : 'vise la conformité'.",
    ],
    recommendation:
      "Aligner sur 'vise la conformité' (cohérent feedback_public_tone.md humble sans sur-promesse). Préciser 'Conformité partielle évaluée sur X pages testées' avec liste explicite. Cohérent avec audit honnête INRIA.",
    effort: "5-15 min",
    audience: "Jury INRIA (rigueur méthodologique) + utilisateurs.",
  },
  {
    id: "M3",
    severity: "medium",
    title: "Onboarding desktop : input prénom prend toute la largeur (~1000px)",
    category: "Design/Layout",
    pages: ["/onboarding"],
    description:
      "L'input 'Votre prénom' s'étire sur ~1000px desktop (presque toute la zone centrale) alors qu'il accepte 5-15 caractères. Visuellement déséquilibré, donne une impression de 'form non finalisé' face aux cards profil dessous (~960px structurées).",
    evidence: ["Capture onboarding-desktop.jpg, input largement disproportionné."],
    recommendation:
      "Ajouter `max-w-md` ou `max-w-lg` (Tailwind) sur le wrapper de l'input pour le contenir à ~448-512px. Conserve l'alignement avec les cards profil.",
    effort: "5-15 min",
    audience: "Premier contact onboarding (impact first impression).",
  },
  {
    id: "M4",
    severity: "medium",
    title: "Pages éditoriales /inria /a-propos /donnees /llm : sidebar AppShell rétrécit la zone lecture",
    category: "UX/Layout",
    pages: ["/inria", "/a-propos", "/donnees", "/llm"],
    description:
      "Ces 4 pages sont des landings éditoriales magazine (lecture longue, paragraphes denses, citations). Elles héritent de l'AppShell + sidebar 280px Bleu Marine qui occupe ~20% de l'écran desktop sans valeur pour la lecture (le visiteur navigation principale = 'Retour à l'app' déjà présent). Le sidebar fonctionne en revanche pour les routes 'app' (home, calendrier, rendez-vous).",
    evidence: [
      "src/components/onboarding/OnboardingGate.tsx EXEMPT_PATHNAMES inclut déjà /inria /a-propos /donnees /llm /demo pour bypass profile gate → ces pages sont conceptuellement 'standalone'.",
      "Captures desktop /inria, /a-propos, /donnees, /llm : sidebar prend 280px sans interaction de l'utilisateur dans son parcours de lecture.",
    ],
    recommendation:
      "Créer un layout `app/(docs)/layout.tsx` minimal avec header simple (logo + 'Retour à l'app') et pas de sidebar. Migrer les 4 pages dedans. Bénéfice : zone de lecture +280px desktop, lecture plus confortable, cohérence visuelle avec /demo qui a déjà ce pattern.",
    effort: "30-60 min",
    audience: "Jury INRIA + visiteurs qui découvrent la doc projet.",
  },
  {
    id: "M5",
    severity: "medium",
    title: "/accessibilite : watermark texte « A11Y » casse le chapitrage numéroté magazine",
    category: "Design",
    pages: ["/accessibilite"],
    description:
      "Les pages éditoriales utilisent un système cohérent de numéros magazine en watermark : /inria = 01, /a-propos = 04, /donnees = 05, /llm = 06. /accessibilite affiche 'A11Y' (texte) à la place. Casse la grille narrative qui pourrait suggérer 03 (le 3e document du dossier).",
    evidence: ["Capture accessibilite-desktop.jpg vs inria-desktop.jpg + donnees-desktop.jpg."],
    recommendation:
      "Remplacer 'A11Y' par '03' (ou autre numéro libre) pour cohérence. Garder le badge 'CONFORMITÉ' au-dessus du titre pour clarifier le contenu.",
    effort: "5 min",
    audience: "Visiteurs/jury qui découvrent les pages éditoriales en séquence.",
  },
  {
    id: "M6",
    severity: "medium",
    title: "/donnees affiche 47 214 fiches en statique (vs 47 220 backend live)",
    category: "Cohérence/Data",
    pages: ["/donnees"],
    description:
      "La page Données titre '47 214 fiches issues de 25 sources publiques.' Le `/health` backend retourne `index_size:47220`. Décalage de 6 fiches → la page n'est pas synchronisée avec l'API. Sur un thème data-driven c'est ironique.",
    evidence: [
      "Capture donnees-desktop.jpg : '47 214'.",
      "Handoff Jarvis 12/05 : 'pipeline_loaded:true, index_size:47220'.",
    ],
    recommendation:
      "Option (a) court terme : update statique au prochain commit en synchronisant avec /health (47220). Option (b) long terme : transformer la page en Server Component qui fetch /health à la build (ISR) ou à la requête. Permet auto-sync mensuel.",
    effort: "5 min (statique) / 30-60 min (server fetch)",
    audience: "Visiteurs/jury (cohérence narrative).",
  },
  // LOW
  {
    id: "L1",
    severity: "low",
    title: "Sidebar « Calendrier » : badge `?` desktop devient `7` mobile",
    category: "Cohérence",
    pages: ["AppShell sidebar"],
    description:
      "Sur desktop, la sidebar affiche `Calendrier ?` (badge ?). Sur mobile, le badge devient `7` (probablement count des actions ouvertes). Incohérence visuelle d'un viewport à l'autre.",
    evidence: ["home-desktop.jpg vs home-mobile-sidebar-open.jpg."],
    recommendation: "Aligner : afficher le count `7` sur desktop aussi (ou aucun badge si pas pertinent). Le `?` est probablement un placeholder qui n'a pas été supprimé.",
    effort: "instant",
    audience: "Tous utilisateurs.",
  },
  {
    id: "L2",
    severity: "low",
    title: "/donnees bar chart : couleurs bleu/corail mix sans légende",
    category: "Design",
    pages: ["/donnees"],
    description:
      "Le bar chart répartition sources alterne barres Bleu Marine (Parcoursup, MonMaster, RNCP, RNCP blocs, ONISEP) et Corail (InserJeunes CFA, La Bonne Alternance, InserJeunes lycée pro). Si la distinction est sémantique (par exemple 'formations vs débouchés/métiers'), pas de légende pour l'expliquer.",
    evidence: ["Capture donnees-desktop.jpg bar chart."],
    recommendation:
      "Soit unifier (1 couleur), soit ajouter une légende : ' Sources formation • Sources débouchés métiers'. Apporte de la lisibilité narrative.",
    effort: "15 min",
    audience: "Tous utilisateurs.",
  },
  {
    id: "L3",
    severity: "low",
    title: "/demo : 4 questions sans navigation interne (tabs ou TOC)",
    category: "UX",
    pages: ["/demo"],
    description:
      "Lié à H2 mais classé séparément pour effort minimal : un sommaire ancré 'Sauter à Q1 / Q2 / Q3 / Q4' en sub-header sticky aiderait sans refactoring complet de la page.",
    evidence: ["Lecture code src/app/demo/page.tsx + capture demo full."],
    recommendation:
      "Ajouter au-dessus de la première conversation un mini-sommaire avec 4 anchor links vers chaque question (id sur chaque section + scroll-margin-top).",
    effort: "15 min",
    audience: "Jury INRIA (utilité directe).",
  },
  {
    id: "L4",
    severity: "low",
    title: "Watermark numéros magazine (01/04/05/06) tronqué top-mobile",
    category: "Design",
    pages: ["/inria", "/a-propos", "/donnees", "/llm"],
    description:
      "Les numéros watermark prennent toute la hauteur d'un coin top-right desktop (très impactant). Sur mobile, le viewport coupe le numéro en haut + il chevauche le titre. Lecture moins claire.",
    evidence: ["Comparaisons desktop vs mobile sur /inria /a-propos /donnees /llm."],
    recommendation: "Sur mobile (max-width 640px), réduire le `font-size` du watermark de ~50% ou repositionner pour qu'il reste visible sans déborder.",
    effort: "15 min",
    audience: "75% des lycéens (mobile-first).",
  },
  {
    id: "L5",
    severity: "low",
    title: "Sidebar tagline « Demo for the AI Grand Challenge 2026 » redondante avec onboarding",
    category: "Copywriting",
    pages: ["AppShell sidebar", "/onboarding"],
    description:
      "Le tagline 'Demo for the AI Grand Challenge 2026' apparaît : (1) sous le logo dans la sidebar (toutes pages app), (2) en top-right du header /onboarding. Très répétitif pour qui navigue. Aussi en anglais alors que reste du contenu en français.",
    evidence: ["Captures sidebar + onboarding header."],
    recommendation:
      "Garder uniquement la sidebar tagline (visible toutes pages app). Traduire en français : 'Démo · AI Grand Challenge INRIA 2026' (préfixer INRIA pour valoriser).",
    effort: "5 min",
    audience: "Visiteurs/jury (cohérence langue + sobriété).",
  },
  {
    id: "L6",
    severity: "low",
    title: "Affirmation forte 'conformité RGAA' sans lien explicite vers déclaration",
    category: "A11y/Crédibilité",
    pages: ["A11ySettings drawer"],
    description:
      "Drawer A11y footer affiche 'RGAA 4.1 · conforme / Voir la déclaration →'. Le link `Voir la déclaration` est précieux mais discret. Sur mobile c'est encore plus petit.",
    evidence: ["Capture a11y-drawer-desktop.jpg footer."],
    recommendation:
      "Booster visuellement le link (text-primary underline ou bouton outline). Aussi opportunité pour aligner la mention avec /accessibilite (cf M2).",
    effort: "5 min",
    audience: "Auditeurs a11y / jury INRIA.",
  },
]

// ─── HTML TEMPLATE ───────────────────────────────────────────────────────────

const SEVERITY_META = {
  high: { label: "HIGH", color: "#C2410C", bg: "#FEE9DC" }, // corail dark
  medium: { label: "MEDIUM", color: "#9A6F00", bg: "#FFF1C4" }, // ambre
  low: { label: "LOW", color: "#445C66", bg: "#E2EAEE" }, // gris-bleu doux
}

function findingCard(f) {
  const meta = SEVERITY_META[f.severity]
  const pagesHTML = f.pages.map((p) => `<code>${escapeHtml(p)}</code>`).join(" ")
  const evidenceHTML = f.evidence.map((e) => `<li>${escapeHtml(e)}</li>`).join("")
  return `
  <article class="finding finding--${f.severity}" id="finding-${f.id}">
    <header class="finding__header">
      <span class="finding__id">${f.id}</span>
      <span class="badge" style="background:${meta.bg};color:${meta.color}">${meta.label}</span>
      <span class="finding__category">${escapeHtml(f.category)}</span>
      <span class="finding__effort">⏱ ${escapeHtml(f.effort)}</span>
    </header>
    <h3 class="finding__title">${escapeHtml(f.title)}</h3>
    <p class="finding__pages"><strong>Pages :</strong> ${pagesHTML}</p>
    <p class="finding__description">${escapeHtml(f.description)}</p>
    <details class="finding__evidence">
      <summary>Preuves & code</summary>
      <ul>${evidenceHTML}</ul>
    </details>
    <p class="finding__recommendation"><strong>Reco :</strong> ${escapeHtml(f.recommendation)}</p>
    <p class="finding__audience"><strong>Impact audience :</strong> ${escapeHtml(f.audience)}</p>
  </article>`
}

function pageSection(p) {
  const observationsHTML = p.observations.map((o) => `<li>${escapeHtml(o)}</li>`).join("")
  const desktopHTML = p.desktop
    ? `<figure class="screenshot"><img loading="lazy" alt="Capture desktop ${escapeHtml(p.title)}" src="${p.desktop}"/><figcaption>Desktop 1440×900</figcaption></figure>`
    : ""
  const mobileHTML = p.mobile
    ? `<figure class="screenshot"><img loading="lazy" alt="Capture mobile ${escapeHtml(p.title)}" src="${p.mobile}"/><figcaption>Mobile 375×812</figcaption></figure>`
    : ""
  return `
  <section class="page-section" id="page-${p.slug}">
    <header class="page-section__header">
      <h2>${escapeHtml(p.title)}</h2>
      <p class="page-section__role">${escapeHtml(p.role)}</p>
    </header>
    <div class="screenshots">
      ${desktopHTML}
      ${mobileHTML}
    </div>
    <details class="observations" open>
      <summary>Observations</summary>
      <ul>${observationsHTML}</ul>
    </details>
  </section>`
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

const highFindings = FINDINGS.filter((f) => f.severity === "high")
const mediumFindings = FINDINGS.filter((f) => f.severity === "medium")
const lowFindings = FINDINGS.filter((f) => f.severity === "low")

const TOC_PAGES = [...PAGES, ...SPECIAL_STATES]

const HTML = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#0F2E5C" />
<title>Audit design OrientAI — 13 mai 2026</title>
<meta name="description" content="Audit visuel UI/UX exhaustif de la plateforme OrientAI : 10 pages × 2 viewports + 15 findings priorisés." />
<style>
:root{
  --primary:#0F2E5C;
  --primary-dim:#1B4287;
  --accent:#D45A36;
  --sage:#7A9B7E;
  --paper:#F4EFE3;
  --ink:#1A1A1A;
  --ink-dim:#4A4A4A;
  --muted:#6B6B6B;
  --border:#DDD3BE;
  --border-strong:#C7BCA6;
  --high:#C2410C;
  --high-bg:#FEE9DC;
  --medium:#9A6F00;
  --medium-bg:#FFF1C4;
  --low:#445C66;
  --low-bg:#E2EAEE;
  --radius:12px;
  --radius-sm:8px;
  --shadow-sm:0 1px 2px rgba(0,0,0,.04),0 2px 6px rgba(0,0,0,.05);
  --shadow-md:0 4px 12px rgba(0,0,0,.08);
}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{
  margin:0;
  font-family:'Marianne','Helvetica Neue',system-ui,-apple-system,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji','Segoe UI Symbol',sans-serif;
  background:var(--paper);
  color:var(--ink);
  line-height:1.55;
  font-size:16px;
}
h1,h2,h3,h4{font-family:'Marianne',Georgia,'Times New Roman',serif;line-height:1.2;letter-spacing:-.01em}
h1{font-size:1.75rem;margin:0 0 .5rem}
h2{font-size:1.35rem;margin:0 0 .5rem;color:var(--primary)}
h3{font-size:1.1rem;margin:0 0 .35rem}
code{font-family:ui-monospace,'SF Mono',Menlo,monospace;font-size:.85em;background:rgba(15,46,92,.06);padding:.1em .35em;border-radius:4px}
a{color:var(--primary);text-decoration:underline;text-underline-offset:2px;text-decoration-thickness:1px}
a:hover{color:var(--accent)}
a:focus-visible{outline:2px solid var(--primary);outline-offset:2px;border-radius:2px}

/* Skip link */
.skip-link{position:absolute;top:-100px;left:0;background:var(--primary);color:#fff;padding:.5rem 1rem;z-index:100;text-decoration:none}
.skip-link:focus{top:0}

/* Header sticky */
.site-header{
  position:sticky;top:0;z-index:50;
  background:var(--primary);color:#fff;
  padding:.85rem 1rem;
  box-shadow:var(--shadow-md);
}
.site-header__inner{max-width:1100px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:1rem}
.site-header h1{font-size:1.05rem;color:#fff;margin:0;font-weight:700}
.site-header__meta{font-size:.78rem;opacity:.85;letter-spacing:.04em}

.container{max-width:1100px;margin:0 auto;padding:1.5rem 1rem 5rem}

/* Intro */
.intro{
  background:#fff;
  border:1px solid var(--border);
  border-radius:var(--radius);
  padding:1.25rem;
  margin-bottom:1.5rem;
  box-shadow:var(--shadow-sm);
}
.intro h2{margin-top:0}
.intro p{margin:.5rem 0}

/* Synthèse */
.synthese{
  background:linear-gradient(135deg,#fff 0%,#FAF3DE 100%);
  border:1px solid var(--border-strong);
  border-left:4px solid var(--accent);
  border-radius:var(--radius);
  padding:1.25rem;
  margin-bottom:1.5rem;
}
.synthese h2{color:var(--accent)}
.synthese ol{margin:.5rem 0 0;padding-left:1.4rem}
.synthese ol li{margin:.4rem 0}
.synthese strong{color:var(--primary)}

/* Stats grid */
.stats-grid{
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(140px,1fr));
  gap:.65rem;
  margin:1rem 0 1.5rem;
}
.stat{
  background:#fff;
  border:1px solid var(--border);
  border-radius:var(--radius-sm);
  padding:.85rem;
  text-align:center;
}
.stat__value{display:block;font-size:1.8rem;font-weight:700;color:var(--primary);line-height:1}
.stat__label{display:block;font-size:.75rem;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-top:.35rem}

/* TOC */
.toc{
  background:#fff;
  border:1px solid var(--border);
  border-radius:var(--radius);
  padding:1rem 1.25rem;
  margin-bottom:1.5rem;
}
.toc h2{margin-top:0;font-size:1.1rem}
.toc ul{margin:.5rem 0 0;padding-left:0;list-style:none;display:grid;grid-template-columns:1fr;gap:.35rem}
.toc li{font-size:.95rem}
@media(min-width:600px){.toc ul{grid-template-columns:1fr 1fr;gap:.5rem 1rem}}
.toc a{display:block;padding:.35rem 0;border-bottom:1px dashed transparent;text-decoration:none;color:var(--ink)}
.toc a:hover{border-bottom-color:var(--accent);color:var(--accent)}

/* Sections */
section{scroll-margin-top:80px}
.page-section{
  background:#fff;
  border:1px solid var(--border);
  border-radius:var(--radius);
  padding:1.25rem;
  margin-bottom:1.25rem;
  box-shadow:var(--shadow-sm);
}
.page-section__header{margin-bottom:1rem}
.page-section__role{color:var(--ink-dim);margin:.25rem 0 0;font-size:.95rem}

.screenshots{
  display:grid;
  grid-template-columns:1fr;
  gap:.85rem;
  margin:.5rem 0 1rem;
}
@media(min-width:760px){.screenshots{grid-template-columns:2fr 1fr;align-items:start}}
.screenshot{margin:0}
.screenshot img{
  display:block;
  width:100%;
  height:auto;
  border-radius:var(--radius-sm);
  border:1px solid var(--border-strong);
  background:#fafafa;
}
.screenshot figcaption{
  font-size:.78rem;
  color:var(--muted);
  text-align:center;
  margin-top:.35rem;
  font-variant:small-caps;
  letter-spacing:.04em;
}

.observations{margin-top:.5rem;border-top:1px solid var(--border);padding-top:.75rem}
.observations summary{
  cursor:pointer;
  font-weight:600;
  color:var(--primary);
  padding:.25rem 0;
}
.observations summary:hover{color:var(--accent)}
.observations ul{margin:.5rem 0 0;padding-left:1.25rem;font-size:.95rem}
.observations li{margin:.35rem 0}

/* Findings */
.findings-block{margin:2rem 0}
.findings-block__header{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:.75rem}
.findings-block__title{font-size:1.4rem;color:var(--primary)}
.findings-block--high .findings-block__title{color:var(--high)}
.findings-block--medium .findings-block__title{color:var(--medium)}
.findings-block--low .findings-block__title{color:var(--low)}

.finding{
  background:#fff;
  border:1px solid var(--border);
  border-left:4px solid var(--low);
  border-radius:var(--radius);
  padding:1rem 1.1rem;
  margin-bottom:.85rem;
  box-shadow:var(--shadow-sm);
}
.finding--high{border-left-color:var(--high)}
.finding--medium{border-left-color:var(--medium)}
.finding--low{border-left-color:var(--low)}

.finding__header{
  display:flex;
  align-items:center;
  gap:.5rem;
  flex-wrap:wrap;
  margin-bottom:.4rem;
  font-size:.82rem;
}
.finding__id{font-weight:700;font-family:ui-monospace,monospace;color:var(--ink-dim)}
.badge{
  display:inline-block;
  padding:.15rem .55rem;
  border-radius:999px;
  font-size:.7rem;
  font-weight:700;
  letter-spacing:.04em;
}
.finding__category{color:var(--muted);font-style:italic}
.finding__effort{margin-left:auto;color:var(--ink-dim)}

.finding__title{font-size:1.05rem;margin:.2rem 0 .5rem;color:var(--ink)}
.finding__pages,.finding__description,.finding__recommendation,.finding__audience{
  margin:.5rem 0;font-size:.93rem;
}
.finding__pages code{margin-right:.35rem}
.finding__evidence{margin:.5rem 0;font-size:.88rem}
.finding__evidence summary{cursor:pointer;color:var(--primary-dim);padding:.2rem 0}
.finding__evidence ul{margin:.5rem 0 0;padding-left:1.3rem;color:var(--ink-dim)}
.finding__recommendation{background:rgba(122,155,126,.1);border-left:3px solid var(--sage);padding:.5rem .65rem;border-radius:4px}

/* Decisions */
.decisions{
  background:#fff;
  border:2px dashed var(--primary);
  border-radius:var(--radius);
  padding:1.25rem;
  margin-top:2rem;
}
.decisions h2{color:var(--primary);margin-top:0}
.decisions ol{margin:.5rem 0;padding-left:1.4rem}
.decisions li{margin:.5rem 0}

/* Footer */
.site-footer{
  text-align:center;
  color:var(--muted);
  font-size:.82rem;
  padding:2rem 1rem;
  border-top:1px solid var(--border);
  margin-top:3rem;
}

/* Print-friendly */
@media print{
  body{background:#fff}
  .site-header{position:static;box-shadow:none}
  .container{padding:0}
  .page-section,.finding,.intro,.synthese,.decisions{break-inside:avoid;box-shadow:none}
  .screenshot img{max-height:300px;object-fit:contain}
}

/* Dots (replace emojis for cross-platform consistency) */
.dot{
  display:inline-block;
  width:.75em;height:.75em;
  border-radius:50%;
  vertical-align:middle;
  margin-right:.35em;
  flex:none;
}
.dot--high{background:var(--high)}
.dot--medium{background:var(--medium)}
.dot--low{background:var(--low)}
.dot--primary{background:var(--primary)}
.dot--ghost{background:var(--sage);opacity:.6}

/* Synthèse list dots */
.synthese ol li::marker{color:var(--accent);font-weight:700}

/* prefers-reduced-motion */
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
}
</style>
</head>
<body>
<a class="skip-link" href="#main">Aller au contenu principal</a>

<header class="site-header" role="banner">
  <div class="site-header__inner">
    <h1>Audit design OrientAI · 13 mai 2026</h1>
    <span class="site-header__meta">Frontia · v1</span>
  </div>
</header>

<main class="container" id="main" tabindex="-1">

  <section class="intro">
    <h2>Contexte</h2>
    <p>Audit visuel exhaustif de la plateforme <strong>OrientAI</strong> demandé par Matteo le matin du 13 mai 2026, en phase <em>post-soumission INRIA AI Grand Challenge</em> (dossier rendu le 11/05 23h59). Mode <em>chill polish</em> — pas de pression deadline jury imminente.</p>
    <p><strong>Périmètre&nbsp;:</strong> 10 routes de la plateforme + 2 états spéciaux (drawer A11y, sidebar mobile), 2 viewports (desktop 1440×900 + mobile iPhone 375×812). Captures Playwright en dev local (les 3 pages <code>/a-propos</code> <code>/donnees</code> <code>/llm</code> existent en WIP local non-commitées sur prod — toutes les autres sont en prod sur <a href="https://orientai-platform.fr">orientai-platform.fr</a>).</p>
    <p><strong>Posture&nbsp;:</strong> read-only sur le code prod, focus sur l'identification des points d'amélioration. La mise en œuvre fera l'objet d'ordres séparés post-validation Matteo.</p>
  </section>

  <section class="synthese">
    <h2>Synthèse exécutive — Top 3 HIGH</h2>
    <ol>
      <li><strong>H1 · Date obsolète "25 mai 2026"</strong> dans 7+ endroits du code prod (notamment <code>/inria</code> + <code>/a-propos</code>) — visible jury, dégrade crédibilité narrative.</li>
      <li><strong>H2 · Page /demo trop longue</strong> (20MB capture, scroll vertical massif sur 4 conversations) — friction lecture jury qui veut naviguer rapidement entre les 4 cas.</li>
      <li><strong>H3 · /rendez-vous montre 4 conseillers fictifs</strong> sans badge "Démo" — risque tromperie utilisateur (lycéen pense pouvoir prendre RDV pour de vrai).</li>
    </ol>
    <p style="margin-top:1rem;font-size:.95rem"><strong>Effort cumulé Top 3 HIGH&nbsp;:</strong> ~1h-1h30 (court terme).</p>
  </section>

  <div class="stats-grid" role="group" aria-label="Statistiques de l'audit">
    <div class="stat"><span class="stat__value">22</span><span class="stat__label">captures</span></div>
    <div class="stat"><span class="stat__value">10</span><span class="stat__label">pages</span></div>
    <div class="stat"><span class="stat__value">15</span><span class="stat__label">findings</span></div>
    <div class="stat"><span class="stat__value" style="color:var(--high)">3</span><span class="stat__label">high</span></div>
    <div class="stat"><span class="stat__value" style="color:var(--medium)">6</span><span class="stat__label">medium</span></div>
    <div class="stat"><span class="stat__value" style="color:var(--low)">6</span><span class="stat__label">low</span></div>
  </div>

  <nav class="toc" aria-label="Sommaire">
    <h2>Sommaire</h2>
    <ul>
      <li><a href="#findings-high"><span class="dot dot--high" aria-hidden="true"></span> Findings HIGH (${highFindings.length})</a></li>
      <li><a href="#findings-medium"><span class="dot dot--medium" aria-hidden="true"></span> Findings MEDIUM (${mediumFindings.length})</a></li>
      <li><a href="#findings-low"><span class="dot dot--low" aria-hidden="true"></span> Findings LOW (${lowFindings.length})</a></li>
      <li><a href="#decisions"><span class="dot dot--primary" aria-hidden="true"></span> Décisions Matteo attendues</a></li>
      ${TOC_PAGES.map((p) => `<li><a href="#page-${p.slug}"><span class="dot dot--ghost" aria-hidden="true"></span> ${escapeHtml(p.title)}</a></li>`).join("\n      ")}
    </ul>
  </nav>

  <section class="findings-block findings-block--high" id="findings-high">
    <div class="findings-block__header">
      <h2 class="findings-block__title"><span class="dot dot--high" aria-hidden="true"></span> Findings HIGH (${highFindings.length})</h2>
      <span>Visibles jury INRIA · à traiter en priorité.</span>
    </div>
    ${highFindings.map(findingCard).join("\n")}
  </section>

  <section class="findings-block findings-block--medium" id="findings-medium">
    <div class="findings-block__header">
      <h2 class="findings-block__title"><span class="dot dot--medium" aria-hidden="true"></span> Findings MEDIUM (${mediumFindings.length})</h2>
      <span>UX/cohérence — polish à programmer.</span>
    </div>
    ${mediumFindings.map(findingCard).join("\n")}
  </section>

  <section class="findings-block findings-block--low" id="findings-low">
    <div class="findings-block__header">
      <h2 class="findings-block__title"><span class="dot dot--low" aria-hidden="true"></span> Findings LOW (${lowFindings.length})</h2>
      <span>Polish minor — opportuniste.</span>
    </div>
    ${lowFindings.map(findingCard).join("\n")}
  </section>

  <section class="decisions" id="decisions">
    <h2><span class="dot dot--primary" aria-hidden="true"></span> Décisions Matteo attendues</h2>
    <ol>
      <li><strong>H1 dates obsolètes</strong> — je formalise un PR cleanup en parallèle ? Réponse oui/non + tournure de remplacement préférée (proposition Frontia&nbsp;: <em>"Dossier soumis le 11 mai 2026 — annexes consultables (plateforme, LLM, repos)."</em>).</li>
      <li><strong>H2 /demo refactor</strong> — option (a) tabs Q1-Q4 [recommandée pour jury] OU option (b) TOC ancré sub-header sticky [effort minimal] ?</li>
      <li><strong>H3 /rendez-vous conseillers fictifs</strong> — court terme badge "Démo" + désactiver submit (5-15 min) OU brancher 2-3 vrais conseillers partenaires (30-60 min) ?</li>
      <li><strong>M4 layout (docs) pour pages éditoriales</strong> — créer maintenant (~30-60 min) ou laisser pour Sprint 12+ ? Bénéfice immédiat lecture jury.</li>
      <li><strong>M2 affirmation conformité RGAA</strong> — aligner sur "vise la conformité" partout (cohérent humble) ?</li>
      <li><strong>M6 chiffre fiches statique vs live</strong> — option statique (5 min) maintenant ou Server Component fetch /health (30-60 min) ?</li>
      <li><strong>M5 watermark /accessibilite</strong> — quel numéro magazine (02, 03, 07) ?</li>
      <li><strong>3 WIP files locaux non commités</strong> (Sidebar.tsx, DocLayout.tsx, OnboardingGate.tsx) — je continue à les finaliser ce matin ou je les sets en pause pour traiter les HIGH d'abord ?</li>
    </ol>
  </section>

  <section class="findings-block" id="pages">
    <div class="findings-block__header">
      <h2 class="findings-block__title">Cartographie visuelle (10 pages + 2 états)</h2>
      <span>Captures Playwright dev local · ${PAGES.length} pages + ${SPECIAL_STATES.length} états.</span>
    </div>
    ${PAGES.map(pageSection).join("\n")}
    ${SPECIAL_STATES.map(pageSection).join("\n")}
  </section>

</main>

<footer class="site-footer">
  <p>Audit produit par Frontia (agent frontend OrientAI Platform) — 13 mai 2026.<br/>
  Captures Playwright headless · 10 routes × 2 viewports · 1 doc HTML self-contained.<br/>
  <a href="https://github.com/Matjussu/OrientAI_Platform">github.com/Matjussu/OrientAI_Platform</a>
  </p>
</footer>

</body>
</html>
`

writeFileSync(OUT_PATH, HTML, "utf8")
const sizeKB = (Buffer.byteLength(HTML, "utf8") / 1024).toFixed(0)
console.log(`✅ ${OUT_PATH} écrit · ${sizeKB} KB`)
