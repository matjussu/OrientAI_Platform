# Survol des icônes : page de démo (ordre 2026-10-17-1430)

Retour n°3 de Matteo (16/10) : « rajouter effet/animations sur les icônes quand je survole les boutons "envoyer",
"micro", "mes possibilités", "échéance", "rendez-vous" et "loupe/recherche". Il faut que chaque bouton/icône ait son
animation propre ». Plan validé : une page de démo où Matteo compare et choisit, puis la pose dans le site par un
ordre séparé. Ordinateur seulement.

Cette branche (`feat/clairiere-icones-survol`, PR #110 en brouillon) **ne sera jamais fusionnée**.

## La page

`/demo/icones-survol` sur l'aperçu Vercel de la branche. 18 variantes, 3 par bouton, chacune nommée avec son
intention, dans le contexte réel : le champ de question sur le vert de l'accueil (Envoyer, Micro), la barre latérale
(Mes possibilités, Échéances, Rendez-vous, Loupe). Classes du site (`.envoyer`, `.micro`, `.nav a i`,
`.hist-tete .ico`) et icônes de `icones.tsx`. Seul le calendrier est redessiné dans la démo, même tracé découpé en trois
(corps, trait, anneaux), pour animer les anneaux seuls ; Rendez-vous B ajoute un cercle de présence, invisible au repos.

| Bouton | A | B | C |
|---|---|---|---|
| Envoyer | la flèche s'élance (reste levée) | la flèche part et revient (une fois) | le bouton s'avance, lueur d'ocre (reste) |
| Micro | les ondes (une fois) | le micro se lève (reste) | il tend l'oreille (une fois) |
| Mes possibilités | le signet se remplit (reste, fondu seul) | le signet se pose (une fois) | le ruban s'allonge (reste) |
| Échéances | les anneaux se lèvent (reste) | un jour s'allume (reste) | la page se tourne (une fois) |
| Rendez-vous | un signe de tête (une fois) | présence (une fois) | il se tourne vers vous (une fois) |
| Loupe | elle cherche (une fois) | le verre grossit (reste) | elle s'incline (reste) |

Une case « Ralentir quatre fois » multiplie toutes les durées par 4 (`--lent`, comme dans la charte).

## Mouvement

Jetons de la charte recopiés de `src/styles/clairiere/mouvement.css` de `feat/clairiere-fluidite-2b` (26727e9,
PR #109), lus sans la modifier, mêmes noms (`--d-*`, `--c-*`, `--cascade`), portés par `.demo-icones` dans
`src/app/demo/icones-survol/demo-icones.css`. Durées utilisées : 160 à 420 ms. Une animation qui reste en place repart
en 0,75 fois sa durée d'entrée (charte). Survol sous `@media (hover: hover) and (pointer: fine)` seulement ; le focus
clavier (`:focus-visible`) joue la même animation. Mouvement réduit : déplacements retirés, fondus gardés.

La pose réelle se fera depuis main après la fusion de #109, avec les jetons de `mouvement.css` et son test (aucune durée
écrite en dur), et pas avec ce fichier.

## Jamais en prod : comment c'est garanti

1. `page.tsx` appelle `notFound()` si `VERCEL_ENV === "production"` (même garde que la route de démo de l'API,
   `src/app/api/[[...route]]/route.ts:87`), rendue à la requête (`force-dynamic`) : c'est l'environnement du déploiement
   qui sert qui décide, pas celui du build.
2. `robots: noindex, nofollow` ; aucun lien vers la page.
3. La branche n'est jamais fusionnée.

Mesures du 17/10 :
- `garde.test.tsx` : 404 en production, rendu en preview, development et sans variable. Falsifié sur une copie jetable
  (`cp -al`, garde retirée par `sed`) : « rend 404 en production » rougit, l'arbre de travail n'est pas touché.
- Build local (`next build`), deux `next start` du même build : avec `VERCEL_ENV=production`, `/demo/icones-survol`
  rend **404** et `/` rend 200 (témoin) ; sans la variable, la page rend **200** avec `<meta name="robots"
  content="noindex, nofollow">`. Le build marque la route `ƒ (Dynamic)`.

## Vérification (verify-kit v2, Chromium seulement)

- Gate statique (`verify-web.sh`) : typecheck, lint, 315 tests, build, 4 étapes sur 4 vertes. Les 5 avertissements de
  lint sont dans d'autres fichiers et existaient avant.
- Harnais `verify/clairiere/icones-survol.verif.mjs` sur le build : 55 contrôles verts. Au repos rien ne tourne ; le
  survol lance une animation pour chacune des 18 variantes ; le focus clavier aussi (18 sur 18) ; mouvement réduit :
  aucun déplacement, le fondu du signet reste ; « Ralentir » : 0,16 s devient 0,64 s ; axe sans violation ; 0 erreur
  console.
- Deux témoins positifs, posés après un faux vert :
  - **Toucher.** Sous l'émulation tactile de Chromium (`hasTouch` et `isMobile`), un appui **ne pose pas** `:hover`.
    Le premier contrôle (« un appui ne lance rien ») restait vert même avec une règle de survol non gardée injectée :
    il ne pouvait pas échouer. Il est remplacé par la mesure de la garde elle-même : les 23 règles `:hover` de la démo
    sont toutes sous `(hover: hover)`, ce média est faux au toucher, et le même balayage trouve une règle non gardée
    injectée.
  - **Mouvement réduit.** La même mesure voit 17 variantes se déplacer en mouvement normal (seul Mes possibilités A
    est un fondu) : le « 0 déplacement » du mode réduit porte sur 17 cas, pas sur zéro.
- Régression visuelle `verify/clairiere/icones-survol.spec.mjs` : la page au repos et l'état d'arrivée des neuf
  variantes qui restent en place ; 10 baselines dans `verify/__baselines__/icones-survol-*.png`, générées sur cette spec
  seule, deux passages verts consécutifs, aucune image en double (md5).
- Vidéo Chromium : `scripts/refonte-clairiere/video-icones-survol.mjs`, 84 s : un passage à vitesse réelle puis un
  passage ralenti par 4. Tournage en 960 x 540 agrandi en 1440 x 810 par ffmpeg (Playwright ne met pas la densité de
  l'écran à l'échelle dans la vidéo : en densité 2, l'image n'occupait qu'un quart du cadre). Un pointeur visible est
  injecté pour le tournage et posé à côté de l'icône, pas dessus. Hors dépôt :
  `~/projets/_orientai-ref/icones-survol-2026-10-17/icones-survol-demo.mp4`.

- Aperçu Vercel de la branche, ouvert dans Chromium par le lien de partage (17/10) : 18 variantes, liens à leur vraie
  adresse, `noindex`, survol d'Envoyer C actif (`translateY(-2px)`). Une erreur console, qui ne vient pas de la page :
  le script `vercel.live/_next-live/feedback/feedback.js`, injecté par Vercel sur les aperçus, est bloqué par notre
  CSP (`script-src 'self'`). En local, sur le même build, 0 erreur. `curl` sur l'adresse de prod rend 429 (contrôle
  anti-robot de Vercel) : instrument aveugle, rien de mesuré par là ; la prod sert main, qui n'a pas cette route.

Non fait, par décision : aucune passe WebKit, aucune vérification au téléphone (17/10).

## Oracle vision

```json
{
  "captures": ["verify/__baselines__/icones-survol-repos.png", "verify/__baselines__/icones-survol-*.png (9 survols)", "images de la vidéo"],
  "reference": "intention de l'ordre : 6 boutons réels dans leur contexte, 2 à 3 variantes nommées, sobres, propres à chaque icône",
  "score": 0.85,
  "verdict": "pass",
  "differences": [
    { "zone": "barre latérale", "attendu": "animation lisible", "constate": "icônes de 16 px : Échéances A (anneaux levés de 1,7 px) et Rendez-vous A sont très discrets", "gravite": "mineur" },
    { "zone": "Loupe C", "attendu": "loupe inclinée", "constate": "à -16°, le manche pointe vers le bas : la loupe se lit un peu moins bien inclinée", "gravite": "mineur" },
    { "zone": "Échéances B", "attendu": "jour visible", "constate": "pastille d'ocre de 3 px, visible sans être appuyée", "gravite": "mineur" }
  ]
}
```
