# Inventaire CSS de l'atelier Clairière

Fichier PRODUIT par `node scripts/refonte-clairiere/inventaire-css.mjs` à partir de
`docs/refonte-clairiere/atelier/` : ne pas l'éditer à la main.

- clairiere.css : 616 lignes, 55599 octets, 279 classes définies, 15 jetons dans :root.
- 80 écrans retenus : 2162 attributs style en ligne, 276 combinaisons distinctes.
- Classes utilisées par au moins un écran retenu : 257.
- Classes utilisées seulement par les explorations : `a-confirmer`, `badge-j`, `lueur`, `manque`, `nb`, `socle`, `tab-boite`, `tab-f`, `tel`, `tel-barre`, `vue-bascule`.
- Classes utilisées par aucun écran : `appareil`, `attente-note`, `avec-r`, `bloc-f`, `fiche-corps`, `grille-faits`, `lien-discret`, `pe-j`, `porte`, `portes`, `ville-aide`.
- Classes portées par un écran retenu mais définies nulle part : aucune.

## Jetons :root

| Jeton | Valeur |
|---|---|
| `--creme` | `#F4F1E8` |
| `--papier` | `#FBF9F3` |
| `--trait` | `#DAD5C6` |
| `--foret` | `#1F3D2B` |
| `--foret-2` | `#2A4C37` |
| `--foret-3` | `#33583F` |
| `--sauge` | `#5E8A5A` |
| `--sauge-clair` | `#CFDCC6` |
| `--ocre` | `#E8B04B` |
| `--ocre-texte` | `#7A5410` |
| `--encre-2` | `#4D5C51` |
| `--sur-foret` | `#F4F1E8` |
| `--sur-foret-2` | `#C9D6C2` |
| `--sur-foret-3` | `#9DB497` |
| `--police` | `'Atkinson Hyperlegible Next','Atkinson Hyperlegible',system-ui,sans-serif` |

## Couleurs en ligne absentes de clairiere.css

| Couleur | Écrans retenus |
|---|---|
| `#182F21` | 43 |
| `#0F1F16` | 3 |
| `#2F5440` | 2 |
| `#224331` | 2 |
| `#1A3424` | 2 |

## Sections de clairiere.css et classes

Nombre d'écrans retenus qui portent chaque classe entre parenthèses ; 0 = non utilisée par les retenus.

