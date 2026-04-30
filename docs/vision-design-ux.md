# OrientAI — Vision, Identité Visuelle & UX

Document de référence pour le développement de la plateforme **OrientAI**, écosystème d'orientation augmenté par l'IA destiné aux étudiants français (Bac à Bac+7).

**Soumission INRIA AI Grand Challenge — livrable 25/05/2026 (J-25 au moment de rédaction).**

---

## 1. Vision du projet

- **Objectif** : Réduire l'anxiété liée à l'orientation en offrant un accompagnement personnalisé, rigoureux et profondément humain.
- **Cibles principales MVP** : Lycéens (terminales) + étudiants du supérieur (bac+1 à bac+7).
- **Cibles secondaires (post-MVP)** : Parents, institutions (Ministère, OCDE, INRIA jury).
- **Proposition de valeur** : Une interface conversationnelle qui ne se contente pas de répondre, mais qui accompagne l'utilisateur dans sa décision avec rigueur factuelle et accessibilité maximale.

---

## 2. Identité visuelle & UX

### Atmosphère

Institutionnelle, rassurante, moderne et épurée. Différenciation forte vs ChatGPT/MistralChat (UX généraliste, fond blanc neutre) → angle institutionnel français assumé.

### Palette de couleurs

| Rôle | Couleur | Usage |
|---|---|---|
| **Primaire** | Bleu Marine profond | Sérieux institutionnel, headers, navigation |
| **Secondaire** | Vert Sauge | Croissance, apaisement, accents informatifs |
| **Accent CTA** | Corail OU Jaune Moutarde | Appels à l'action (boutons primaires, badges) |

**À implémenter** : tokens CSS variables `--primary` `--secondary` `--accent` dans `app/globals.css` (cohérent shadcn/ui CSS variables pattern). Mode dark à prévoir Sprint 12+.

### Typographie

**Marianne** (police officielle État français) — choix actée pour cohérence rigueur INRIA + différenciation immédiate vs LLM grand public.

À installer via Google Fonts ou self-hosted (recommandé self-hosted pour performance + pas de tracking Google).

```typescript
// app/layout.tsx
import localFont from 'next/font/local'

const marianne = localFont({
  src: [
    { path: './fonts/Marianne-Regular.woff2', weight: '400' },
    { path: './fonts/Marianne-Medium.woff2', weight: '500' },
    { path: './fonts/Marianne-Bold.woff2', weight: '700' },
  ],
  variable: '--font-marianne',
})
```

### Principes de design

- **"Vider l'écran"** pour réduire la charge mentale des lycéens anxieux
- **Cartes (Cards)** comme composant structurel principal (shadcn/ui Card)
- **Espaces blancs généreux** (whitespace = respiration cognitive)
- **Mobile-first** non négociable (375x667 testé en premier, 75% du trafic lycéens)
- **Progressive disclosure** : aligné avec backend Sprint 11 P0 directive 3 (formats adaptatifs Mistral)

---

## 3. Architecture de marque

| Niveau | Nom | Positionnement |
|---|---|---|
| **Plateforme** | OrientAI | La marque de confiance |
| **Moteur IA** | OrientAI (single naming MVP) | Le cerveau technologique |

**Slogan** : *"L'humain au centre, la technologie comme boussole."*

Naming dual (Ariane 1.0 / Cassini 1.0) reporté Sprint 12+ si pertinent post-INRIA.

---

## 4. ⚠️ Phasage MVP démo INRIA vs Vision long terme

### MVP démo INRIA (J-25, livrable 25/05/2026) — scope strict

**Frontia doit livrer** :

#### A. L'Explorateur (Pilier IA principal)
- Interface conversationnelle chat OrientAI (Mistral medium + 55 606 fiches RAG)
- Affichage texte markdown structuré (TL;DR + 3 plans + pièges + question)
- **Citations sources cliquables** vers fiches Parcoursup/ONISEP/RNCP/APEC retrieved (atout INRIA traçabilité)
- Warning UX si `faithfulness_score < 0.30` (judge Item 3)
- Buffer mémoire short-term multi-tour (Item 2 backend déjà installé)
- **Pas de génération widgets visuels dynamiques** (Timeline, Radar, Météo) → reportés Sprint 12+

#### B. Identité visuelle & UX complète
- Palette Bleu Marine + Vert Sauge + Corail/Moutarde
- Typographie Marianne self-hosted
- Atmosphère institutionnelle (cards + espaces blancs + vider écran)
- Mobile-first responsive (75% lycéens mobile)

