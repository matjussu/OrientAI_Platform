# Fiche d'école : deux variantes (MAQUETTE, ordre 2026-11-21-1500)

Données : 3 fiches réelles de la base servie (`6c6761484548`), lues par `generer_donnees.py` :
- psup:26156, ESSEC bachelor, avec devenir ;
- psup:26129, PSB, titrée « Formation des écoles de commerce et de management » ;
- psup:12043, EGC Chalon, sans devenir.

Captures dans `captures/` : ordinateur (actuel, A, B) et téléphone 390 px (A et B). Harness
`captures.verif.mjs` : 66 contrôles sur 66, 0 erreur console.

## Les deux variantes

- **A, rubriques.** Le titre est l'intitulé de l'Onisep (« Bachelor en sciences du management »). Deux étiquettes sous le
  titre : niveau et reconnaissance. La section de l'école est un encart en quatre rubriques : diplôme, prix, places,
  après le diplôme (chiffres en tuiles).
- **B, chiffres d'abord.** Le titre est le type de diplôme suivi de l'école (« Bachelor, ESSEC Business School »). Sous
  le titre, un bandeau de quatre chiffres : niveau, prix par an, places sur Parcoursup, devenir principal. Chaque sujet
  devient ensuite un bloc de la fiche, au même niveau que COÛT ou APRÈS.

Points communs aux deux variantes :
- l'identifiant RNCP n'est plus dans une phrase, il reste cité dans les sources (« France compétences, fiche RNCP40810 ») ;
- sans devenir, une phrase le dit : « L'école ne publie pas encore le devenir de ses diplômés. »

## Site seul ou moteur

- **Site seul**, si la route renvoie les champs structurés : la mise en forme des rubriques et du bandeau, le retrait du
  RNCP dans le texte, la phrase d'absence.
- **Moteur, donc une mise en prod** : aujourd'hui `/v2/fiches` ne renvoie que des phrases (`selon_ecole.lignes`). La
  maquette lit directement la base. Il faudrait que la route ajoute un bloc structuré : intitulé Onisep, type,
  reconnaissance, prix, places, devenir (c'est B596). Le titre vient aussi du moteur (`forme.nom_affiche`).

## Ce que la donnée ne permet pas (mesures du 21/11 sur les 379 fiches d'école)

- **Type de diplôme dans le titre.** Le titre actuel dit le type (Bachelor, BBA, grande école, master, MSc, MBA,
  ingénieur) sur 155 fiches sur 379. L'intitulé de l'Onisep le dit sur 196. Ni l'un ni l'autre sur 166 : ce sont surtout
  des diplômes visés sans grade, comme ceux d'EGC (« Diplôme supérieur en marketing, commerce et gestion »). Pour
  eux, B affiche « Diplôme visé ». « BBA » n'est écrit dans aucun champ pour l'ESSEC : seule une note de relecture le
  mentionne.
- **Places : deux chiffres qui ne parlent pas de la même chose.**
  - Le ministère compte les places de tout le programme, tous campus confondus : 620 au concours SESAME pour l'ESSEC,
    70 au concours EGC.
  - Parcoursup compte celles de cette formation : 290 pour l'ESSEC, 20 pour EGC.
  - Les deux variantes le disent en toutes lettres. B met en avant le chiffre de Parcoursup.
  - Somme écartée : « 885 places après le bac » additionnait le concours et l'admission internationale, je l'ai retiré.
- **Devenir.** 186 fiches sur 379 en ont un, 193 non.
