# Reports CI

Ce dossier reçoit les sorties des scripts de qualité automatisée :

- `axe.json` : rapport axe-core de la V3, écran par écran (généré par `pnpm test:a11y`, soit verify/clairiere/v3-a11y.verif.mjs, depuis le 09/11 ; gitignored)

## Dernières régen validées

Trace humaine des runs `pnpm test:a11y` post-merges pour retrouver sans CI badge à quand
remonte la dernière validation a11y de la branche `main`. Le rapport JSON lui-même reste
gitignored (artefact local éphémère, `startTime` change à chaque run).

| Date | Contexte | Résultat | Notes |
|---|---|---|---|
| 2026-05-13 22:31 | Post-merges PRs #23 (starter questions 12 data-driven), #24 (HistoryMessage schema drop max), #25 (DemoBanner /rendez-vous), #26 (cleanup pages éditoriales /inria + /demo) | ✅ **22 passed / 0 failed / 96 skipped** (16 fichiers passed / 6 skipped) | Pas de régression a11y détectée. Aucun warning axe-core nouveau. Baseline conservée. |
