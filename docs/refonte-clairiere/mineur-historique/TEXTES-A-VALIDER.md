# Textes à valider : mineur en attente du parent (ordre 2026-11-11-2130)

**Validé par Matteo le 12/11 (15153) : masquage A (domaine entier), écran du parent A (« Ce lien a expiré », inchangé) ; phrases du bandeau et
notes validées.** Les options B restent décrites ci-dessous pour mémoire ; l'écran du parent B est porté au BACKLOG.

Pour Matteo, avant toute fusion de la PR #176. Chaque phrase nouvelle ou modifiée est écrite mot pour mot, avec la phrase d'avant en regard. Les exemples
d'adresse et de date sont ceux d'un vrai cas : `parent@gmail.com`, lien envoyé le 11 novembre 2026 à 21 h 30.

Aucun texte légal n'est touché : l'accord du parent, la rétractation, la purge à 30 jours et les e-mails restent mot pour mot.

## 1. Le bandeau « En attente de votre parent » (Mon compte, ordinateur et téléphone)

| | Avant (en prod) | Après |
|---|---|---|
| Phrase du bandeau | Le lien est parti à parent@exemple.fr. Il reste valable 7 jours. En attendant, votre accès gratuit continue. | Le lien est parti à p•••@gmail.com. Il reste valable jusqu'au 18 novembre 2026. En attendant, votre accès gratuit continue. |
| Si l'adresse ou la date ne se lisent pas (secours, ne devrait pas arriver) | (même phrase d'exemple) | Le lien est parti à votre parent. En attendant, votre accès gratuit continue. |

Règle de masquage, en une phrase : on montre la première lettre de l'adresse, trois points, puis tout ce qui suit l'arobase. Les trois points sont
toujours trois, quelle que soit la longueur, et le domaine reste entier pour qu'une faute de frappe (« gmial.com ») se voie.

| Adresse saisie | Ce que l'élève voit |
|---|---|
| parent@gmail.com | p•••@gmail.com |
| a@free.fr (une lettre) | a•••@free.fr |
| jean@orange.fr (sans point avant l'arobase) | j•••@orange.fr |
| jean-baptiste.de-la-tour-du-pin@lycee-international.ac-paris.fr (63 caractères) | j•••@lycee-international.ac-paris.fr |

Ce que la règle ne cache pas : un domaine personnel (`@famille-durand.fr`) reste lisible en entier. Si tu préfères le masquer aussi, la règle devient
« p•••@g•••.com » ; la faute de frappe dans le domaine ne se voit alors plus.

## 2. Les trois boutons du bandeau

Codés selon tes choix du 11/11 (15142 : « go reco pour les 3 »). Seules les deux petites notes, « Demande annulée. » et « Lien renvoyé. », sont
nouvelles ; elles s'affichent 1,8 seconde à côté du titre « Vous », à la place où Mon compte dit déjà « Enregistré ». Comme « Enregistré »,
elles sont posées dans le titre, sans zone annoncée (lu dans `CompteOrdi.gen.tsx` et `CompteTel.gen.tsx`) : ce qu'un lecteur d'écran en dit
n'est pas mesuré.

| Geste | Avant (en prod) | Après |
|---|---|---|
| « Annuler la demande » | rien côté serveur : le bandeau disparaît, revient à la visite suivante, le lien marche toujours | le lien ne marche plus ; le bandeau part ; petit message : « Demande annulée. » |
| « Renvoyer » | rien | un nouveau lien part à la même adresse, valable 7 jours ; l'ancien ne marche plus ; petit message : « Lien renvoyé. » |
| « Changer d'adresse » | rien | ouvre l'écran où l'on tape l'adresse du parent ; l'ancien lien ne s'arrête qu'à l'envoi vers la nouvelle adresse |
| Trop d'envois (3 par jour, déjà en place) | — | « Vous avez envoyé plusieurs liens. Réessayez demain. » (phrase déjà en prod sur l'écran de saisie, reprise telle quelle) |
| Panne | — | « Cela n'a pas marché. Réessayez. » (phrase déjà en prod sur Mon compte, reprise telle quelle) |

## 3. Ce que voit le parent qui clique sur un lien annulé ou remplacé

Aujourd'hui, ce lien mènerait à la page de paiement. Après le lot, il mène à l'écran du lien périmé, déjà en prod pour un lien expiré ou refusé :

> **Ce lien a expiré**
> Rien n'a été débité. Si vous êtes toujours d'accord, demandez à Léa de vous en envoyer un nouveau.

Deux options :
- **A, sans changement de texte** : l'écran existant, tel quel. « A expiré » n'est pas exact pour un lien annulé, mais la conduite à tenir est la bonne, et l'écran ne dit pas au parent que son enfant a annulé.
- **B, titre neutre** : « Ce lien n'est plus valable », même phrase dessous. Vrai dans les trois cas (expiré, refusé, annulé). Touche l'écran du parent pour les liens expirés aussi.

Choix de Matteo : A.
