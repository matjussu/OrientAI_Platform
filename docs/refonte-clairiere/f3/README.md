# F3 : fond de carte de la fiche (16/10/2026, Claudette 2)

Ordre : lot 2 (2026-10-15-2322), reprise de Jarvis du 16/10 18h05 (Matteo 12921). Décision appliquée : lot2/README.md
section 5, confirmée par Jarvis le 16/10 à 18h07.
- La vignette reste le SVG de l'atelier (2.4 à 0 pixel). Elle devient un bouton qui ouvre la vue agrandie du prototype.
- Le vrai fond (MapLibre + PMTiles) n'est que dans la vue agrandie, chargé au geste.
- Pas de « Ouvrir dans Plans » ni d'épingle cliquable : rien n'envoie la position à un tiers sans décision.

Planches : `planche-ordi.png`, `planche-tel.png`. Elles montrent, dans l'ordre : la fiche, la vue ouverte au niveau
France, la vue zoomée sur le lieu, puis le repli sans Blob au niveau France et zoomé (Chromium, fiche du contrat C5-V1).

## Ce qui est posé

- `src/components/clairiere/fiche/CarteAgrandie.tsx` : la vue `carte-grande` du prototype, avec le retour, la ville, le
  zoom - et + sur les trois niveaux du prototype (rapports 1, 6, 34), l'épingle nommée et l'échelle.
  - Ouverture en 240 ms depuis la vignette, puis zoom en 420 ms. En mouvement réduit, la vue s'ouvre directement zoomée.
  - Le contour SVG du prototype s'affiche tout de suite. Le vrai fond le remplace en fondu dès qu'il est prêt.
- `src/lib/clairiere/fond-de-carte.ts` : l'URL du fichier, son empreinte, le style et l'échelle.
  - Le style n'a aucune couche de texte ni d'icône, donc aucune police ni pictogramme à servir. Le seul nom affiché est
    celui de l'épingle, comme dans le prototype.
- MapLibre 6.11.2 (publié le 24/09) est servi depuis `public/vendor/maplibre-gl-6.11.2/`, copie à l'octet de
  node_modules (`fond-de-carte.test.ts`, levier `CLAIRIERE_SABOTAGE=maplibre` : rouge).
  - Raison : son worker se cherche à côté du module, ce que le bundle de Next ne préserve pas.
  - pmtiles 4.5.0 passe par le bundle, dans un morceau à part.
- `next.config.ts` :
  - `connect-src 'self' https://ejzv3ahvid01ign1.public.blob.vercel-storage.com`, l'hôte exact du magasin, sans joker
    (test) ;
  - cache immuable sur le seul dossier versionné de MapLibre.
- Fiche : pendant l'ouverture de la carte, le reste de la fiche est inerte. Échap ferme la carte avant la fiche, et le
  focus revient à la vignette.

## Fichier servi (mesuré le 16/10)

`https://ejzv3ahvid01ign1.public.blob.vercel-storage.com/france-z11-20261015.pmtiles`
- Magasin : store_EJZV3aHVID01ign1, public, cdg1.
- Taille : 487 094 543 octets, sous le plafond de cache de 512 Mo par blob.
- sha256 du fichier servi, lu en entier : `36a1572cb91a…0e574025`, identique à l'extrait local (build Protomaps du
  20261015, zoom 11, bbox -5,3 41,3 9,7 51,2).
- En-tête PMTiles : 127 octets identiques.
- Range 0-126 : réponse 206, Content-Range exact, x-vercel-cache HIT.

## Mesures

Harnais : `verify/clairiere/carte-agrandie.verif.mjs`. Passages : `NAV` x `VUE` x `FOND`, sur le build de prod
(`next start`). Le fond vient du vrai magasin.

| Passage | Résultat |
|---|---|
| Chromium, WebKit, Firefox ; ordinateur et téléphone ; FOND=ok | 19 sur 19 chacun ; fond affiché de 1,2 à 3,1 s après le clic ; axe 0 violation |
| FOND=absent (404), coupe (réseau coupé), invalide (200 HTML) ; Chromium ordi et tel, WebKit et Firefox sur une panne chacun | 17 sur 17 chacun : vue sur le contour, fiche entière, 0 erreur de la page |
| Témoin FOND=vendor (MapLibre en 404) | repli tenu ; « 0 erreur de la page » ROUGE, comme attendu |

Détail des contrôles :
- **Fiche ouverte, vue fermée** : 0 requête au magasin, 0 fichier de MapLibre.
- **Console** : le navigateur écrit lui-même une ligne quand une requête échoue (« Failed to load resource », ou CORS
  sous Firefox), et aucun code de la page ne peut l'empêcher.
  - Le harnais la compte à part, au plus 1 et seulement si elle vise l'hôte du magasin.
  - Le témoin FOND=vendor prouve que ce tri n'excuse pas le reste.