#### C. Accessibilité RGAA 4.1 (atout différenciateur INRIA)

**Niveau 1 — Natif (invisible, obligatoire) :**
- [ ] Navigation complète au clavier (Tab/Shift+Tab/Enter/Escape)
- [ ] Sémantique HTML5 stricte (pas `<div onClick>`, vrais `<button>`/`<nav>`/`<main>`)
- [ ] Contrastes certifiés AA/AAA (4.5:1 texte, 3:1 UI)
- [ ] Test axe-core green sur chaque page

**Niveau 2 — Actionnable (widget dédié, différenciateur INRIA) :**
- [ ] **Mode FALC** (Facile À Lire et à Comprendre) — simplification sémantique des réponses (nécessite endpoint backend OrientIA dédié, à coordonner avec Claudette via Jarvis)
- [ ] **Option Dyslexie** — police OpenDyslexic + augmentation espacements (toggle Frontia uniquement)
- [ ] **Synthèse vocale** — bouton d'écoute via Web Speech API sur chaque bloc réponse (Frontia uniquement)
- [ ] **Contrôle du flux** — désactiver effet "machine à écrire" du streaming (affichage instantané pour lecteurs d'écran)

#### D. Protections privacy
- Guest-mode-only (pas de compte requis MVP)
- Pas de tracking analytics tiers (Google Analytics, Mixpanel, etc. INTERDITS)
- RGPD strict : aucune donnée stockée côté serveur sans consentement explicite
- Logging anonyme (hash question + latency, pas l'identité utilisateur)

### Vision long terme (Sprint 12+ post-INRIA)

**Pilier A — L'Explorateur étendu** :
- Génération de widgets visuels par l'IA (tool use Mistral function calling) :
  - Timeline dynamique du parcours d'études
  - Radar des compétences (profil utilisateur vs requis métier)
  - Météo des secteurs (indicateurs employabilité simplifiés)

**Pilier B — Centre de Ressources** :
- Podcasts, vidéos métiers, fiches techniques vérifiées
- IA comme curateur de contenu
- Nécessite : élargissement corpus 55 606 fiches actuelles + intégration médias

**Pilier C — Connexion humaine & mentorat** :
- Validation par expert : RDV intégrés avec PsyEN reconnus par l'État
- Ambassadeurs : étudiants en poste / formation
- Nécessite : intégrations externes (annuaire PsyEN, plateforme RDV, base ambassadeurs)

**Pilier D — Boîte à outils (Action)** :
- Tableau de bord suivi Parcoursup / MonMaster
- Générateur lettres motivation assisté
- Historique recherches "Le Sac à Dos"
- Nécessite : APIs Parcoursup/MonMaster (pas publiques) + intégrations diverses

---

## 5. Critères de réussite (Concours INRIA)

1. **Excellence technique** : précision du modèle spécialisé OrientIA (anti-hallucination via Sprint 11 P0/P1.1, judge Faithfulness Item 3, traçabilité sources)
2. **Accessibilité totale** : RGAA 4.1 natif + 4 features actionnables (FALC, dyslexie, synthèse vocale, contrôle flux) — différenciateur **majeur** vs autres soumissions
3. **Partenariat institutionnel** : facilité de connexion avec services État (typo Marianne + atmosphère institutionnelle + slogan "humain au centre" = signaux subtils mais lisibles par jury INRIA)

---

## 6. Notes pour Frontia

- **Palette + typo Marianne** : à implémenter dès Sous-étape 5 (composant QuestionInput + home placeholder doivent les utiliser, pas de placeholder neutre)
- **Style shadcn "neutral"** validé Sous-étape 3 → adapter avec CSS variables custom Bleu Marine/Vert Sauge en Sous-étape 5 (pas de ré-init shadcn)
- **Mode FALC** : nécessite coordination Claudette via Jarvis pour endpoint backend OrientIA dédié — à dispatcher Sprint 12 (post-MVP), pas dans Phase 1 onboarding actuelle
- **Synthèse vocale + dyslexie + contrôle flux** : Frontia 100% autonome côté implémentation, à intégrer Sprint 12 post-merge MVP

**Update CLAUDE.md Frontia** : sections "A11y standard" et "Stack technique" mises à jour avec ces décisions.

---

*Document créé le 2026-04-30 par Jarvis sur instruction Matteo (validation finale 23:50 CEST). Phasing MVP/Vision décidé pour respecter deadline INRIA J-25 sans surcharger Frontia Phase Junior.*
