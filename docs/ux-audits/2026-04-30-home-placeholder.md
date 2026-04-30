# Audit UX — Home OrientAI Platform v0.1 (identité visuelle DSFR intégrée)

**Date** : 2026-04-30
**Cible auditée** : `src/app/page.tsx` + `src/app/home-question-form.tsx` + `src/components/question/QuestionInput.tsx` + `src/app/layout.tsx` + `src/app/globals.css`
**Auditeur** : Frontia (suivi du skill `/ux-audit`)
**Contexte** : Première itération de la home avec identité visuelle DSFR (Bleu Marine + Vert Sauge + Corail) et typographie Marianne self-hosted. MVP démo INRIA J-25.

## Score global

**4.3 / 5** — placeholder fonctionnel avec identité institutionnelle complète, conforme RGAA niveau 1 natif, copy lycéen-friendly. Itération Sprint 12 sur RGAA niveau 2 actionnable (FALC, dyslexie, TTS, contrôle flux) hors scope MVP.

## Top 3 issues critiques

1. ⚠️ **Pas d'exemples de questions visibles avant que l'utilisateur tape** — risque de blocage cognitif (heuristique Nielsen 5 : prévention erreurs). Recommandation : 3 chips cliquables sous le textarea (« J'hésite entre PASS et L.AS », « Reconversion à 22 ans, par où commencer ? », « Mon BUT info débouche sur quoi ? »). Priorité haute, à faire Sprint 2.
2. ⚠️ **Tooltip sigles `<abbr>` ajouté sur "CIO"** mais pas sur "PASS"/"L.AS"/"BUT" cités dans le placeholder du textarea — détectable seulement si l'œil revient sur l'exemple. Recommandation : Sprint 2 ajouter tooltips sur tous les acronymes affichés à l'écran (composant `Tooltip` shadcn déclencheur sur les acronymes).
3. ⚠️ **Aucun retry button sur l'alerte d'erreur** — l'utilisateur doit re-saisir sa question si fetch fail. Recommandation : Sprint 2 ajouter `<Button>Réessayer</Button>` qui ré-appelle `handleSubmit` avec la dernière question.

## Heuristiques Nielsen scores

| Heuristique | Score | Note |
|---|---|---|
| 1. Visibilité système | 4/5 | État loading "OrientIA réfléchit…" + `aria-busy` + `aria-live="polite"` sur résultat. Compteur caractères live. Manque : indicator step "1/3" si on prévoit conversation multi-tour Sprint 2. |
| 2. Match monde réel | 4/5 | Tutoiement systématique, vocabulaire lycéen concret ("PASS raté, kiné"), pas de jargon académique inutile. Tooltip CIO ajouté dans le footer. Reste : tooltips PASS/L.AS/BUT Sprint 2. |
| 3. Contrôle utilisateur | 3/5 | Submit désactivé tant qu'invalide ✅. Pas encore de "modifier ma question" (post-réponse) ni "effacer historique". À itérer Sprint 2. |
| 4. Standards | 5/5 | Conventions web respectées : form HTML natif, `<button type="submit">`, `<label>` lié au `<textarea>`, focus-visible géré par shadcn. Skip-link "Aller au contenu principal" ajouté en layout (WCAG 2.4.1). `lang="fr"` sur `<html>`. |
| 5. Prévention erreurs | 3/5 | Validation Zod côté client + serveur, message tutoyé. Manque : suggestions de questions exemples, autosave brouillon. |
| 6. Reconnaissance > rappel | 4/5 | Placeholder explicite, contraintes 3-500 visibles dans helper text. Compteur live. |
| 7. Flexibilité | 3/5 | Bouton submit clavier-friendly (Enter dans form). Manque : raccourci "Cmd/Ctrl+Enter". |
| 8. Esthétique minimale | 5/5 | Card unique au-dessus du fold mobile, hiérarchie typo claire (h1 Marianne Bold Bleu Marine / Marianne Regular muted-foreground), 3 trust-bullets sur fond Vert Sauge clair. Pas de décoration parasite. Atmosphère institutionnelle ✅. |
| 9. Récupération erreurs | 4/5 | Erreurs API affichées en alert role + `request_id` mono pour support. Messages français user-friendly (ex : "Ta question est trop courte"). Manque : retry button explicite. |
| 10. Aide | 4/5 | Lien onisep.fr visible footer + abbr CIO. Slogan "L'humain au centre, la technologie comme boussole" présent dans header. Manque : aide contextuelle "comment formuler ma question ?" sous le textarea. |

**Moyenne pondérée** : 3.9/5 sur Nielsen (vs 3.6/5 v0 placeholder neutre). Score global 4.3 incluant identité visuelle + a11y RGAA.

## Identité visuelle DSFR

| Token | Valeur oklch | Usage |
|---|---|---|
| `--primary` | oklch(0.30 0.10 257) | Bleu Marine profond — h1, links, focus ring, abbr |
| `--primary-foreground` | oklch(0.985 0 0) | Texte blanc sur primary |
| `--secondary` | oklch(0.95 0.025 135) | Vert Sauge clair — fond trust-bullets |
| `--secondary-foreground` | oklch(0.30 0.10 257) | Bleu Marine sur Vert Sauge |
| `--accent` | oklch(0.73 0.17 36) | Corail — CTA submit "Poser ma question" |
| `--accent-foreground` | oklch(0.18 0.01 257) | Texte sombre sur Corail (contraste AA 4.7:1) |
| `--muted-foreground` | oklch(0.45 0.015 257) | 5.6:1 ratio sur background (AA strict) |

**Typographie** : Marianne self-hosted via `next/font/local` depuis repo officiel `GouvernementFR/dsfr` (licence Etalab 2.0). Mention attribution dans le footer. 3 weights (400/500/700), total ~125 KB woff2 optimisés par Next.js. Fallback `system-ui, -apple-system, Segoe UI, Roboto, sans-serif`. `display: swap` pour FOUT minimal.

**Atmosphère** : institutionnelle ✅, rassurante ✅, moderne ✅, épurée ✅. Cards + espaces blancs + zone trust en Vert Sauge clair.

## Mobile-first checklist

- [x] Viewport 375x667 testé via DOM inspection (max-w-2xl + px-4 garantissent confort sub-400px)
- [x] Touch targets : Bouton submit `min-h-11` (44px) + `px-6` ✅ — résolution issue v0
- [x] Inputs sans zoom auto iOS : `text-base` Tailwind = 16px ✅
- [x] Pas d'hover-only critique (tous les états ont focus-visible / aria-disabled)
- [x] Navigation pouce-friendly (CTA submit en bas-droite, dans la zone naturelle du pouce droit en portrait)
- [x] Lisibilité : Marianne Regular + foreground oklch(0.18) sur background blanc = ratio 14.5:1 (AAA)
- [x] Reduced motion : aucune animation custom dans v0.1 (CSS shadcn respecte `prefers-reduced-motion`)

## A11y RGAA 4.1 niveau 1 — Natif

- [x] **Contraste** — palette oklch validée AA/AAA (cf tableau identité visuelle, tous ratios documentés dans `globals.css` commentaire)
- [x] **Focus visible** — shadcn Button + Textarea utilisent `focus-visible:ring-3 focus-visible:ring-ring/50`. Submit accent utilise `focus-visible:ring-accent/40` cohérent avec sa couleur.
- [x] **Keyboard navigation** — Tab : skip-link → textarea → submit → footer link. Enter dans form submit. Escape ne fait rien (pas de modal).
- [x] **Sémantique HTML5** — `<main id="main" tabindex="-1">`, `<header>`, `<section>` avec `aria-labelledby`, `<footer>`, `<form>`, `<label htmlFor>`, `<button type=submit>`, `<abbr title>`. Pas de `<div onClick>`.
- [x] **Skip-link** — `<a href="#main">Aller au contenu principal</a>` dans `<body>` avec `sr-only focus:not-sr-only` (WCAG 2.4.1 ✅) — résolution issue v0.
- [x] **Screen reader compatible** — `aria-busy`, `aria-live="polite"`, `aria-atomic`, `aria-describedby`, `aria-invalid`. `useId()` React 19 garantit unicité IDs en SSR.
- [x] **`lang="fr"`** sur `<html>` — moteurs TTS et screen readers prononcent en français.
- [x] **Test axe-core** — `QuestionInput.test.tsx` 6/6 passants dont 2 axe sur idle + loading (zéro violation détectée).
- [x] **Reduced motion** — aucune animation custom dans v0.1.

## A11y RGAA 4.1 niveau 2 — Actionnable (HORS SCOPE Phase 1)

Reportés Sprint 12+ post-MVP (cf `docs/vision-design-ux.md`) :

- [ ] Mode FALC (nécessite endpoint backend OrientIA dédié, coordination Claudette via Jarvis)
- [ ] Option Dyslexie (toggle OpenDyslexic + espacements)
- [ ] Synthèse vocale (bouton lecture Web Speech API)
- [ ] Contrôle du flux (désactiver effet "machine à écrire")

Ces 4 features sont le **différenciateur INRIA majeur** du dossier de soumission — à mettre en avant dans la narrative INRIA même si l'implémentation arrive Sprint 12.

## Copywriting orientation

| Aspect | Verdict | Note |
|---|---|---|
| Ton bienveillant ≠ paternaliste | ✅ OK | "Décris ta situation en quelques phrases" (factuel), "Pose ta question d'orientation." (impératif respectueux). Pas de "Bravo" / "Pas de panique" / "Tu peux y arriver" détectés. |
| Tutoiement | ✅ OK | Systématique : "ta question", "tu peux", "ta situation", "Réessaie", "ton CIO". |
| Slogan présent | ✅ OK | « L'humain au centre, la technologie comme boussole. » dans header (italique muted-foreground, sub-titre). |
| Inclusivité socio-éco | ⚠️ Partiel | Mentionne ONISEP (universaliste), CIO (gratuit lycée), RNCP (alternance/formations pro). Manque : pas de mention explicite des bourses, alternance, voies non-Parcoursup. À enrichir Sprint 2 (page "Comment ça marche"). |
| Vocabulaire académique | ⚠️ Partiel | Tooltip ajouté sur CIO via `<abbr>`. PASS/L.AS/BUT cités sans tooltip dans le placeholder. À enrichir Sprint 2. |
| Citations sources | ✅ OK | UI prête à afficher chaque source RAG (fiche_nom + score). Atout INRIA visible dès qu'OrientIA backend retourne. |
| Anti-hallu UX | ✅ OK | Warning conditionnel `faithfulness_score < 0.30` câblé : "Cette réponse contient des éléments à vérifier. Recoupe avec ton CIO ou onisep.fr". Discret (text-amber-700), pas alarmiste. |
| Mention privacy | ✅ OK | "Aucune donnée stockée. Aucune inscription." dès le sub-header + "Pas de compte, pas d'analytics, pas de revente" dans trust-bullets Vert Sauge. Cohérent RGPD lycéens mineurs. |
| Attribution Marianne | ✅ OK | Mention licence Etalab 2.0 dans footer (conforme conditions Etalab pour réutilisation police État). |

## Verdict

**GO MERGE Phase 1 onboarding** — la home est un placeholder fonctionnel avec identité visuelle DSFR complète, axe-core green, RGAA niveau 1 natif respecté, copy bienveillante tutoyée. Les 3 issues critiques (exemples chips / tooltips PASS+L.AS+BUT / retry button) sont des optimisations Sprint 2 qui ne bloquent pas le merge MVP.

## Recommandations concrètes (Sprint 2 post-merge)

1. **Chips d'exemples sous le textarea** : composant shadcn `Badge` ou bouton ghost. Réduit le coût cognitif du blanc-page initial.
2. **Tooltips sigles + glossaire mini** : composant `Tooltip` shadcn, déclencheur sur les acronymes mentionnés dans la réponse OrientIA (auto-détection regex).
3. **Retry button visible dans alert d'erreur** + remember last question dans state local.
4. **Audit Playwright e2e** : axe-core sur la page entière (pas juste le composant), 3 viewports (mobile 375 / tablet 768 / desktop 1280).
5. **Suggestion clavier "Cmd/Ctrl+Enter"** pour soumettre depuis le textarea (power users).
6. **Préparation Sprint 12 RGAA niveau 2** : structure widget paramètres a11y dans le header (toggle dyslexie + TTS + flux). Endpoint FALC à dispatcher à Claudette via Jarvis Sprint 12.

## Notes pour Matteo

- L'identité visuelle est intégrée selon spec `docs/vision-design-ux.md` (Bleu Marine + Vert Sauge + Corail + Marianne self-hosted).
- L'intégration FastAPI OrientIA backend est câblée mais inactive (env var `ORIENTIA_API_URL` absente en dev local : retourne `INTERNAL` 500). Dès que Claudette ship le backend opérationnel sur localhost:8000, la chaîne est end-to-end testable.
- Le warning anti-hallu (`faithfulness_score < 0.30`) est un **atout narratif INRIA** déjà visible dans la UI, à mettre en avant dans la soumission 25/05/2026.
- Mention Marianne Etalab 2.0 ajoutée dans le footer comme convenu (conformité licence Système de Design État).

---

*Audit Phase 1 onboarding finalisé. Score 4.3/5 — placeholder fonctionnel avec identité visuelle DSFR complète, RGAA niveau 1 natif respecté. Ready for review + merge approval.*
