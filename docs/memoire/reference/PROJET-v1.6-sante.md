# Projet de v1.6 : contrôle santé des valeurs par le modèle (option A), NON POSÉ

Préparé par Claudette 2 le 14/11 à la demande de Jarvis. **À poser seulement sur le go de Matteo pour l'option A.**
Le contrat en vigueur reste la v1.5.

## Ce qui changerait

Section 7, une ligne ajoutée au tableau :

| Barrière | Qui | Quand |
|---|---|---|
| Valeurs nouvelles du tour (changements et propositions) contrôlées par le modèle : un appel SÉPARÉ, Mistral Small UE, dans le fil de l'avis, après le classement et sans toucher son entrée (précédent du 12/11 : étendre la consigne du filtre déplaçait 2 tours sur 155) ; doute ou panne = santé | moteur | chaque tour qui a des valeurs nouvelles |

Section 5.5.4, point 2, et 5.2 :
- une valeur refusée par ce contrôle **n'entre jamais** dans l'envoi : ni dans `changements`, ni dans `propositions`, ni
  dans le `profil` rangé comme reprise ; son champ va dans `ecartes` ;
- sa proposition **expire** : le site la refuse au clic en 410 `PROPOSITION_EXPIREE`, comme celle d'un tour de santé,
  et elle n'est jamais renvoyée en `reprise.propositions` ;
- le bouton reste affiché jusqu'à ce que l'avis arrive. Il montre à l'élève **ses propres mots**, dans son navigateur, et
  rien n'est rangé (lecture de Jarvis, 14/11) ; pas d'attente ajoutée avant `done`.

Section 10 : retirer « La variante courte du lexique santé n'existe pas » ; écrire les mesures (témoin 2 : rappel 65 %
pour le lexique seul ; à mesurer pour l'appel : banc hors ligne, puis banc payant sur go).

## Coût estimé (sans mesure, 14/11)

Environ 460 jetons d'entrée et 20 de sortie par tour qui a des valeurs nouvelles : environ 0,00008 USD au tarif de Mistral
Small (0,15 et 0,6 USD par million, `src/eval/battery/config.py`), à comparer à 0,00019 USD pour le classement (B380) et à
0,113 USD pour la médiane d'un tour.

## Vecteurs à ajouter

- M-S8 : changement « varices sévères » non vu par le lexique, refusé par le contrôle : absent de l'envoi, `ecartes`
  nommé ; proposition « X devient <santé> » : 410 au clic, jamais en reprise.
- M-S9 : contrôle en panne : toutes les valeurs nouvelles du tour écartées (doute = santé).
- Levier `controle_sante_muet` : M-S8 doit rougir.
