# Lot 0 de la refonte Clairière : fondations

Ordre 2026-10-15-1634, phase B. Branche `feat/clairiere-lot0`, PR vers `refonte/clairiere` (Matteo 12672). Moteur non touché.

## Ce que le lot pose

- clairiere.css copié à l'octet (`src/styles/clairiere/clairiere.css`, test d'empreinte), dans la couche CSS la plus
  basse ; preflight de Tailwind retiré du global et limité à l'ancien contenu (`.ancien`). Mesure qui l'impose
  (15/10, copie jetable) : preflight seul déplace de 35 530 à 673 160 pixels sur les 5 écrans de la coquille ; la parade
  `all: revert` est pire (elle efface les attributs de présentation SVG, de 426 373 à 2 740 602 pixels).
- Atkinson Hyperlegible Next servie en local (`public/fonts/atkinson-hyperlegible-next/`, licence OFL jointe), au nom
  littéral de l'atelier. Les fichiers sont ceux que Google Fonts sert à l'atelier : les références rendues avec la police
  locale ont les mêmes empreintes que celles rendues par le réseau.
- Logos officiels copiés à l'octet dans `public/clairiere/` ; icônes de l'onglet tirées du symbole
  (`scripts/refonte-clairiere/icones-onglet.mjs`), sans recoloration.
- Coquille (`src/components/clairiere/`) : barre latérale et carte de compte (1.1, 1.5), barre repliée (1.2), menu du
  téléphone en feuille du bas verte avec la page qui recule (1.4, 1.5), accueil (1.1, 1.2, 1.5). Les composants partent
  de la sortie de `scripts/refonte-clairiere/vers-jsx.mjs` : classes, styles en ligne et tracés recopiés par programme.
- Modules partagés pour les lots 1 et 3 : `src/lib/clairiere/dates.ts` (jalons extraits de l'écran 1.1, jour fictif),
  `rendez-vous.ts` (type et clé), `stockage.ts` (toutes les clés, test qui les compare au code), `historique.ts`.
- Renommage OrientAI vers Clairière (plateforme) ou Claire (celle qui répond) dans l'interface et les métadonnées.
- Retirés : onboarding et sa garde, AppShell (Sidebar, SidebarMobile, TopBar, AudiencePills), EmptyState,
  PrototypeNotice, favicon d'OrientAI. L'ancien contenu (conversation, pages pas encore refaites) vit dans la nouvelle
  coquille (`CoquilleAncienne`) jusqu'aux lots 1 à 3.

## Mesures de la vérification (verify-kit v2, 15/10)

| Étape | Résultat |
|---|---|
| Gate statique (`verify-web.sh` : typecheck, lint, tests, build) | vert, 4 étapes sur 4 |
| Lint a11y strict de la CI | 0 erreur |
| vitest | 340 tests verts, dont 7 du lot ; leviers `CLAIRIERE_SABOTAGE=copie|cle|jour` : chacun rougit le test visé |
| e2e (`tests/e2e`, 13) | 13 verts après adaptation des libellés renommés |
| Harnais `verify/clairiere/coquille.verif.mjs` | 33 contrôles verts, axe 0 violation (accueil, conversation, menu ouvert), 0 erreur console |
| Conformité à l'atelier, 5 écrans, seuil 0 | 10 passages d'identité de l'atelier + 10 passages du site : 5 verts sur 5 à chaque passage |
| Contrôles positifs sur le site | luminosité +0,4 % : 5 rouges ; ocre : mêmes comptes que sur l'atelier (18 228 et 5 686 pixels) ; recul du menu : l'assertion de la zone acceptée rougit |

Écarts au pixel, second instrument (calcul indépendant dans le navigateur, `planche.mjs --ref --site`) et troisième
(PIL) : 0 pixel sur 1.1 ordinateur, 1.1 téléphone et 1.2 ; sur 1.4 et 1.5, tous les pixels différents sont dans la zone
acceptée (0 hors zone). La zone (page simplifiée de l'atelier derrière la feuille, accord Jarvis 15/10 17h10) couvre
56,4 % de l'écran 1.4 et 44,2 % de 1.5 ; elle est gardée par une assertion DOM (transformation, fond, coins de la page qui
recule), lue sur l'artboard et sur le site.

Planches : `planche-<écran>.png` dans ce dossier (atelier, site, carte des écarts ; zones acceptées cerclées de bleu).

Oracle vision :

```json
{
  "captures": ["docs/refonte-clairiere/lot0/planche-Dir-1-matiere.png", "planche-Home-1-tel-d1.png", "planche-Home-1b-sans-menu-ordi.png", "planche-Home-1d-menu-tel-feuille-verte.png", "planche-Home-2-menu-tel-retour.png"],
  "reference": "docs/refonte-clairiere/atelier, écrans 1.1, 1.2, 1.4, 1.5 (menu)",
  "score": 1.0,
  "verdict": "pass",
  "differences": [
    { "zone": "page derrière la feuille (1.4, 1.5)", "attendu": "page simplifiée de la maquette", "constate": "vraie page réduite à .93", "gravite": "mineur, zone acceptée par Jarvis, à montrer à Matteo" }
  ]
}
```

## Trois défauts trouvés par la vérification, corrigés

- La rangée « Vos questions » du menu en `overflow-x: auto` était peinte autrement que dans l'atelier (bords des cartes,
  lissage du texte) ; en `overflow: hidden` comme l'atelier, l'écart disparaît. Elle glisse au doigt par `scrollLeft`
  (`use-glisser.ts`), sans le glisser-déposer natif des liens qui l'arrêtait à 35 px (278 px après correction).
- L'accueil du téléphone avait du contenu hors repère (axe `region`) : le conteneur est devenu `<main>`, même rendu.
- Le lien d'évitement ne donnait plus le focus au contenu (deux `<main>`, un seul visible) : `LienEvitement` vise le
  visible.

## Ce qui n'est pas mesuré ici

- Les largeurs entre 768 et 1280 px : aucun artboard ne les décrit. Seuil de bascule repris de fb1ca08 (768 px).
- Le mouvement (ouverture du menu, charte du prototype) : aucune animation n'est ajoutée au lot 0 ; il arrive au lot 1
  avec la copie du prototype.
- Les 11 baselines de l'ancienne suite `verify/visual.spec.mjs` sont rouges, par construction : elles décrivent l'ancienne
  police et l'ancienne palette de composants que le lot 1 remplace. Lecture des planches : seul le caractère change, la
  mise en page tient. Elles ne sont pas régénérées (ce serait figer un état de transition que personne n'a validé).
