---
description: Audit UX heuristique d'une page ou composant selon les 10 heuristiques Nielsen adaptées orientation lycéens, mobile-first checklist, a11y WCAG 2.2 AA, copywriting bienveillant non-paternaliste.
---

# /ux-audit — Audit UX heuristique

Usage : `/ux-audit <chemin-page-ou-composant>` ou `/ux-audit <url-preview>`

Ex : `/ux-audit src/app/(main)/ask/page.tsx`
Ex : `/ux-audit https://orientai-platform-git-feat-ask.vercel.app/ask`

## Process

### 1. Read le code ou le rendu visuel

- Si chemin local → Read fichier(s)
- Si URL preview Vercel → WebFetch + analyse rendu
- Si possible : Playwright screenshot mobile 375x667 + desktop 1280x720

### 2. Audit selon 4 dimensions

#### Heuristiques Nielsen adaptées orientation
- 10 heuristiques (cf `.claude/agents/ux-reviewer.md`)
- Score 1-5 par heuristique avec exemples concrets

#### Mobile-first checklist
- Viewport 375x667 testé
- Touch targets ≥ 44x44px
- Inputs sans zoom iOS (≥ 16px)
- Pas d'hover-only critique
- Navigation pouce-friendly

#### A11y WCAG 2.2 AA
- Contraste 4.5:1 / 3:1 (utiliser tool axe-core ou WebAIM Contrast Checker)
- Focus visible
- Sémantique HTML
- Test axe-core lancé si possible
- Screen reader test (VoiceOver/NVDA)

#### Copywriting orientation
- Ton bienveillant ≠ paternaliste
- Inclusivité socio-éco
- Tutoiement ferme respectueux
- Vocabulaire académique tooltipé (PASS, L.AS, BUT, etc.)
- Citations sources visibles (atout INRIA)
- Anti-hallu UX (warning si faithfulness < 0.30)

### 3. Output doc structuré

Format livrable :

```markdown
# Audit UX — <nom de la page/composant>

**Date** : YYYY-MM-DD
**Cible auditée** : <chemin ou URL>
**Auditeur** : Frontia (sub-agent ux-reviewer)

## Score global

X/5 (moyenne pondérée)

## Top 3 issues critiques

1. ⚠️ **<Issue 1>** — Priorité haute. Recommandation : <action concrète>
2. ⚠️ **<Issue 2>** — Priorité moyenne. Recommandation : <action concrète>
3. ⚠️ **<Issue 3>** — Priorité moyenne. Recommandation : <action concrète>

## Heuristiques Nielsen scores

| Heuristique | Score | Note |
|---|---|---|
| Visibilité système | X/5 | <observation> |
| Match monde réel | X/5 | <observation> |
| ... | ... | ... |

## Mobile-first checklist

- [x] Viewport 375x667 testé
- [x] Touch targets ≥ 44x44px
- [ ] Inputs sans zoom auto iOS (font-size 14px → fix nécessaire)
- ...

## A11y WCAG 2.2 AA

- [x] Contraste 4.5:1
- [ ] Focus visible (manque sur les liens dans la réponse)
- [x] Keyboard navigation
- ...

## Copywriting

| Aspect | Verdict | Note |
|---|---|---|
| Ton bienveillant | ✅ OK | "Voici 3 pistes concrètes" |
| Tutoiement | ❌ KO | Vouvoiement détecté ligne 42 |
| Citations sources | ❌ KO | Aucune citation sur les chiffres cités |
| ... | ... | ... |

## Verdict

GO / REVISER / NO-GO + justification 1-2 lignes.

## Recommandations concrètes

1. **<Recommandation 1>** : <description + exemple avant/après si pertinent>
2. **<Recommandation 2>** : ...
3. **<Recommandation 3>** : ...
```

### 4. Si UX-reviewer sub-agent disponible

L'invoquer pour audit approfondi avec analyse copy détaillée. Permet de protéger le contexte principal Frontia.

## Anti-patterns à flagger systématiquement

- Jargon académique non traduit ("CPGE", "PASS", "MMOPK", "RNCP") sans tooltip
- Boutons "Valider" sans état loading/disabled
- Forms sans validation côté client (Zod)
- Messages d'erreur "Error 500" bruts (jamais user-facing)
- Tutoiement absent (vouvoiement = patton à fixer)
- Réponses anti-hallu non signalées (faithfulness < 0.30 sans warning UX)
- Citations sources absentes sur chiffres/écoles cités
- Touch targets <44px sur mobile
- Hover-only interactions critiques
- Animations sans `prefers-reduced-motion` respect
- Vocabulaire socio-éco biaisé ("grandes écoles" comme défaut)
- Tonalité paternaliste ("Bravo", "Pas de panique", "Tu peux y arriver")

## Stockage des audits

Sauvegarder les audits livrés dans `docs/ux-audits/YYYY-MM-DD-<nom-cible>.md` pour traçabilité.