- **Firefox** : la fiche s'ouvre depuis Mes possibilités (`ENTREE=possibilites`). L'état doublé de la conversation n'y
  affiche jamais Claire (attente de 30 s expirée) : c'est un défaut du décor, pas de la fiche.

Coût d'une ouverture (vue ouverte et zoomée, sans autre geste), même valeur dans les trois navigateurs :
- **Magasin** : 6 requêtes, 768 237 octets, toutes en x-vercel-cache HIT, 0 annulée.
- **Avec deux dézooms et deux zooms** : de 1,2 à 3,0 Mo (11 à 22 réponses, toutes HIT). MapLibre annule les tuiles des
  zooms traversés pendant l'animation.
- **Correction déjà faite** : au premier passage, la carte repartait de la France alors que la vue était déjà zoomée :
  32 requêtes annulées sur 55. Elle part désormais du niveau atteint.
- **Hobby** : 10 Go de transfert Blob par mois, soit environ 13 000 ouvertures simples, ou environ 4 000 avec du zoom.
  Une réponse HIT ne compte pas d'opération simple (doc Vercel Blob, usage-and-pricing).

JS téléchargé, mesuré dans Chromium (taille transférée, compression gzip de `next start`, Mes possibilités) :

| | main 69e721a | branche |
|---|---|---|
| Chargement de la page | 313 647 octets | 316 782 octets (+3 135, soit +1 %) |
| Ouverture d'une fiche | 0 | 0 |
| Ouverture de la vue, la première fois | (aucune vue) | 330 151 octets côté serveur : MapLibre 150 454, shared 148 023, worker 6 096, CSS 10 562, pmtiles 15 016 |
| Ouverture suivante | | 0 requête vers /vendor (cache immuable) ; avec l'en-tête par défaut de public/, 5 requêtes 304 |

Ensemble des morceaux JS du build : 1 254 492 octets en 23 fichiers, puis 1 309 109 en 24 (+54 617, dont pmtiles
39 837 hors chargement initial).

Piège de mesure rencontré : `page.route` coupe le cache HTTP de Playwright. Sous doublure, `shared.mjs` semblait
téléchargé deux fois. Compté côté serveur, avec la fiche servie par le relais (cache actif), il ne l'est qu'une fois.
Outils : `_orientai-ref/clairiere-f3/outils/` (poids-js.mjs, relais-journal.mjs).

## Sur la prévisualisation Vercel (commit 5a79a73, 16/10)

Lien de partage Vercel ; le harnais prend `PARTAGE=<lien>` et `BASE=<prévisualisation>`.
- **En-têtes** (lus depuis la page ; la protection anti-bot renvoie 429 au curl) :
  - CSP `connect-src 'self' https://ejzv3ahvid01ign1.public.blob.vercel-storage.com` ;
  - fichiers de MapLibre en `public, max-age=31536000, immutable`, brotli, x-vercel-cache HIT.
- **Octets transférés** (Resource Timing) : MapLibre 156 916, shared 149 200, worker 6 400, CSS 10 350, soit
  322 866 sans pmtiles.
- **Harnais** :
  - Chromium ordinateur et téléphone, FOND=ok : fond affiché en 1,9 s et 0,5 s ; magasin 6 et 8 requêtes, toutes HIT ;
  - FOND=absent : repli tenu, 1 message réseau vers le magasin.
  - Seul rouge, sur la prévisualisation seulement : la barre d'outils `vercel.live` injectée par Vercel, bloquée par
    notre `script-src`. En prod, le contrôle de la bascule a donné 0 erreur console.
  - Deux passages (WebKit téléphone, Chromium en panne) ont d'abord expiré, puis le second rejoué est allé au bout.
    Cause non établie : délai du réseau ou de la protection.

## Ce qui n'est pas mesuré ou pas posé (pour Matteo)

- **Une seule épingle**, celle de la formation. Le prototype pose les lieux de la réponse ; il faudrait les fiches de
  toutes les cartes de la réponse.
- **Carte fixe** : elle ne se déplace qu'aux boutons de zoom, comme le prototype. Un glisser ou un pincer serait un ajout.
- **Lisière de l'extrait** : au niveau France, en vue haute, le bas de l'extrait (41,3° N, sous l'Espagne) se voit comme
  une ligne droite sur la mer.
- **Outre-mer** : pas de vignette, donc pas de carte. C'est la règle 6.4 ; l'extrait ne couvre que la métropole et la
  Corse.
- **Chrome sous Windows** : pmtiles y demande `cache: no-store` (code de FetchSource 4.5.0). Chaque ouverture repasse
  donc par le CDN. Non mesuré sur un vrai Windows.
- **Hors du harnais** : Safari sur iOS réel et les performances d'un téléphone réel. Les mesures viennent de WebKit
  Linux et de SwiftShader.
- **Données** : figées au 15/10/2026, date de l'extrait.
