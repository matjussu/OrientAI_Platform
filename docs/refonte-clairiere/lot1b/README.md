# Lot 1b de la refonte Clairière : la conversation et Vérifié

Ordre 2026-10-15-1840, sous-lot 1b. Branche `feat/clairiere-lot1b`, PR vers `refonte/clairiere`. Côté moteur, M1
(PR #275 du dépôt OrientIA, ajouts seulement) est fusionné et déployé par Matteo le 15/10 (merge 094f628) ; M2 (#276,
signalements) attend le 1c.

## Ce que le sous-lot pose

- Écrans 2.1 (Claire réfléchit), 2.2 (réponse simple), 2.3 (réponse avec formations), 6.1 (Vérifié ouvert), 6.2
  (absence), ordinateur et téléphone, sur la route `/conversation/[id]` (conversations locales). L'accueil y mène après
  la première question ; la page lance le tour.
- Modèle d'affichage d'une réponse (`src/lib/clairiere/reponse.ts`, contrats C1 à C4) et corps
  (`corps.ts` : essentiel, intertitres, puces, sources), testés sur des réponses réelles et sur les vecteurs rejoués.
- Cartes de formation (2.3, `Cartes.tsx`) : sans coût, sélectivité ni prépa intégrée (Q16, décision Matteo 12739). Le nom
  ouvre le panneau de fiche, parcourable sur toute la liste ; signets nommés par formation.
- Titre court des conversations par le relais (`POST /api/v1/titre`, Q17, décision Matteo 12739) : neutre jusqu'à la fin
  du premier tour, neutre pour toujours après une crise. Mesures et coût dans `docs/refonte-clairiere/lot1/1A.md`.
- Exposants de source (Q15 C, décision Matteo 12769) : le texte reste tel que Claire l'écrit, les pastilles viennent de
  « Sources : ». Comparaison contre une référence dérivée (ci-dessous). C6 (`done.rendu`) au BACKLOG.
- Écouter (synthèse du navigateur) et dictée (micro, accueil et conversation) : les deux boutons étaient sans effet.
- Mouvement (charte du prototype, arbitrage Jarvis du 15/10 22h14) : éclosion et reflet de l'étape en cours ; étapes qui
  apparaissent ; à l'arrivée d'un tour joué en direct, repli des étapes puis cascade de la réponse ; un seul symbole qui
  descend d'étape en étape et se pose sur Vérifié. Mouvement réduit : fondu, symbole posé sans trajet. Une conversation
  relue depuis le stockage ne bouge pas. Le passage accueil vers conversation est un sous-lot « mouvement » à part, avant
  la bascule.
- Retrait de l'ancienne conversation de fb1ca08 (composants `chat/`, `/recit`, 8 baselines de `visual.spec.mjs`) :
  4 639 lignes, fichiers gardés et raisons dans le commit 9e49d48.

## Référence dérivée (accord Jarvis du 15/10 21h12)

Quand une décision retire un élément de l'atelier (exposants Q15, faits Q16), l'écran est comparé à l'artboard moins ces
seuls éléments (`derivation` dans `ecarts-acceptes-lot1.json`, `deriver` dans `references.mjs`). L'originale reste
intacte ; la dérivée a sa propre empreinte. `derivation.verif.mjs` exige, pour chaque écran dérivé : 0 pixel contre la
dérivée, un rouge si l'on retire un élément de trop, un rouge pour chaque retrait déclaré qu'on omet. Ce dernier témoin
a montré quatre retraits sans effet visible (6.1 ordinateur et téléphone, exposants et note de 2.3 téléphone, hors de la
fenêtre ou sous le panneau) : retirés des déclarations, pour qu'elles restent minimales. Écrans dérivés : 2.2 ordinateur
et téléphone (exposants), 2.3 ordinateur (exposants, 3e fait, deux étiquettes, phrase « Coût » de la note), 2.3
téléphone (3e fait).

## Mesures (15/10, build de production, port 3141, compte strict)