- l.1 Clairière : socle commun des maquettes (atelier avec Matteo, 14/10/2026). Typo : Atkinson Hyperlegible Next. : `vh` (51)
- l.15 barre latérale (ordi) : `avatar` (36), `btn-nouvelle` (36), `carte-compte` (36), `compte` (33), `ico` (78), `marque` (2), `nav` (36), `side` (36), `side-haut` (36), `side-lib` (35), `side-sep` (36), `side-vide` (2)
- l.40 héros : `heros` (12), `lueur` (0), `salut` (12)
- l.46 champ de question : `badge-sources` (10), `champ` (46), `champ-pied` (10), `envoyer` (44), `micro` (44)
- l.58 suggestions : `puce` (10), `puces` (10)
- l.63 frise : `a-confirmer` (0), `frise` (5), `frise-tete` (5)
- l.70 téléphone : `ico` (78), `tel` (0), `tel-barre` (0)
- l.75 couleurs du logo, nommées (SVG officiels, 14/10) : forêt #1F3D2B, sauge #5E8A5A, sauge du logo sombre #7FA176, sauge claire #CFDCC6, ocre #E8B04B, crème #F4F1E8 : `grain` (43)
- l.79 frise en jalons : `dans` (1), `date` (5), `jalon` (5), `jalons` (5), `proche` (5), `pt` (5), `quoi` (5)
- l.90 raccourcis vers les pages (calendrier vide, 14/10) : `raccourci` (1), `raccourci-ico` (1), `raccourci-lien` (1), `raccourci-texte` (1), `raccourci-titre` (1), `raccourcis` (1)
- l.99 carte de compte avec réglages (commentaire de Matteo, 14/10) : `avatar` (36), `carte-compte` (36), `ico` (78)
- l.106 état retour : historique et compteurs (14/10) : `badge-j` (0), `hist` (33), `hist-groupe` (33), `hist-tete` (33), `ico` (78), `nav` (36)
- l.116 conversation (14/10) : grande surface de lecture claire, champ dans un socle vert en bas : `actif` (30), `arreter` (2), `attente-note` (0), `bulle-moi` (36), `claire` (36), `claire-tete` (4), `cours` (2), `etape` (2), `etapes` (2), `faite` (4), `fil` (36), `fil-col` (18), `hist` (33), `lecture` (54), `lecture-tete` (18), `marque` (2), `reflet` (2), `socle` (0)
- l.144 réponse de Claire (14/10) : `actions-rep` (28), `champ-ligne` (36), `essentiel` (30), `fondu-bas` (36), `ico` (78), `inter` (22), `pastille` (26), `sources-ligne` (26), `src` (28), `texte` (32), `verifie` (30)
- l.163 cartes de formation dans une réponse (14/10) : `carte-f` (8), `cartes-f` (8), `etiq` (3), `etiqs` (3), `fait` (8), `faits` (8), `form-tete` (4), `garder` (10), `lieu` (8), `note-chiffres` (8), `vide` (2), `vue-bascule` (0)
- l.186 l'historique défile, la carte de compte reste en bas : `carte-compte` (36), `hist` (33), `side` (36)
- l.189 marque-page gardé : seulement le remplissage (Matteo, 14/10) : `garder` (10)
- l.192 tableau comparatif (14/10) : `manque` (0), `nb` (0), `tab-boite` (0), `tab-f` (0)
- l.204 fiche formation (14/10) : `bloc-f` (0), `btn-f` (2), `carte-f` (8), `fait` (8), `fiche` (2), `fiche-corps` (0), `fiche-pied` (2), `fiche-tete` (2), `grille-faits` (0), `lieu-f` (2), `ligne` (2), `ouverte` (1), `plein` (14), `sur` (2), `tab-f` (0)
- l.228 fiche formation v2 : des repères visuels plutôt que des paragraphes (14/10) : `anneau` (2), `barre-empilee` (2), `der` (2), `etiq` (3), `f-acces` (2), `f-carte` (2), `f-entete` (2), `f-promo` (2), `f-section` (2), `f-vide` (2), `fait` (8), `fiche-corps2` (2), `info` (2), `legende` (2), `tendance` (2), `tendance-lib` (2)
- l.262 Cas sensibles : encart d'aide, crise, phrase douce (15/10) : `aide` (6), `aide-autour` (4), `aide-sous` (4), `aide-titre` (6), `appel` (6), `appel-btn` (6), `appel-txt` (6), `appels` (6), `deux` (1), `doux` (2), `liste` (8), `mention` (2)
- l.281 Pannes : réponse incomplète, connexion perdue, Claire indisponible, réponse arrêtée (15/10) : `btn-reessayer` (8), `lien-discret` (0), `panne` (6), `panne-txt` (6)
- l.289 Signaler : feuille ou fenêtre, et confirmation (15/10) : `actions-rep` (28), `annuler` (4), `btn-sig` (4), `choix` (2), `choix-l` (2), `envoyer-sig` (4), `ico` (78), `pris` (2), `signal` (4), `signal-champ` (2), `signal-lib` (2), `signal-mention` (2), `signal-pied` (4), `signal-sous` (4), `signal-tete` (4), `signale` (2), `toast` (4), `voile` (4)
- l.312 Mes possibilités : frise par années (15/10) : `actif` (30), `appareil` (0), `astuce` (2), `barre` (2), `barre-x` (4), `btn-claire` (4), `but` (2), `carrousel` (2), `ecole` (2), `frise-an` (2), `frise-dom` (2), `frise-fond` (2), `frise-p` (2), `garder` (10), `legende-p` (2), `licence` (4), `lieu-p` (2), `ligne-p` (2), `mini-carte` (2), `nav` (36), `piste` (2), `plein` (14), `pointille` (2), `poss` (14), `poss-tete` (11), `regle` (2), `suite-p` (2), `suite-tel` (2), `vide-p` (2)
- l.373 Vérifié ouvert : ce qui a été vérifié (15/10) : `fixe` (2), `sans` (2), `verif-ligne` (4), `verif-liste` (4), `verif-panneau` (4), `verif-resume` (4), `verif-titre` (4)
- l.389 Échéances : prochaine étape, frise de l'année, mois par mois (15/10) : `actuel` (2), `annuler-t` (2), `bl` (6), `btn-pe` (10), `btn-refaire` (2), `coche` (6), `creux` (10), `ech-date` (3), `ech-ligne` (6), `ech-page` (26), `ech-quand` (3), `ech-quoi` (6), `ech-tete` (2), `ech-titre` (6), `faite` (4), `fe-auj` (2), `fe-barre` (2), `fe-lib` (2), `fe-ligne` (2), `fe-m` (2), `fe-mois` (2), `fe-piste` (2), `filtre` (4), `filtres` (4), `frise-e` (2), `liste-e` (6), `mob` (3), `mois-e` (6), `note-e` (2), `passe` (2), `pe-actions` (10), `pe-date` (10), `pe-j` (0), `pe-lib` (10), `pe-quand` (5), `pe-quoi` (10), `plein` (14), `prochaine` (10), `ps` (6), `re` (6), `tag-e` (6), `toast` (4)
- l.455 Rendez-vous : lieu, créneau, ce que Claire transmet ; confirmation ; pas encore ouvert (15/10) : `avec-r` (0), `barre-r` (5), `bloc-r` (14), `btn-lien` (19), `btn-r` (17), `btn-reserver` (8), `champ-r` (5), `clair` (2), `conv-choix` (8), `creme` (3), `heure` (8), `heures` (8), `jour` (6), `jours` (6), `lien-r` (8), `note-r` (10), `option-r` (2), `options-r` (2), `porte` (0), `portes` (0), `rdv-blocs` (3), `rdv-grille` (3), `recap-date` (3), `recap-lib` (3), `recap-liste` (3), `recap-r` (3), `resume-actions` (17), `resume-r` (12)
- l.524 Rendez-vous, suite : choix du CIO par la ville, en revenant, échange avec l'équipe (15/10) : `av-r` (2), `bloc-tete-r` (8), `complet` (2), `dist` (4), `ico` (78), `jm` (2), `jsem` (2), `lien-r` (8), `lieu-r` (4), `lieux-r` (4), `ligne-r` (2), `mois-nav-r` (2), `mois-r` (2), `option-r` (2), `ville-aide` (0), `ville-r` (4), `visio` (4)
- l.559 Réglages : vous, lecture, vos données ; tout effacer ; texte très grand (15/10) : `btn-r` (17), `bulle-moi` (36), `donnees-r` (5), `essentiel` (30), `fort` (5), `inter` (22), `inter-r` (5), `lecture` (54), `lien` (4), `pile` (5), `prenom-r` (5), `regl-bloc` (5), `regl-carte` (5), `regl-col` (2), `regl-grille` (2), `regl-ligne` (5), `segment-r` (5), `texte` (32), `tg-o` (1), `tg-t` (1)
- l.592 Accueil : rendez-vous dans vos dates, recherche dans l'historique (15/10) : `actif` (30), `cherche-clair` (1), `cherche-hist` (1), `res-carte` (1), `res-cartes` (1), `res-lib` (1), `resultats-hist` (1)

