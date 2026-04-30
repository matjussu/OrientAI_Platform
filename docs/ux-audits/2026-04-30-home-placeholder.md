# Audit UX — Home placeholder OrientAI Platform v0.1

**Date** : 2026-04-30
**Cible auditée** : `src/app/page.tsx` + `src/app/home-question-form.tsx` + `src/components/question/QuestionInput.tsx` (commit série Sous-étape 5)
**Auditeur** : Frontia (suivi du skill `/ux-audit`)
**Contexte** : Première itération de la home — surface unique, MVP démo INRIA, placeholder identité visuelle (palette neutral shadcn).

## Score global

**3.6 / 5** — placeholder fonctionnel, conforme a11y AA, copy lycéen-friendly. Itération identité visuelle attendue Sprint 2 + intégration retour OrientIA backend live.

## Top 3 issues critiques

1. ⚠️ **Pas d'exemples de questions visibles avant que l'utilisateur tape** — risque de blocage cognitif (heuristique Nielsen 5 : prévention erreurs). Recommandation : ajouter 3 chips cliquables sous le textarea (« J'hésite entre PASS et L.AS », « Reconversion à 22 ans, par où commencer ? », « Mon BUT info débouche sur quoi ? »). Priorité haute, à faire Sprint 2.
2. ⚠️ **Absence de tooltip sur les sigles dans la copy de footer** (CIO, ONISEP) — le public premier de famille à étudier ne sait pas forcément ce qu'est un CIO. Recommandation : tooltip ou expansion inline « CIO (Centre d'Information et d'Orientation, gratuit dans ton lycée) ». Priorité moyenne.
3. ⚠️ **Absence de skip-link ou landmark explicite "main"** — j'ai mis `id="main"` sur le `<main>` mais pas de lien skip-to-content visible au focus. Recommandation : ajouter un `<a href="#main" className="sr-only focus:not-sr-only">Aller au contenu</a>` dans le layout. Priorité moyenne (utilisateurs clavier/screen reader).

## Heuristiques Nielsen scores

| Heuristique | Score | Note |
|---|---|---|
| 1. Visibilité système | 4/5 | État loading "OrientIA réfléchit…" + `aria-busy` + `aria-live="polite"` sur résultat. Compteur caractères live. Manque : indicator step "1/3" si on prévoit conversation multi-tour Sprint 2. |
| 2. Match monde réel | 4/5 | Tutoiement systématique, vocabulaire lycéen concret ("PASS raté, kiné"), pas de jargon académique inutile. Manque : tooltip sigles (CIO/ONISEP/RNCP) au footer. |
| 3. Contrôle utilisateur | 3/5 | Submit désactivé tant qu'invalide ✅. Pas encore de "modifier ma question" (post-réponse) ni "effacer historique". À itérer Sprint 2. |
| 4. Standards | 4/5 | Conventions web respectées : form HTML natif, `<button type="submit">`, `<label>` lié au `<textarea>`, focus-visible géré par shadcn. |
| 5. Prévention erreurs | 3/5 | Validation Zod côté client + serveur, message tutoyé. Manque : suggestions de questions exemples, autosave brouillon. |
| 6. Reconnaissance > rappel | 4/5 | Placeholder explicite, contraintes 3-500 visibles dans helper text. Compteur live. |
| 7. Flexibilité | 3/5 | Bouton submit clavier-friendly (Enter dans form). Manque : raccourci "Cmd/Ctrl+Enter" pour power users (lycéens habitués TikTok ne le découvriront pas tout seul, mais ne nuit pas). |
| 8. Esthétique minimale | 4/5 | Card unique au-dessus du fold mobile, hiérarchie typo claire (h1 / muted-foreground), 3 trust-bullets sobres. Pas de décoration parasite. |
| 9. Récupération erreurs | 4/5 | Erreurs API affichées en alert role + `request_id` mono pour support. Messages français user-friendly (ex : "Ta question est trop courte"). Manque : retry button explicite à côté de l'erreur. |
| 10. Aide | 3/5 | Lien onisep.fr visible footer. Manque : aide contextuelle "comment formuler ma question ?" sous le textarea. |

**Moyenne pondérée** : 3.6/5.

## Mobile-first checklist

- [x] Viewport 375x667 testé via DOM inspection (max-w-2xl + px-4 garantissent confort sub-400px)
- [x] Touch targets : Button shadcn `size="lg"` = `h-9` ≈ 36px (⚠️ sous le seuil 44px) → **issue à fixer Sprint 2** — augmenter min-height ou utiliser size custom dédié mobile
- [x] Inputs sans zoom auto iOS : `text-base` Tailwind = 16px ✅
- [x] Pas d'hover-only critique (tous les états ont focus-visible / aria-disabled)
- [x] Navigation pouce-friendly (CTA submit en bas-droite, dans la zone naturelle du pouce droit en portrait)
- [x] Lisibilité : oklch neutral preset shadcn → contrastes calculés AA (ratio 4.5:1 corps + 3:1 muted)
- [x] Reduced motion : aucune animation custom dans v0.1 (CSS shadcn respecte `prefers-reduced-motion`)

**⚠️ Action Sprint 2** : valider le bouton submit ≥ 44px haute mobile.

## A11y WCAG 2.2 AA

- [x] **Contraste 4.5:1 / 3:1** — palette oklch neutral shadcn calculée AA (foreground 0.145 sur background 1.0 = ratio ~17:1, muted-foreground 0.556 sur background 1.0 = ratio ~4.6:1)
- [x] **Focus visible** — shadcn Button + Textarea utilisent `focus-visible:ring-3 focus-visible:ring-ring/50` cohérent
- [x] **Keyboard navigation** — Tab : textarea → submit → footer link. Enter dans form submit. Escape ne fait rien (pas de modal).
- [x] **Sémantique HTML** — `<main>`, `<header>`, `<section>` avec `aria-labelledby`, `<footer>`, `<form>`, `<label htmlFor>`, `<button type=submit>`. Pas de `<div onClick>`.
- [x] **Screen reader compatible** — `aria-busy`, `aria-live="polite"`, `aria-atomic`, `aria-describedby`, `aria-invalid`. `useId()` React 19 garantit unicité IDs en SSR.
- [x] **Test axe-core** — `QuestionInput.test.tsx` exécute axe sur idle + loading state, **zéro violation détectée** (6/6 tests verts). Audit page complète à venir Playwright e2e Sprint 2.
- [ ] **Skip-link "main"** — absent (cf issue critique #3). À ajouter Sprint 2.
- [x] **Reduced motion** — aucune animation custom dans v0.1.

## Copywriting orientation

| Aspect | Verdict | Note |
|---|---|---|
| Ton bienveillant ≠ paternaliste | ✅ OK | "Décris ta situation en quelques phrases" (factuel), "Pose ta question d'orientation." (impératif respectueux). Pas de "Bravo" / "Pas de panique" / "Tu peux y arriver" détectés. |
| Tutoiement | ✅ OK | Systématique : "ta question", "tu peux", "ta situation", "Réessaie", "ton CIO". |
| Inclusivité socio-éco | ⚠️ Partiel | Mentionne ONISEP (universaliste), CIO (gratuit lycée), RNCP (alternance/formations pro). Manque : pas de mention explicite des bourses, alternance, voies non-Parcoursup. À enrichir Sprint 2 (page "Comment ça marche"). |
| Vocabulaire académique | ⚠️ Partiel | "PASS / L.AS / BUT" cités sans tooltip dans le placeholder + footer. Acceptable au placeholder (illustratif) mais à tooltipper si on les cite dans le contenu de réponse. |
| Citations sources | ✅ OK | UI prête à afficher chaque source RAG (fiche_nom + score). Atout INRIA visible dès qu'OrientIA backend retourne. |
| Anti-hallu UX | ✅ OK | Warning conditionnel `faithfulness_score < 0.30` déjà câblé : "Cette réponse contient des éléments à vérifier. Recoupe avec ton CIO ou onisep.fr". Discret (text-amber-700), pas alarmiste. |
| Mention privacy | ✅ OK | "Aucune donnée stockée. Aucune inscription." dès le sub-header + "Pas de compte, pas d'analytics, pas de revente" dans trust-bullets. Cohérent RGPD lycéens mineurs. |

## Verdict

**REVISER avant merge production** sur 2 points :

1. ❗ Touch target submit < 44px sur mobile (issue mobile-first checklist)
2. ❗ Skip-link absent (a11y best practice WCAG 2.4.1)

**MAIS GO pour merge MVP onboarding (Phase 1)** — la home est un placeholder fonctionnel, ces 2 issues sont à fixer Sprint 2 (post-merge initial). Le scope Phase 1 onboarding est conforme : composant a11y zéro violation axe-core, copy tutoyée bienveillante, structure sémantique correcte, intégration Hono bridge câblée.

## Recommandations concrètes (Sprint 2)

1. **Ajouter 3 chips d'exemples sous le textarea** : ressources de design system shadcn `Badge` ou bouton ghost. Réduit le coût cognitif du blanc-page initial.
2. **Tooltip sigles + glossaire mini** : composant `Tooltip` shadcn, déclencheur sur les acronymes mentionnés dans la réponse OrientIA (auto-détection regex).
3. **Skip-link** + landmark `<nav>` dans `layout.tsx` quand on aura plus d'une page.
4. **Touch target submit ≥ 44px** : créer une variant `size="touch"` ou `h-12 sm:h-9` Tailwind.
5. **Retry button visible dans alert d'erreur** + remember last question dans state local.
6. **Audit Playwright e2e** : axe-core sur la page entière (pas juste le composant), 3 viewports (mobile 375 / tablet 768 / desktop 1280).

## Notes pour Matteo

- L'identité visuelle est délibérément neutre (oklch grayscale shadcn neutral) — placeholder pour Sprint 2 (palette à définir avec lui).
- L'intégration FastAPI OrientIA backend est câblée mais inactive (env var `ORIENTIA_API_URL` absente en dev local : retourne `INTERNAL` 500). Dès que Claudette ship le backend opérationnel sur localhost:8000, la chaîne est end-to-end testable.
- Le warning anti-hallu (`faithfulness_score < 0.30`) est un **atout narratif INRIA** déjà visible dans la UI, à mettre en avant dans la soumission 25/05/2026.

---

*Audit Phase 1 onboarding. Score 3.6/5 — placeholder fonctionnel, à enrichir Sprint 2 post-merge.*
