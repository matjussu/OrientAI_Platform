# Pont de séance

Outil de test, pas un livrable servi (ordre 2026-12-01-1455). Il fait vivre à un compte de test le vrai chemin de
clairiere.eu, dans un navigateur d'ordinateur de 1280 x 860, et rend un objet JSON par geste. C'est l'animateur (Jarvis)
qui le pilote, au nom d'un persona.

## Installer

```
CI=true pnpm install --frozen-lockfile
pnpm exec playwright install chromium
```

`vercel` doit être connecté : le commit servi par le site se lit chez Vercel.

## Gestes

```
node scripts/pont-seance/pont.mjs <geste> --persona <id> --sortie <dossier> [--etat <dossier>] [arguments]
```

| Geste | Ce que fait l'élève | Coût |
|---|---|---|
| `ouvrir` | ouvre clairiere.eu. Relit la version servie | gratuit |
| `question "<texte>"` | tape la question, envoie, attend la fin de la réponse | une question |
| `toucher "<libellé>"` | touche l'élément dont le libellé correspond : exact, puis début, puis contient, accents et casse ignorés. Si le toucher envoie une question (une suggestion de l'accueil), le tour est suivi comme une question | gratuit, sauf s'il envoie une question |
| `retour` | bouton retour du navigateur | gratuit |
| `defiler [bas\|haut]` | fait défiler d'environ un écran | gratuit |
| `regarder` | ne touche à rien, relit l'écran | gratuit |
| `relecture-off` | éteint « Aider à améliorer Claire » et le vérifie au serveur (3 essais) ; `inscrire` l'appelle | gratuit, écrit en base |
| `compte` | relit `/api/v1/moi` (offre, questions restantes, retour le samedi, pause), sans l'adresse, dans `compte` | gratuit |
| `fermer-rouvrir` | ferme l'onglet et revient sur le site. Même navigateur, donc même session | gratuit |
| `possibilites` | ouvre Mes possibilités par le menu | gratuit |
| `offres` | ouvre l'écran des offres tel que l'ouvre la carte du mur (`/offres?depuis=mur`), sans rien choisir | gratuit |
| `inscrire --email <a> --naissance AAAA-MM-JJ --classe <c> --voie <v> --prenom <p>` | crée le compte (voir plus bas) | gratuit, écrit en base |
| `supprimer` | supprime le compte depuis sa propre session, puis vérifie que la session ne marche plus | gratuit, écrit en base |
| `arreter` | ferme le navigateur du persona, sans toucher au compte | gratuit |
| `lire-session-paiement --compte-de-test <persona>` | ouvre /paiement pour le pack, attend les champs de carte de Stripe et lit, sans rien saisir ni cliquer (verrou `verrouillerSaisie`, témoin `PONT_SABOTAGE=garde_saisie`), ce que Stripe rend pour la session : montant, devise, libellé, mode, moyens de paiement, dans `paiement`. Identifiants et secrets masqués. Refusé sans le drapeau égal au persona, ou sur un compte non gratuit ou mineur | crée une session de paiement réelle, qui expire seule ; rien en base pour un majeur |
| `version` | relit seulement la version servie (moteur et site) | gratuit |

Une suite de gestes `toucher` peut ajouter une formation à Mes possibilités, ouvrir une fiche ou reprendre une
conversation. Le persona nomme ce qu'il voit, l'outil le cherche parmi les éléments touchables visibles. Rien ne
correspond : `ok: false`, et `elements` donne ce qui était touchable.

## Sortie

Un objet JSON sur la sortie standard. Code de sortie : 0 réussi, 1 échec, 2 refus de l'outil (argument manquant, geste
interdit).

```
{ geste, persona, ok, capture, captures_attente, texte, duree_s, attente, elements, url, version, erreur }
```

- `capture` : PNG de l'écran à la fin du geste, rangé dans `<sortie>/<persona>/NNN-<geste>.png`. Les numéros suivent
  l'ordre des gestes. Un échec donne `NNN-<geste>-echec.png`.
- `texte` : le texte visible, dans l'ordre du document, un bloc par ligne. Ce qui est caché, transparent ou rogné n'y
  figure pas. Ce qui sort d'une zone qui défile y reste : une réponse longue est entière. Les champs vides donnent
  `[champ : <exemple>]`.
- `attente` (question) : chaque ligne nouvelle des zones d'annonce (étapes, phrases de silence), avec sa seconde depuis
  l'envoi, jusqu'à la fin du flux. Une capture par ligne nouvelle, 12 au plus, et toujours pour les phrases de silence,
  dans `captures_attente`. `flux` donne le statut HTTP et la seconde de fin du flux. Le départ de la question se
  constate par la requête (15 s au plus) ; la réponse s'attend jusqu'à 270 s.
- `elements` : les libellés touchables visibles, à relier au « TOUCHE: » du persona. Deux éléments au même libellé
  donnent « libellé » puis « libellé #2 » : `toucher "libellé #2"` vise le second.
- `version` : moteur (`/health` de prod : version, `src_v2_sha`, consigne, base, cerveau) et site (commit et
  déploiement servis par le domaine, lus chez Vercel). Relue à `ouvrir` et `inscrire`, sinon gardée 10 minutes.

## Inscription

`inscrire` va jusqu'à la demande du code, puis attend, 5 minutes au plus, un fichier `<etat>/<persona>.code` qui
porte les 6 chiffres. Il le lit, l'efface, et finit l'onboarding. Le site impose toutes les étapes : date de naissance,
classe, filière (`--voie`, le libellé tel qu'il s'affiche), prénom. Ensuite :

- il quitte l'écran des offres sans rien choisir ;
- il éteint « Aider à améliorer Claire » (page Mon compte) si la case est montrée, pour qu'aucune conversation de test
  ne soit copiée en relecture ;
- il vérifie par `/api/v1/moi` que le compte est connecté, l'onboarding fini et la relecture éteinte. La sortie porte
  ce que `/api/v1/moi` rend, **sans l'adresse**.

Classes : Seconde, Première, Terminale, BTS, BUT, Prépa, Licence 1, Licence 2, Licence 3, Master 1, Master 2, Autre.

## Garde-fous

- **Un navigateur par persona**, avec son propre profil sur disque : cookies, session et stockage local ne passent
  jamais d'un persona à l'autre. Il reste ouvert entre les gestes, comme l'onglet d'un élève, jusqu'à `arreter`.
- **Le dossier d'état est refusé s'il est dans le dépôt** : il porte des cookies de session. Par défaut :
  `~/.local/state/clairiere-pont`, en droits 700.
- **Gestes refusés** : tout ce qui n'est pas Retour, Annuler ou Fermer sur `/paiement` (aucun paiement validé), la
  déconnexion (elle perdrait la session), la suppression du compte hors du geste `supprimer`.
- Aucune adresse ni aucun code dans la sortie. Les adresses e-mail sont masquées dans `texte`, `elements` et les
  captures (la page Mon compte et l'écran du code les affichent). Levier `PONT_SABOTAGE=adresses` : plus rien n'est
  masqué, pour vérifier que le contrôle (aucun « @ » en sortie) rougit. Le fichier du code est effacé dès sa lecture.