## Styles en ligne portés par au moins 3 écrans retenus

| Écrans | Déclarations |
|---|---|
| 43 | `color: #CFDCC6` |
| 40 | `display: flex` |
| 39 | `width: 44px; padding: 0; justify-content: center` |
| 38 | `opacity: .14` |
| 37 | `position: relative` |
| 36 | `position: relative; overflow: hidden; background: linear-gradient(165deg, #2A4C37 0%, #1F3D2B 42%, #182F21 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.09), 0 1px 2px rgba(31,61,43,.18), 0 18px 40px -18px rgba(31,61,43,.45)` |
| 36 | `height: 27px; width: 117px` |
| 36 | `position: relative; box-shadow: inset 0 -1px 0 rgba(31,61,43,.12), 0 6px 16px -8px rgba(0,0,0,.5)` |
| 36 | `background: rgba(244,241,232,.08); box-shadow: inset 0 1px 0 rgba(255,255,255,.08)` |
| 36 | `position: relative; background: rgba(244,241,232,.1)` |
| 36 | `position: relative; padding: 6px 6px 6px 10px; background: rgba(244,241,232,.07); box-shadow: inset 0 1px 0 rgba(255,255,255,.07)` |
| 36 | `flex: 1; min-width: 0; display: flex; align-items: center; gap: 9px; color: inherit; text-decoration: none` |
| 36 | `border-radius: 30px` |
| 36 | `width: 44px; height: 44px; color: #1F3D2B` |
| 36 | `width: 44px; height: 44px; flex: none` |
| 35 | `color: #F4F1E8` |
| 34 | `background: #5E8A5A; font-size: 15px` |
| 33 | `padding: 0; color: #CFDCC6` |
| 33 | `padding-top: 25px` |
| 25 | `margin: 0` |
| 24 | `width: 1280px; height: 860px; background: #F4F1E8; padding: 12px; display: flex; gap: 12px; font-family: 'Atkinson Hyperlegible Next', system-ui, sans-serif; color: #1F3D2B` |
| 22 | `flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px` |
| 21 | `flex: none; height: 60px; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 0 6px; border-bottom: 1px solid #EDE8DC` |
| 20 | `font-size: 18px` |
| 19 | `font-size: 16px` |
| 18 | `width: 44px; height: 44px` |
| 18 | `position: absolute; width: 760px; height: 170px; left: 50%; margin-left: -380px; bottom: -70px; border-radius: 50%; background: radial-gradient(closest-side, rgba(94,138,90,.38), rgba(232,176,75,.26) 45%, rgba(232,176,75,0)); filter: blur(18px)` |
| 18 | `position: absolute; left: 0; right: 0; bottom: 22px; display: flex; justify-content: center; padding: 0 24px` |
| 18 | `width: 720px; max-width: 100%; position: relative; padding: 10px 10px 10px 20px; flex-direction: row; gap: 10px; border: 1px solid #DAD5C6; box-shadow: 0 0 0 6px rgba(94,138,90,.10), 0 18px 40px -16px rgba(31,61,43,.35)` |
| 18 | `width: 390px; height: 844px; background: #F4F1E8; padding: 8px; display: flex; flex-direction: column; gap: 8px; font-family: 'Atkinson Hyperlegible Next', system-ui, sans-serif; color: #1F3D2B` |
| 18 | `margin: 0; flex: 1; min-width: 0; text-align: center; font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis` |
| 18 | `margin: 0; max-width: 88%; font-size: 15.5px` |
| 18 | `height: 130px` |
| 18 | `position: absolute; width: 440px; height: 150px; left: 50%; margin-left: -220px; bottom: -60px; border-radius: 50%; background: radial-gradient(closest-side, rgba(94,138,90,.38), rgba(232,176,75,.26) 45%, rgba(232,176,75,0)); filter: blur(16px)` |
| 18 | `position: absolute; left: 10px; right: 10px; bottom: 28px` |
| 18 | `position: relative; width: auto; padding: 8px 8px 8px 16px; flex-direction: row; gap: 8px; border: 1px solid #DAD5C6; box-shadow: 0 0 0 5px rgba(94,138,90,.10), 0 16px 34px -14px rgba(31,61,43,.35)` |
| 18 | `height: 24px; font-size: 16px` |
| 18 | `margin: 0; flex: 1; min-width: 0; text-align: center; font-size: 15px; font-weight: 700` |
| 17 | `width: 390px; height: 844px; position: relative; overflow: hidden; background: #F4F1E8; padding: 8px; display: flex; flex-direction: column; gap: 8px; font-family: 'Atkinson Hyperlegible Next', system-ui, sans-serif; color: #1F3D2B` |
| 15 | `flex: none; height: 60px; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 0 6px; border-bottom: 1px solid #EDE8DC; position: relative; z-index: 3; background: #FBF9F3` |
| 14 | `flex: 1; min-width: 0; display: flex; flex-direction: column` |
| 13 | `width: 1280px; height: 860px; position: relative; overflow: hidden; background: #F4F1E8; padding: 12px; display: flex; gap: 12px; font-family: 'Atkinson Hyperlegible Next', system-ui, sans-serif; color: #1F3D2B` |
| 12 | `font-size: 15.5px` |
| 10 | `opacity: .16` |
| 10 | `font-size: 13px` |
| 9 | `padding-bottom: 118px` |
| 9 | `gap: 22px` |
| 8 | `display: block; color: inherit; text-decoration: none; min-width: 0` |
| 8 | `padding: 22px 18px 116px; gap: 22px` |
| 8 | `border: 0; background: none; padding: 0; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer` |
| 7 | `margin-top: 2px` |
| 7 | `position: absolute; left: 0; right: 0; top: 0; height: 70px; background: linear-gradient(#FBF9F3 20%, rgba(251,249,243,0)); pointer-events: none; z-index: 2` |
| 6 | `background: #5E8A5A` |
| 6 | `flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 40px; background: linear-gradient(165deg, #2A4C37 0%, #1F3D2B 40%, #182F21 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.09), 0 1px 2px rgba(31,61,43,.18), 0 18px 40px -18px rgba(31,61,43,.45)` |
| 6 | `position: absolute; width: 520px; height: 520px; left: -160px; top: -220px; border-radius: 50%; background: rgba(127,161,118,.22); filter: blur(90px)` |
| 6 | `position: absolute; width: 620px; height: 300px; left: 50%; margin-left: -310px; top: 400px; border-radius: 50%; background: radial-gradient(closest-side, rgba(246,205,120,.55), rgba(232,176,75,.22) 55%, rgba(232,176,75,0)); mix-blend-mode: screen; filter: blur(30px)` |
| 6 | `backdrop-filter: blur(6px); border-style: none` |
| 6 | `height: 196px; flex: none` |
| 6 | `height: 25px; width: 109px` |
| 6 | `grid-template-columns: minmax(0,1fr) auto; gap: 10px 8px; padding: 14px 8px 12px 14px` |
| 6 | `white-space: nowrap` |
| 6 | `gap: 4px` |
| 6 | `max-width: 760px` |
| 5 | `font-size: 58px; text-align: center; position: relative` |
| 5 | `width: 680px; position: relative; box-shadow: 0 0 0 1px rgba(255,255,255,.5) inset, 0 0 0 7px rgba(244,241,232,.10), 0 30px 60px -20px rgba(8,20,13,.55)` |
| 5 | `list-style: none; margin: 22px 0 0; padding: 0` |
| 5 | `justify-content: flex-end; padding-bottom: 118px` |
| 5 | `padding: 22px 18px 116px; gap: 22px; justify-content: flex-end` |
| 5 | `grid-template-columns: 1fr; gap: 12px; padding: 20px 18px 18px; border-radius: 22px` |
| 5 | `font-size: 32px` |
| 5 | `font-size: 14.5px` |
| 5 | `margin-top: 4px` |
| 5 | `font-size: 14px` |
| 5 | `font-size: 17px` |
| 4 | `width: 390px; height: 844px; background: #F4F1E8; padding: 8px; display: flex; font-family: 'Atkinson Hyperlegible Next', system-ui, sans-serif` |
| 4 | `flex: 1; display: flex; flex-direction: column; background: linear-gradient(165deg, #2A4C37 0%, #1F3D2B 40%, #182F21 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.09), 0 18px 40px -18px rgba(31,61,43,.45)` |
| 4 | `position: absolute; width: 360px; height: 360px; left: -140px; top: -160px; border-radius: 50%; background: rgba(127,161,118,.22); filter: blur(70px)` |
| 4 | `position: absolute; width: 440px; height: 260px; left: 50%; margin-left: -220px; bottom: -20px; border-radius: 50%; background: radial-gradient(closest-side, rgba(246,205,120,.50), rgba(232,176,75,.20) 55%, rgba(232,176,75,0)); mix-blend-mode: screen; filter: blur(24px)` |
| 4 | `position: relative; height: 60px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 6px` |
| 4 | `width: 44px; height: 44px; color: #F4F1E8` |
| 4 | `position: relative; flex: 1; display: flex; flex-direction: column; gap: 22px; padding: 30px 18px 0` |
| 4 | `font-size: 40px` |
| 4 | `position: relative; flex: none; padding: 0 10px 28px; display: flex; flex-direction: column; gap: 12px` |
| 4 | `overflow: hidden; margin-right: -10px` |
| 4 | `border-style: none` |
| 4 | `padding: 14px 12px 10px 16px; gap: 10px; box-shadow: 0 0 0 1px rgba(255,255,255,.5) inset, 0 0 0 6px rgba(244,241,232,.10), 0 24px 50px -20px rgba(8,20,13,.6)` |
| 4 | `font-size: 16px; height: 46px` |
| 4 | `padding: 22px 18px; gap: 22px` |
| 4 | `grid-column: 1 / -1; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-right: 6px` |
| 4 | `width: 44px; height: 44px; color: #1F3D2B; margin-right: -8px` |
| 4 | `background: #B9CDAC` |
| 4 | `background: #E3C98B` |
| 4 | `background: #CFC6AE` |
| 4 | `background: transparent` |
| 4 | `gap: 6px` |
| 4 | `width: auto; flex: 1; height: 60px` |
| 3 | `display: flex; align-items: center; gap: 14px; padding: 12px 14px; border-radius: 16px; background: #FBF9F3; color: #1F3D2B; text-decoration: none; box-shadow: 0 10px 24px -14px rgba(0,0,0,.6); padding-right: 17px; padding-left: 17px; margin-right: 0px; margin-left: 0px; margin-top: 11px; margin-bottom: 11px` |
| 3 | `width: 12px; height: 12px; flex: none; border-radius: 99px; background: #E8B04B; box-shadow: 0 0 0 4px rgba(232,176,75,.25)` |
| 3 | `flex: 1; display: flex; flex-direction: column; gap: 1px` |
| 3 | `font-size: 12px; font-weight: 700; letter-spacing: 0.05em; color: rgb(122, 84, 16)` |
| 3 | `font-size: 16px; font-weight: 700` |
| 3 | `color: #1F3D2B` |
| 3 | `flex: 1; min-height: 0; overflow: hidden; padding: 18px 16px 20px; display: flex; flex-direction: column; gap: 14px` |
| 3 | `position: absolute; left: 0; right: 0; bottom: 0; height: 90px; background: linear-gradient(rgba(251,249,243,0), #FBF9F3 85%); pointer-events: none` |
| 3 | `gap: 18px` |
| 3 | `flex: 1; min-height: 0; overflow: hidden; position: relative; padding: 16px 16px 100px; display: flex; flex-direction: column; gap: 20px` |
| 3 | `flex: 1; min-height: 0; overflow: hidden; position: relative; padding: 16px 16px 20px; display: flex; flex-direction: column; gap: 20px` |
| 3 | `display: flex; align-items: center; gap: 8px; align-self: stretch` |
| 3 | `flex: 1; width: auto` |