| Étape | Résultat |
|---|---|
| Gate statique (`verify-web.sh`) | typecheck, lint, 313 tests (314 après fusion du 3b), build : 4 sur 4 |
| Conformité, tous lots (0, 1a, 1b, 3a, 3b) | 34 sur 34 après fusion de refonte/clairiere (8709441) ; 29 sur 29 sur six passages complets de suite avant la fusion |
| Conformité 1b | 10 sur 10 ; 2.1 seul a des zones (titre neutre 12739, symbole animé à l'ordinateur 21h12) : 9 723 et 6 280 pixels différents, 0 hors zone (PIL) |
| Leviers | luminosité, 1 px, `bulle_lot1` : chacun rouge sur les 10 écrans du 1b |
| Témoins de dérivation | 17 contrôles verts sur 4 écrans dérivés |
| `conversation-mouvement.verif.mjs` (nouveau) | 20 contrôles verts, image par image : étape qui arrive (opacité 0, 6 px), repli (122 à 0 px en 19 images, jamais avec la réponse), cascade (4e bloc à 0 pendant 320 ms), symbole (9 images entre deux places, repos à 0,00 px, pose sur l'image du badge à 24,00 px, éclosion arrêtée, puis retiré) ; réduit : ni repli, ni décalage, ni cascade, ni éclosion, fondu visible. Témoin `CLAIRIERE_TEMOIN=sans_mouvement` : les 6 contrôles de mouvement rouges |
| `conversation-a11y.verif.mjs` (nouveau) | 20 contrôles verts : axe 0 violation sur Claire réfléchit, réponse arrivée, Vérifié ouvert, ordinateur et téléphone ; noms des contrôles ; 0 erreur console. Rouge avant correctif : `heading-order` (4) |
| `eclosion.mesure.mjs` (nouveau) | overflow hidden ne rogne pas l'éclosion : 121 images, une rangée d'anticrénelage hors boîte en visible (12 à 15 pixels physiques) ; témoin soleil x7 : 1 042 pixels |
| Harnais `accueil` et `coquille` | 24 et 32 contrôles verts |
| Tests unitaires ajoutés | reponse, corps, titre, symbole animé, témoin du client de prod (fb1ca08) devant un done M1, route du titre, Écouter, dictée, decouper ; panneau porté sur les cartes |
| Dépense | au plus 0,0016 USD (10 appels de titre) ; 0 tour du moteur (voir Reste) |

Planches (atelier, site, écarts ; pour les écrans dérivés, l'artboard d'origine en tête) : `planche-<écran>.png` dans ce
dossier. Vidéos du mouvement (normal, réduit) : `~/projets/_orientai-ref/clairiere-lot1-1b/video/`.

Oracle vision :

```json
{
  "captures": ["docs/refonte-clairiere/lot1b/planche-Conv-1-attente-ordi.png", "planche-Conv-1-attente-tel.png", "planche-Conv-2C-reponse-ordi.png", "planche-Conv-2C-reponse-tel.png", "planche-Conv-3-formations-ordi.png", "planche-Conv-3-formations-tel.png", "planche-Ver-1-ouvert-ordi.png", "planche-Ver-1-ouvert-tel.png", "planche-Ver-2-absence-ordi.png", "planche-Ver-2-absence-tel.png"],
  "reference": "docs/refonte-clairiere/atelier, écrans 2.1, 2.2, 2.3, 6.1, 6.2 ; dérivées Q15 et Q16",
  "score": 0.97,
  "verdict": "pass",
  "differences": [
    { "zone": "2.1, titre de la conversation", "attendu": "titre reformulé dès l'attente", "constate": "« Conversation » jusqu'à la fin du premier tour", "gravite": "mineur, décision Matteo 12739, zone déclarée" },
    { "zone": "2.1 ordinateur, symbole", "attendu": "image figée", "constate": "symbole animé (éclosion)", "gravite": "mineur, accord Jarvis 21h12, zone déclarée" },
    { "zone": "2.2, 2.3, exposants de source", "attendu": "exposants numérotés", "constate": "absents, pastilles tirées de « Sources : »", "gravite": "mineur, décision Matteo 12769, référence dérivée" },
    { "zone": "2.3, cartes", "attendu": "coût annuel, « Non sélective », « Prépa intégrée »", "constate": "absents", "gravite": "mineur, décision Matteo 12739, référence dérivée, lot 2 avec C5" }
  ]
}
```

## Défauts trouvés par la vérification, corrigés

- Le nom des cartes pointait vers `?fiche=`, que rien n'écoutait : il ouvre le panneau (test du panneau porté, rejoué
  sur la version fautive : 12 sur 12 rouges).
- « Écouter » et le micro n'avaient pas d'action (tests rejoués sur la version fautive : 2 sur 2 rouges chacun). Le texte
  lu gardait des espaces devant la ponctuation (« publique , une ») : marques d'emphase retirées sans espace.
- Animations remplies en `both` : chaque bloc gardait une transformation après l'arrivée, donc un contexte d'empilement
  durable. Remplissage `backwards`.
- `globals.css` (fb1ca08) ramène toute animation à 0,001 ms en mouvement réduit, ce qui annulait le fondu prévu par la
  charte : durée rendue sur ces seuls éléments.
- Symbole : sans place dans la marque, le point `::after` se recentrait (1 997 pixels sur 2.1 téléphone) ; posé par
  `translate`, 13 pixels d'anticrénelage. Place gardée, position par `left`/`top`, trajet par FLIP.
- Harnais : le geste de 2.1 n'attendait que la première étape « en cours » et le reste du flux arrivait pendant le
  gardien du défilement (2 rouges sur 8 passages complets). Il attend toutes les étapes de l'artboard : 0 sur 6.
- Atelier : 2.2 téléphone portait deux styles en ligne restés des variantes 2A et 2B (écart de 12 px, badge à 13,5 px) ;
  défaut de génération confirmé et corrigé par Jarvis dans la sauvegarde, fichier recopié (sha256 f823ecdb…).
- Titres des cartes : `h4` sous le `h2` du titre (axe `heading-order`) ; niveau 3 pour les lecteurs d'écran.

## Reste

- Contrôle du done M1 sur une question réelle : pas joué. L'aperçu n'est pas relié au moteur (500 « backend not
  configured ») et le relais de prod m'est refusé par mes permissions. Voir `lot1/1A.md`, section 4.
- Pannes non affichées dans la conversation, question perdue au rechargement : 1c (BACKLOG).
- Rouge intermittent `.hist a.actif` (1 sur 3 passages avant la correction du geste) : ouvert au BACKLOG tant qu'une
  série plus longue ne l'a pas fait taire.

## Ajouté le 16/10, avant la validation (trouvé au sous-lot 1c)

- **Défaut corrigé : toute question posée dans une conversation ouverte était annulée.** La page rappelait
  `setActiveId` à chaque changement de l'objet conversation, et `setActiveId` annule le tour en cours
  (conversations-context) : la 2e, la 3e question finissaient sans réponse (au 1b, la ligne de panne n'était lue par
  aucun composant, donc rien ne se voyait). Seule la 1re question, lancée depuis l'accueil, allait au bout. L'effet
  dépend maintenant de l'existence de la conversation et n'appelle `setActiveId` que si l'identifiant change.
  Témoin `conversation-suite.verif.mjs` (2e et 3e questions, ordinateur et téléphone) : 4 rouges sur la version fautive
  (0734b2d), vert après. Il n'est discriminant qu'avec un flux qui met du temps comme un vrai moteur (400 ms) : avec
  un flux rendu d'un coup, il restait vert sur la version fautive (mesure du 16/10).
- **Rangée des chiffres des cartes : autant de colonnes que de chiffres** (règle des écrans 4.1 et 3.4 de l'atelier,
  accord Jarvis 15/10 23h36). La dérivée de 2.3 téléphone retire le 3e chiffre ET passe la grille à 2 colonnes
  (opération `styler` de la dérivation ; témoin : sans elle, 181 962 pixels rouges). Reste une zone acceptée de 3 px
  sous le champ (y 832 à 835, x 27 à 363, accord Jarvis 16/10 00h08) : avec 2 colonnes les cartes raccourcissent et
  la 4e carte du site remonte sous le fondu, alors que l'atelier téléphone n'a que 3 cartes dans son DOM pour
  « 4 formations ». Gardes : 4 cartes, la 3e finit avant y 809, la 4e commence après ; leviers collés à la zone
  (au-dessus, à droite) rouges. Un trait SOUS le fondu (y 828 ou 836) ne change aucun pixel : le fil n'y transparaît
  pas. Planche de 2.3 téléphone refaite.
- Mesures : 34 sur 34 au compte strict (tous lots), témoins de dérivation verts (le témoin masque maintenant des deux
  côtés un écran dérivé et à zone), harnais accueil, coquille, mouvement, accessibilité et suite verts ; 314 tests.
