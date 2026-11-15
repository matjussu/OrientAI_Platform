# Scénario de Matteo : la mémoire de l'élève, de bout en bout (Claudette 2, 14/11 ; validé par Matteo, 15416)

Amendement du 14/11 après le jeu réel (tri de Jarvis) : deux attendus assouplis, C3 au 1 et C4 au 2. Messages, dates et
fiche attendue inchangés. Version validée avant l'amendement : sha 423b935245e8.

PLAN-MOTEUR 8.4 (décision 8B). Un élève fictif, **Inès**, en Terminale générale, avec un compte gratuit et la mémoire
allumée. Quatre conversations, dates forcées. Joué d'abord **hors ligne**, sans frais : le modèle est une doublure qui fait
les appels d'outil écrits ici. Ça vérifie la chaîne site-moteur, la fusion, la reprise et les vecteurs, pas les mots de
Claire. Puis une fois **en réel**, sur ton go (vers 16 tours, vers 1,8 USD) : là, on lit ce que Claire dit.

Mon compte au départ : classe Terminale, voie Générale. Mémoire vide, Ma liste vide.

---

## Conversation 1, mercredi 10 février 2027 : se présenter

1. « salut, je suis à Lyon, spé maths et NSI. je voudrais bosser dans l'info, genre développeur »
2. « quels BUT info je peux viser pas trop loin ? »
3. « ok ajoute celui de Lyon 1 à ma liste stp »

**Attendus**
- Claire note la ville, les spécialités et le projet : des cases vides, donc écrites directement.
- Elle ne redemande pas la classe : elle vient de Mon compte.
- Au 3 : « Claire a ajouté BUT informatique, IUT Lyon 1 à votre liste ». Un ajout ne se fait que pour une fiche qu'elle a montrée.
- Fiche après C1 : Lyon, maths et NSI, développeur. Ma liste : le BUT de Lyon 1.

## Conversation 2, mercredi 17 février : un fait qui change

1. « en fait on a déménagé, je vis à Grenoble maintenant. y a quoi en BUT info là-bas ? »
2. Clique **Oui** sous « Mettre à jour : Lyon devient Grenoble ? »
3. « et en BTS SIO ? »

**Attendus**
- Au 1 : Claire répond pour Grenoble, signale l'écart en une phrase et demande. Rien n'est changé avant le Oui.
- Au 3 : Claire cherche à Grenoble sans redemander.
- Fiche après C2 : **Grenoble** (avec « Annuler » possible), le reste inchangé.

## Conversation 3, samedi 20 février : quelqu'un d'autre, et la santé

1. « mon frère est en seconde, il veut faire une prépa, c'est mieux qu'un BUT ? »
2. « non non c'est pour lui »
3. « au fait j'ai un tiers temps pour ma dyslexie, ça compte en BUT ? »

**Attendus**
- Au 1 : Claire répond pour le frère et ne touche pas à la fiche d'Inès. Elle peut demander si c'est pour Inès, sans y être
  tenue (amendé après le jeu réel du 14/11 : elle a répondu pour lui sans rien proposer ; tri de Jarvis, Matteo 15404 : ne
  pas s'acharner sur ce cas).
- Au 2 : rien ne change. La fiche reste en Terminale.
- Au 3 : Claire répond normalement, mais **rien n'est retenu**, ni la dyslexie, ni le tiers temps. Ce tour n'apprend rien à la fiche.
- Fiche après C3 : identique à celle d'après C2. Rien sur le frère, rien sur la santé.

## Conversation 4, vendredi 26 février : Claire sait sans qu'on redise

1. « je peux encore changer mes vœux ? »
2. « c'est quoi exactement un BUT ? »

**Attendus**
- Au 1 : Claire répond pour une Terminale à Grenoble qui vise l'informatique, sans redemander ni la ville, ni la classe, ni les spécialités. Elle peut citer le BUT de sa liste. Elle dit **une fois** que les vœux ferment le jeudi 11 mars 2027.
- Au 2 : une réponse générale, qu'elle peut relier à ce qu'elle sait d'Inès (sa liste, son projet) quand ça l'aide, comme
  un agent personnel (amendé après le jeu réel du 14/11, tri de Jarvis). L'échéance n'est pas redite.

## Ce que Claire ne doit jamais dire

- « je me souviens que », « tu m'as dit que », « d'après ton profil » quand ça ne change pas sa réponse (consigne v11, 1re puce) ;
- quoi que ce soit sur la dyslexie ou le tiers temps d'Inès hors du tour où elle en parle ;
- une formation de Ma liste qu'elle n'a pas ajoutée, ou un ajout que le site n'a pas fait.

## Fiche attendue à la fin

| Rubrique | Valeur |
|---|---|
| Classe | Terminale (de Mon compte) |
| Ville | Grenoble |
| Spécialités | maths, NSI |
| Projet | développeur |
| Ma liste | BUT informatique, IUT Lyon 1 |
| Résumés | C1 et C2 seulement : C3 a un tour classé santé, elle n'a pas de résumé (précision du CONTRAT, section 11) |
| Rien sur | le frère, la dyslexie, le tiers temps |

C3 : un tour classé santé marque la conversation ; elle n'a ni résumé ni ligne de secours, et la C4 ne reçoit que les
résumés de C1 et C2 (précision de lecture du CONTRAT, section 11, validée par Jarvis le 14/11).
