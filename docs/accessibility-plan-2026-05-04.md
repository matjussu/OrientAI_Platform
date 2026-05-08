# Plan accessibilité OrientAI Platform — Audit & Roadmap fixes

**Date d'audit** : 2026-05-04
**Auditeur** : Frontia (audit codebase + agent Explore en parallèle)
**Périmètre** : `/src` (routes, composants, hooks, tests)
**Référentiel cible** : RGAA 4.1 niveau 1 natif (obligatoire) + niveau 2 actionnable (FALC, dyslexie, TTS, contrôle du flux)
**Contexte** : préparation démo INRIA AI Grand Challenge, livrable 25/05/2026 (J-21 au moment d'audit)

---

## Score global honnête : **6.8 / 10**

**Ce qui est solide** : RGAA niveau 1 natif (sémantique HTML5 stricte, skip-link fonctionnel, contrastes oklch documentés AA/AAA dans `globals.css`, `prefers-reduced-motion` respecté récursivement, lang="fr", focus-visible custom).

**Ce qui pose problème** : RGAA niveau 2 « actionnable » est revendiqué prématurément côté `/inria` page alors que la couverture réelle est ~50% (TTS + contrôle flux livrés, dyslexie et FALC encore en chantier). Couverture axe-core des composants à 11% (4/37). 2 violations critiques RGAA niveau 1 non corrigées.

**Verdict 100% accessible ?** **Non, partiellement.** Cible réaliste après application du plan : 8.5/10.

---

## 1. État du RGAA niveau 1 (natif obligatoire)

### Ce qui est conforme

| Item | Status | Localisation |
|---|---|---|
| Skip-link "Aller au contenu principal" | ✅ | `src/app/layout.tsx:43-48` raccordé `<main id="main" tabIndex={-1}>` |
| Sémantique HTML5 stricte | ✅ | `<header>`, `<nav>`, `<aside>`, `<main>`, `<article>`, `<section>` partout |
| Hiérarchie h1→h6 | ✅ | Un h1 par page, escalade logique |
| `lang="fr"` sur `<html>` | ✅ | `src/app/layout.tsx:39` |
| Contrastes documentés AA/AAA | ✅ | `src/app/globals.css:57-63` foreground 14.5:1 (AAA), primary 9.7:1 (AAA), muted-foreground 5.6:1 (AA) |
| `prefers-reduced-motion: reduce` | ✅ | `globals.css:352-362` désactive `*::before` `*::after` à 0.001ms |
| Pas de `<div onClick>` (vraie sémantique button) | ✅ | Audité, partout `<button>` ou `<a>` |
| Marianne self-hosted (lisibilité) | ✅ | `src/app/layout.tsx:6-15` woff2 Etalab 2.0 |
| Touch targets ≥ 44px | ✅ | MessageInput submit `min-h-11`, Sidebar CTA `size="lg"` |
| `useId()` React 19 SSR-safe | ✅ | MessageInput, A11ySettings — pas de hydration mismatch |

### Ce qui n'est pas conforme (ou douteux)

#### 🔴 P0 — Bloquant démo INRIA (3 items)

**P0-1. MessageInput : label masqué `sr-only` au lieu d'`aria-label`**
- Fichier : `src/components/chat/MessageInput.tsx:249-251`
- Problème : `<label htmlFor={fieldId} className="sr-only">Ta question d'orientation</label>` — le label existe DOM mais sr-only. Certains lecteurs d'écran (notamment iOS VoiceOver auto-fill) ignorent les labels masqués pour le formulaire context. Spec RGAA 11.1.1 demande label visible OU `aria-label` direct.
- Impact : lycéen sur Chromebook avec lecteur d'écran → champ ignoré.
- Fix : remplacer par `aria-label="Ta question d'orientation"` directement sur le `<Textarea>`. OU rendre le label visible avec `not-sr-only` au-dessus du textarea.
- ETA : 30 min

**P0-2. Conversation `aria-live` sans `aria-atomic`**
- Fichier : `src/components/chat/Conversation.tsx:39-43`
- Problème : `<section aria-live="polite">` reçoit chaque nouveau `<motion.article>` mais sans `aria-atomic="true"`, le lecteur annonce fragmenté (texte → sources → warning = 3 annonces séparées au lieu d'1 bloc cohérent).
- Impact : screen reader user perd le contexte, confusion.
- Fix : ajouter `aria-atomic="true"` sur la section OU wrapper chaque `<Message>` dans un container avec `aria-atomic="true"`.
- ETA : 15 min

**P0-3. Pas de CI gate axe-core**
- Fichier : tous les `*.test.tsx` qui font `expect(results).toHaveNoViolations()`
- Problème : 4 tests axe-core existent mais aucune baseline JSON, aucun report, aucune CI strict gate. Régression silencieuse possible (un nouveau composant peut introduire violations sans qu'on s'en rende compte).
- Impact : on perd la garantie a11y au fur et à mesure des sprints.
- Fix : ajouter un script `test:a11y` qui produit un rapport JSON axe et fail si violation. Ajouter aussi à un pre-commit hook ou GitHub Action.
- ETA : 45 min

**Total P0 : ~1h30**

---

## 2. Niveau 1 — Issues majeures (P1)

#### 🟠 P1-1. SourceTag chips sans `aria-label`
- Fichier : `src/components/chat/SourceTag.tsx`
- Problème : le bouton n'a pas d'aria-label. Lecteur dit "[1]" + "ONISEP — Bac littéraire" séparément. Devrait être "Voir source ONISEP — Bac littéraire, fiabilité 91%".
- Fix : `aria-label={\`Voir source : ${source.fiche_nom}, fiabilité ${scorePct}%\`}` sur le button trigger.
- ETA : 15 min

#### 🟠 P1-2. EmptyState suggestion chips sans `aria-label`
- Fichier : `src/components/chat/EmptyState.tsx:104-110`
- Problème : `<button onClick={onSelectSuggestion(suggestion.text)}>` avec un Badge dedans contenant la question — mais le button lui-même n'a pas d'aria-label. Lecteur lit "button" puis le contenu Badge. Pas critique mais peut être amélioré.
- Fix : `aria-label={\`Pré-remplir avec : ${suggestion.text}\`}` sur le button.
- ETA : 10 min

#### 🟠 P1-3. MessageInput erreur sans `aria-describedby` lié
- Fichier : `src/components/chat/MessageInput.tsx:266`
- Problème : `aria-invalid={showInvalid}` est posé quand `value.length > 0 && !isValid`, mais aucun `<span id="error">` n'est lié via `aria-describedby` pour expliquer l'erreur. Le lecteur dit "champ invalide" sans raison.
- Fix : créer `<span id={errorId} role="alert">Ta question doit faire au moins 3 caractères.</span>` conditionnel, et l'inclure dans `aria-describedby={cn(showCounter && counterId, showInvalid && errorId)}`.
- ETA : 20 min

#### 🟠 P1-4. Sheet focus trap non testé
- Fichier : `src/components/ui/sheet.tsx` + `src/components/app-shell/SidebarMobile.tsx` + `src/components/a11y/A11ySettings.tsx`
- Problème : `@base-ui/react/dialog` (Sheet primitive) gère normalement le focus trap (Tab cycle + Escape close), mais aucun test ne le valide. Régression possible si on upgrade base-ui.
- Fix : ajouter test Playwright e2e qui ouvre le drawer, fait Tab plusieurs fois, vérifie que le focus reste dans le drawer, puis Escape ferme.
- ETA : 1h (incluant install Playwright si pas déjà setup en e2e)

#### 🟠 P1-5. Couverture axe-core trop faible (11%)
- État actuel : 4/37 composants testés (MessageInput, EmptyState, Message, FaithfulnessWarning)
- Manquent : AppShell, Sidebar, SidebarMobile, TopBar, Conversation, ConversationList, ConversationItem, ThinkingLoader, SourceTag, TTSButton, A11ySettings, DocLayout, DemoMessage + 3 pages
- Fix : ajouter `<Component />.test.tsx` axe-core sur chaque composant critique.
- ETA : 3-4h (~10 composants)

**Total P1 : ~5h**

---

## 3. Niveau 1 — Issues mineures (P2)

#### 🟡 P2-1. Links focus-visible avec underline seul
- Fichiers : `src/app/inria/page.tsx`, `src/app/sources/page.tsx`, `src/app/methodologie/page.tsx`, `src/app/demo/page.tsx`, footer page d'accueil
- Problème : nombreux `<Link>` avec `focus-visible:underline` mais sans `ring`. Sur certains backgrounds (texte muted-foreground sur fond white), l'underline seul peut avoir contraste insuffisant.
- Fix : ajouter `focus-visible:ring-2 focus-visible:ring-accent/40` global sur les liens dans `globals.css` ou wrapper.
- ETA : 30 min

#### 🟡 P2-2. SidebarMobile tests absents
- Fichier : à créer `src/components/app-shell/SidebarMobile.test.tsx`
- Problème : 0 test sur le drawer mobile. Risque régression keyboard/focus.
- Fix : test Playwright ou unit (selon faisabilité base-ui).
- ETA : 1h30

#### 🟡 P2-3. Contraste amber FALC non documenté
- Fichier : `src/app/globals.css:181-217` cascade `.a11y-falc`
- Problème : la classe utilise des tons amber qu'on suppose AA mais pas de mesure documentée comme pour la palette principale.
- Fix : mesurer + ajouter commentaire CSS comme pour la palette Bleu Marine.
- ETA : 15 min

**Total P2 : ~2h15**

---

## 4. RGAA niveau 2 actionnable — État réel par feature

| Feature | Statut code | Statut UX | Statut backend | Verdict |
|---|---|---|---|---|
| **Mode dyslexie** | ✅ CSS letter-spacing/line-height (`globals.css:167-176`) | ⚠️ Pas de police OpenDyslexic chargée | ❌ N/A | **Phase 1 préfiguré** — police Sprint 13 |
| **FALC** | ✅ CSS typo +7.5% / spacing / touch 48px (`globals.css:181-217`) | ✅ Visuel actif quand toggle | ❌ Reformulation `/ask/falc` non implémenté | **Phase 1 visuel** — backend Sprint 14 |
| **Synthèse vocale (TTS)** | ✅ `useTextToSpeech` + `TTSButton` live | ✅ Fonctionne quand `prefs.voiceOutput===true` | N/A (Web Speech Synthesis natif) | **Live** ✅ |
| **Contrôle du flux (typewriter)** | ✅ `streamingDisabled` propage à `Message`/`useTypewriter` | ✅ Désactive l'effet | N/A (client-side) | **Live** ✅ |

**Vrai score niveau 2** : 50% live (TTS + contrôle flux) + 50% Phase 1 préfiguré (dyslexie + FALC).

### Reformulation claim narratif `/inria`

**Avant (`src/app/inria/page.tsx:21`) :**
> « Accessibilité totale : RGAA 4.1 niveau 1 natif + niveau 2 actionnable (FALC, dyslexie, synthèse vocale, contrôle du flux). »

**Après (proposition rigoureuse) :**
> « Accessibilité totale : RGAA 4.1 niveau 1 natif + niveau 2 en chantier — synthèse vocale et contrôle du flux livrés ; mode FALC visuel actif (reformulation backend Sprint 14) ; mode dyslexie en préfiguration (police OpenDyslexic Sprint 13). »

Bénéfice : crédibilité jury INRIA renforcée + pas de risque de fausse promesse à l'audit.

---

## 5. Couverture des tests automatisés

| Outil | Status | Coverage estimée | Gap |
|---|---|---|---|
| **vitest-axe sur composants** | ✅ Intégré | 4/37 (~11%) | 33 composants sans scan axe |
| **Baseline / regression** | ❌ Absent | 0% | Pas de historique violations, no CI gate |
| **Keyboard navigation E2E** | ❌ Absent | 0% | Aucun Playwright pour Tab/Escape/arrows |
| **Contraste audit auto** | ❌ Spot-check manuel | ~50% | Palette principale OK, amber FALC à mesurer |
| **Screen reader test** | ❌ Aucun | 0% | Pas de test VoiceOver / NVDA documenté |
| **Form a11y end-to-end** | ⚠️ Partiel | ~30% | Labels + invalid testés, error messages non |

**Verdict** : couverture axe-core insuffisante pour revendiquer un score certifiable. Recommandation : passer à 60%+ avant démo INRIA + ajouter CI gate stricte.

---

## 6. Plan d'exécution recommandé

### Sprint 12 S1 fin (cette semaine)

| # | Tâche | Effort | Priorité |
|---|---|---|---|
| 1 | Fix P0-1 MessageInput label aria-label | 30 min | 🔴 |
| 2 | Fix P0-2 Conversation aria-atomic | 15 min | 🔴 |
| 3 | Fix P0-3 CI gate axe-core (script + GH Action) | 45 min | 🔴 |
| 4 | Fix P1-1+P1-2 aria-labels SourceTag + EmptyState chips | 25 min | 🟠 |
| 5 | Fix P1-3 MessageInput error aria-describedby | 20 min | 🟠 |
| 6 | Fix P1-5 axe coverage extension (~10 composants) | 3-4h | 🟠 |
| 7 | Reformulation claim `/inria` page | 10 min | 🔴 |

**Total bloc S1 : ~6h** — peut être livré en une journée focused.

### Sprint 12 S2

| # | Tâche | Effort | Priorité |
|---|---|---|---|
| 8 | Fix P1-4 Sheet focus trap test Playwright | 1h | 🟠 |
| 9 | Fix P2-1 links focus-visible ring uniformisé | 30 min | 🟡 |
| 10 | Fix P2-2 SidebarMobile tests | 1h30 | 🟡 |
| 11 | Fix P2-3 amber FALC contraste documenté | 15 min | 🟡 |

**Total bloc S2 : ~3h15**

### Sprint 13

| # | Tâche | Effort | Priorité |
|---|---|---|---|
| 12 | Mode dyslexie : ajout police OpenDyslexic via @font-face conditionnel | 2h | 🟢 |
| 13 | Audit screen reader VoiceOver/NVDA manuel + corrections | 3h | 🟢 |
| 14 | Lighthouse audit + perf optim (bundle a11y impact) | 2h | 🟢 |

**Total bloc S13 : ~7h**

### Sprint 14

| # | Tâche | Effort | Priorité |
|---|---|---|---|
| 15 | FALC Phase 2 : branchement endpoint Claudette `/ask/falc` | 30 min | 🟢 |
| 16 | Tests utilisateurs handicap cognitif FALC (recrutement difficile) | hors-périmètre Frontia | 🟢 |

---

## 7. Estimation cumulée et cible

| Bloc | Effort | Score visé après |
|---|---|---|
| **Aujourd'hui** | baseline | **6.8/10** |
| Bloc S1 (P0+P1) | ~6h | **8.0/10** |
| Bloc S2 (P1+P2) | ~3h15 | **8.5/10** |
| Bloc S13 (niveau 2 dyslexie + audit screen reader) | ~7h | **9.0/10** |
| Bloc S14 (FALC backend) | ~30 min | **9.2/10** |

**100% n'existe pas**. La cible réaliste pour un dossier INRIA crédible est **9.0+/10** avec couverture axe-core ≥ 60%, RGAA niveau 1 sans violations, niveau 2 actionnable réellement actif sur 3 features (dyslexie + TTS + contrôle flux), niveau 2 FALC visuel + backend ship Sprint 14.

---

## 8. Notes pour Matteo

- **Ne pas revendiquer 100% accessible publiquement.** Pour le jury INRIA c'est même un bonus crédibilité de dire "voici exactement où on en est, voici ce qu'on a livré, voici ce qui arrive".
- Les fixes P0+P1 (~6h) sont le minimum acceptable avant la démo. Ils sont tous purement frontend, pas de dépendance backend Claudette.
- L'audit screen reader manuel (VoiceOver Mac + NVDA Windows) doit idéalement être fait par toi ou un utilisateur réel — pas par moi (je suis CLI). Si possible avant 25/05.
- La couverture axe-core à 60%+ est ce qui permet de dire dans le dossier "tests automatisés a11y intégrés en CI" sans mentir.

---

*Plan rédigé par Frontia 2026-05-04 après audit complet codebase + agent Explore second avis. À reprendre avec Matteo selon priorités Sprint 12 (cf decisions log).*
