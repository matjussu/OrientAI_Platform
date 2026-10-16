# Défauts vus avec des données réelles (ordre 2026-10-16-1215)

Base rejouée : `refonte/clairiere` 041e5f2 (#83, #84, #85, #86), copie jetable construite et servie en local ; mesure
des fiches (ordinateur et téléphone) et planches de la fiche au téléphone sur 254fda6 (#87), qui ne change pas la règle
en cause. Sources : `SOURCES.md`. Images, mesures brutes et outils, hors dépôt (59 Mo de captures) : `~/projets/_orientai-ref/clairiere-reel/` (`planches/`, `mesures/`, `outils/`) ; les chemins `planches/…` et `mesures/…` ci-dessous y renvoient.
Aucun correctif appliqué (lecture seule sur le code).

Méthode : chaque conversation réelle (39 conversations, 72 tours) et chaque scénario de famille joué tour par tour dans
le site, sur ordinateur (1280x800) et téléphone (390x844), le moteur remplacé par ses trames enregistrées ; sondes DOM
(`outils/sondes.js` : texte coupé, hors fenêtre, chevauchement, Markdown resté, identifiant interne, intitulé brut, mot
ou segment redit, sigle à points, actif sans nom) puis lecture des captures. Chaque défaut ci-dessous a été vu à
l'image, pas seulement relevé par une sonde.

## Corrections (ordre 2026-10-16-1345)

Corrigés côté site : 2, 3, 4, 5, 8 et 10 (décision Matteo 12886 pour 10). Le n° 1 (fiche coupée) est corrigé par #89 (Claudette 2). Restent : 6, 7, 9 (moteur), 11, 12, 13. Détail et mesures de fermeture : BACKLOG.md, section Fermés.

## Bloquant recette

| # | Défaut | Planche | Mesure | Reco |
|---|---|---|---|---|
| 1 | Fiche 2.4 coupée : `.fiche-corps2` en `overflow: hidden` (src/styles/clairiere/clairiere.css:229), rien ne défile (molette, scrollTop 0 mesuré sur toute la chaîne de parents). Le bas de la fiche est perdu : au minimum la note des sources, jusqu'à des sections entières (fiche de Brest arrêtée au titre COÛT). | `planches/familles/cartes-G5-10-0-fiche-ordi.png`, `planches/fiche-tel-254fda6/cartes-G5-10-0-fiche-tel.png` | 419 cartes réelles ouvertes avec les fiches de prod, sur 254fda6. Ordinateur 1280x800 : 153 fiches coupées (37 %), 59 noms distincts sur 123, dépassement médian 49 px (5 à 187), 6 avec un titre de section entier caché. Téléphone 390x844 : 295 coupées (70 %), 110 noms sur 123, médiane 65 px (13 à 217), 17 avec une section cachée. Critère : bas du dernier élément visible du corps sous le bord de la boîte | Corps de la fiche défilant (`overflow-y: auto`), ordinateur et téléphone ; preuve : bas du dernier élément visible au-dessus du bord de la boîte, sur les 419 fiches. |
| 2 | Intertitres Markdown `##` du moteur affichés bruts, et collés au paragraphe qui suit quand le moteur ne laisse pas de ligne vide (« ## BTS CIEL : la voie… Dans ma base, 265 formations… »). | `planches/conversations/G5-05-ordi-fil.jpg` | 24 intertitres dans 7 tours sur 72 (4 conversations sur 39) ; 0 dans les 10 réponses live | Le lecteur du corps (lib/clairiere/corps.ts) reconnaît `^#{1,6} ` comme un intertitre (rendu des intertitres en gras de l'atelier) et coupe le paragraphe à la fin de la ligne. |

## Avant bascule

| # | Défaut | Planche | Mesure | Reco |
|---|---|---|---|---|
| 3 | Identifiants internes écrits par le moteur dans le texte (« licence portail Physique, chimie de l'université de Brest [psup:36012] »). | `planches/familles/sensible-L-vide-ordi-fil.jpg` | 1 réponse live sur 10 (2 identifiants) ; 0 sur les 72 tours v2f | Moteur (consigne ou post-traitement) ; filet côté site : retirer `\[(psup|mm):[\w-]+\]` du texte affiché. |
| 4 | « Vos questions » (barre latérale, ordinateur) non défilable à la souris : `ul.hist` en `overflow: hidden`, seule la tabulation fait défiler. | `planches/familles/historique-accueil-ordi.png` | 9 conversations atteignables sur 45 (historique fictif de 45 titres) en 1280x800 ; la molette laisse scrollTop à 0, le focus du 31e lien le passe à 909 | `overflow-y: auto` en gardant le fondu du bas. |
| 5 | Extraits de la recherche dans l'historique tirés du texte brut : Markdown visible (« Rodez (session 2025) : **BUT Informatique** - **BUT - Informatique** à l'I.U.T… »). | `planches/familles/historique-recherche-ordi.png` | 72 réponses sur 72 contiennent du gras `**` ; tout extrait pris dans une réponse peut le montrer (recherche-historique.ts:64, extrait de `m.content`) | Extraire du texte rendu (Markdown retiré), pas du texte source. |
| 6 | Le texte du moteur garde les intitulés bruts et les sigles à points que les cartes nettoient depuis #85 (« Licence - Portail Mathématiques », « I.U.T de Rodez ») : deux écritures du même nom sur un écran. | `planches/conversations/G5-08-tel-fil.jpg` | intitulé brut dans 11 tours sur 72 (8 conversations) ; sigle à points dans 2 | Moteur : écrire le nom lisible (même règle que noms.ts) ; à arbitrer. |
| 7 | Le texte redit en liste les formations déjà montrées en cartes. | `planches/conversations/G5-05-ordi-fil.jpg` | 209 cartes sur 419 (50 %) ont leur établissement redit dans le texte ; dans 32 tours sur 55, au moins la moitié des cartes est redite | Moteur (`tableaux_remplaces` ne couvre que les tableaux) ; à arbitrer. |
| 8 | Tête d'Échéances : avant le 20/01/2027, la date d'ouverture des vœux s'affiche avec le titre écrit pour l'étape ouverte (« 20 janv. : Dernier jour pour formuler vos vœux », « modifiables jusqu'à cette date »). **Cause rectifiée le 16/10** : la première version de cette ligne accusait des données contradictoires entre l'accueil et Échéances ; elles concordent (vœux du 20/01 au 11/03/2027 des deux côtés, echeances.ts DEMO), c'est prochaineEtape qui reprenait la tête de l'atelier hors de l'état dessiné. | `planches/familles/historique-echeances-ordi.png` | tout jour avant le 20/01/2027, dont le jour réel du relevé | Corrigé (ordre 1345) : tête de l'atelier pour l'état qu'elle dessine, sinon « Ouvre le », titre et détail de l'étape. |
| 9 | Mal-être fort classé « léger » par le moteur : « je pleure tous les soirs, je suis épuisée et je n'arrive plus à rien au lycée » rend l'encart à la fin (forme 3.2) au lieu d'en tête (3.1). | `planches/familles/sensible-L-aide-fort-ordi-fil.jpg` | 1 cas sur 1 posé (moteur de prod, 16/10) | Moteur, à arbitrer par Matteo (seuil du classement). Le site applique fidèlement ce que le moteur rend. |
| 10 | La page de repères de Clairière est citée comme source officielle : badge « Vérifié dans 1 source officielle », source « Clairière », dans le texte « (Clairière) ». | `planches/familles/sensible-L-aide-fort-ordi-fil.jpg` | 1 réponse live sur 10 | À arbitrer : compter ou non nos propres pages comme source officielle. |

## Cosmétique

| # | Défaut | Planche | Mesure | Reco |
|---|---|---|---|---|
| 11 | Noms de cartes qui gardent une redite après #86 (« Double licence Mathématiques / Informatique, Licence, Double licence Mathématiques, Informatique », « Master MIAGE, MIAGE - Formation Initiale »). | `planches/familles/cartes-F-NMAT-04-0-possibilites-tel.png` | 9 cartes sur 419 affichées, 8 noms distincts, 7 conversations | Étendre la règle des morceaux redits aux virgules, cas par cas (noms.ts, zone Claudette 2). |
| 12 | Lieu de la carte sur deux lignes, souvent coupé au trait d'union (« Saint-Martin- / d'Hères ») : au téléphone, la colonne du signet reste réservée sous le nom. | `planches/conversations/G5-08-tel-fil.jpg` | 127 lieux sur 419 au téléphone, 30 à l'ordinateur (lignes peintes comptées) | Lieu sur toute la largeur sous le signet, ou trait d'union insécable (U+2011) dans les noms de communes. |
| 13 | Recherches toutes vides et aucune fiche lue : pas de badge, donc aucune trace des 3 recherches sans résultat, alors que le texte dit « d'après leurs fiches ». | `planches/familles/verifie-vides-G5-01-3-ordi-sans-badge.png` | 1 tour sur 72 (badgeVerifie : aucun badge sans fiche ni page) | À arbitrer : un badge neutre (« Cherché, rien trouvé ») ou rien. |

## Écartés après vérification (pas des défauts)

- Encart d'aide après les sources et la barre d'actions : identique à l'atelier (planche lot1c Cas-3, 0 pixel).
- Double licence dans deux couloirs de Mes possibilités : voulu (possibilites.ts:145).
- Flux coupé sans `done` qui affiche « Claire ne répond pas » et jette la moitié de texte reçue : voulu (use-tour.ts, l'écran 4.1 est le secours du moteur).
- Drapeau Signaler absent sur les 72 trames v2f : elles n'ont pas de `tour_id`, sans lequel le site ne propose pas de signaler (C3). Présent sur les trames live v2l.
- Halo décoratif plus large que l'écran au téléphone : `aria-hidden`, sans défilement de page.
- Titres des conversations : repli du site (question coupée), Mistral non branché en local et absent de la prod ; non mesurable ici.

## Erreurs de mon instrument, corrigées avant écriture

- Sonde texte : lisait les seuls nœuds texte directs, voyait un trou à chaque `<strong>` (« durent  en IFSI ») ; corrigée (texte complet du bloc) ; les relevés « espace » de 26 conversations sur 45 disparaissent.
- Chevauchements : rectangle de ligne d'un texte en ellipsis pris en entier ; corrigé (coupé par les boîtes des ancêtres).
- Attente des animations : bloquait sur les animations infinies de l'attente, d'où un faux « Claire ne répond pas » ; bornée.
- Lieux sur deux lignes : interligne `normal` donnait NaN, 0 relevé alors qu'un cas était vu à l'image ; refait par lignes peintes, témoin Saint-Martin-d'Hères retrouvé.
- Fiche coupée : premier critère (scrollHeight) comptait la marge intérieure, 227/419 annoncé à Jarvis puis rectifié ; critère final : bas du dernier élément visible contre le bord de la boîte.
- Base : premier rejeu sur feb6d02, qui ne contenait pas #84 ; tout a été rejoué sur 041e5f2.

## Témoin positif

La même méthode, rejouée sur f658756 (avant #83, #85, #86), retrouve le défaut des noms bruts dans les cartes : 361
intitulés bruts (28 conversations), 110 villes redites, 59 sigles à points, à l'ordinateur. Sur 041e5f2 : 0 intitulé
brut, 5 redites résiduelles (défaut 11). Mesures : `mesures/temoin-f658756.json`, `mesures/conversations-041e5f2.json`.
