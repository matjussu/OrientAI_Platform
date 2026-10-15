# Lot 1a de la refonte Clairière : l'accueil

Ordre 2026-10-15-1840, sous-lot 1a. Branche `feat/clairiere-lot1a`, PR vers `refonte/clairiere`. Moteur non touché.

## Ce que le sous-lot pose

- Écrans 1.3 (calendrier vide), 1.5 (retour, ordinateur et téléphone), 1.6 (rendez-vous pris, variante équipe), 1.7
  (recherche dans l'historique, ordinateur et téléphone). 1.1, 1.2, 1.4 et le menu de 1.5 étaient déjà au lot 0 et sont
  rejoués.
- 1.6 : les trois fichiers de la sauvegarde recopiés (`Home-3-rdv-ordi.dc.html`, `Home-3-rdv-tel.dc.html`,
  `canvas.json`, `cmp` identiques le 15/10) ; seuls ces trois fichiers différaient entre la sauvegarde et la copie du
  dépôt (`diff -rq`). CARTE.md régénérée (titres des deux écrans). Références rendues pour les 8 écrans du sous-lot,
  empreintes dans `verify/clairiere/references.json` (13 écrans au total).
- Raccourcis (1.3, `Raccourcis.tsx`) recopiés par `vers-jsx.mjs`. Ils remplacent la frise quand aucune date n'est à
  venir.
- Rendez-vous (1.6) : l'heure sous la date proche, la carte « Votre rendez-vous » du téléphone. Lu avec le type du lot 0,
  sans le modifier ; l'heure est lue en « 18:00 », « 18h00 » ou « 18 h 00 » (le type ne fixe pas son format).
- Recherche (1.7) : `lib/clairiere/recherche-historique.ts` (titres et texte, sans casse ni accents, trouvailles par le
  titre devant, message cité et surligné), la loupe de la barre latérale devient le champ, page « Vos questions » au
  téléphone (`/questions`, ouverte par « Tout voir » ; à l'ordinateur l'adresse renvoie à l'accueil).
- Mouvement du menu du téléphone (charte du prototype, copié dans `docs/refonte-clairiere/prototype/`) : la feuille monte
  en 320 ms (courbe « tiroir »), la page recule, le voile s'assombrit, le contenu arrive en cascade, sortie en 240 ms ;
  mouvement réduit : fondu de la feuille, page immobile. Jetons dans `lib/clairiere/mouvement.ts`, comparés au prototype
  par un test.
- `/ai-grand-challenge-2026` supprimée (Matteo 12687). Le PDF du dossier (`public/dossier-orientai-ai-grand-challenge-2026.pdf`)
  est gardé : il n'est cité que par la page supprimée, mais il a pu être transmis au jury par son adresse.

Jour fictif de 1.3 : aucun dans l'atelier ; choisi le 15/06/2027 (après le dernier jalon de démo, 2 juin), seul cas où la
frise est vide sans toucher dates.ts. Choix, pas mesure.

## Mesures (15/10, build de production, port 3141)

| Étape | Résultat |
|---|---|
| Gate statique (`verify-web.sh`) | typecheck, lint, 349 tests, build : 4 sur 4 |
| Conformité au seuil 0, 13 écrans | 5 passages du site et 3 de l'atelier : 13 sur 13 à chaque passage (puis 3 passages après les derniers correctifs) |
| Leviers | luminosité +0,4 % : 13 rouges ; décalage de 1 px : 13 rouges ; ocre : 10 rouges, 3 verts (1.4, 1.5 menu, 1.7 téléphone ne peignent aucun pixel en `--ocre`, même constat qu'au lot 0) ; recul : 1.4 et 1.5 menu rouges |
| Second et troisième instruments (`planche.mjs --ref --site`, PIL) sur les 8 écrans du sous-lot | 0 pixel, 8 captures comptées |
| Harnais `coquille.verif.mjs` (lot 0) | 31 contrôles verts, 3 passages |
| Harnais `accueil.verif.mjs` (nouveau) | 24 contrôles verts : recherche (focus, compte, ordre, surlignage, flèches, Échap, Entrée), raccourcis, /questions, carte du rendez-vous, mouvement normal et réduit ; axe 0 violation sur 4 états ; 0 erreur console |
| Tests unitaires ajoutés | recherche (7), charte du mouvement (3, rouge sous `CLAIRIERE_SABOTAGE=mouvement`) |
| Mouvement mesuré image par image | ouverture : feuille de 852 à 471 px en 320 ms, page de l'échelle 1 à 0,93 ; fermeture en 240 ms ; mouvement réduit : opacité 0 à 1 en 240 ms, page sans transformation |

Planches (atelier, site, carte des écarts) : `planche-<écran>.png` dans ce dossier. Vidéo du menu (normal, réduit) :
`~/projets/_orientai-ref/clairiere-lot1-1a/video/`.

Oracle vision :

```json
{
  "captures": ["docs/refonte-clairiere/lot1a/planche-Home-1c-calendrier-vide-ordi.png", "planche-Home-1c-calendrier-vide-tel.png", "planche-Home-2-retour-ordi.png", "planche-Home-2-retour-tel.png", "planche-Home-3-rdv-ordi.png", "planche-Home-3-rdv-tel.png", "planche-Home-4-recherche-ordi.png", "planche-Home-4-recherche-tel.png"],
  "reference": "docs/refonte-clairiere/atelier, écrans 1.3, 1.5, 1.6 (sauvegarde, variante équipe), 1.7",
  "score": 1.0,
  "verdict": "pass",
  "differences": []
}
```

## Défauts trouvés par la vérification, corrigés

- Le menu ne montait pas : le focus posé sur son premier lien faisait défiler le conteneur de 373 px pour le montrer, ce
  qui annulait la montée. `focus({ preventScroll: true })`. Trouvé par la mesure image par image, pas par la vidéo.
- Erreur React 418 à l'hydratation dès que le jour du navigateur diffère du jour du build : l'accueil est pré-rendu au
  build, frise comprise. En prod, tout élève qui viendrait après le 20 janvier 2027 l'aurait eue. Le contenu daté de
  l'accueil est rendu après l'hydratation (`use-apres-hydratation.ts`) ; le rendez-vous est lu de même. Sonde rouge avant,
  verte après, sur cinq cas.
- Croix native de Chromium en plus de celle de l'atelier dans les champs de recherche (`lot1.css`).
- « Vos questions » : `<main>` dans une `<section>` étiquetée et en-tête hors repère (axe) ; le lien d'évitement sans
  cible sur cette adresse.

Deux écarts de mesure, de ma main, vus avant conclusion :
- 1.7 ordinateur à 800 041 pixels : le focus d'un champ change le rendu de tout le cadre vert dans Chromium, sur
  l'atelier aussi (témoin : atelier avec focus = écarts partout, après flou = identique). L'artboard montre le champ sans
  focus : l'état de comparaison finit par un flou.
- Contraste insuffisant signalé par axe dans la conversation : axe lisait la bulle pendant son fondu d'entrée (#6074c5),
  au repos elle est #1F3FB5. Les harnais attendent la fin des animations avant axe.

## Ce qui n'est pas fait ici

- Dictée (micro) : rien n'est branché, à faire avec le champ de la conversation (1b).
- Restes du renommage : 36 occurrences de « OrientAI » dans `src` hors tests (45 au lot 0), aucune dans l'accueil ; elles
  sont dans la conversation, /recit et la réservation (1b et lot 3).
- Les 11 baselines de l'ancienne suite `verify/visual.spec.mjs` restent rouges par construction (lot 0).
