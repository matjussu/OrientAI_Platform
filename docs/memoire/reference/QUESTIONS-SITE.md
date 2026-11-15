# Questions pour Matteo, côté site (Claudette 1, 14/11/2026 ; état au soir)

Une question par décision, options, ma reco en premier. Les numéros sont ceux cités dans `PLAN-SITE.md` et `RELANCES.md`.
Chaque question porte son état : tranchée par Matteo (avec le numéro de son message), tranchée par Jarvis (`POUR-MATTEO.md`,
« Ce que j'ai tranché », Matteo peut revenir dessus), ou ouverte. (QS-3, sur l'envoi du prénom, est retirée : le contrat ne
l'envoie jamais.)

**Ouvertes : QS-11 et QS-12**, nées de la relecture du contrat v1.2. Les autres sont tranchées.

---

**QS-0. Le bouton « Télécharger mes données » ne télécharge pas vos données.** Il ouvre la page de paiement Stripe
(`CompteOrdi.gen.tsx:533`, `CompteTel.gen.tsx:514`), alors que la politique promet le téléchargement depuis Mon compte.
- A (reco) : réparé dans le premier lot de la mémoire, puisque le téléchargement doit aussi contenir la mémoire.
- B : correctif à part, tout de suite, avant le chantier.

**Tranchée par Jarvis : A** (`POUR-MATTEO.md`, « Réparé dans le lot 1 »).

**QS-1. Les comptes déjà ouverts : quand leur mémoire s'allume-t-elle ?** La politique promet de prévenir avant un changement
important (section 10).
- A (reco) : un bandeau dans le site à leur prochaine visite (« Claire se souvient maintenant de vous. Voir ce qu'elle sait ·
  Éteindre ») ; la mémoire ne se remplit qu'à partir de cette visite. Aucun e-mail.
- B : un e-mail à tous les comptes avant l'allumage.
- C : rien de plus que la politique mise à jour.

**Tranchée par Jarvis : A.** À noter : Matteo a écarté une carte de relance sur l'accueil (15372, 15376). Ce bandeau est autre
chose : une information unique sur un changement de la politique, montrée une fois. Je le garde ; à Jarvis de dire si la
décision 15376 doit s'y étendre.

**QS-2. Quand l'élève éteint la mémoire, que devient ce que Claire savait ?**
- A (reco) : tout est effacé, après une confirmation (« Claire oublie tout ce qu'elle sait de vous »).
- B : gardé mais pas utilisé, pour pouvoir rallumer sans rien perdre.

**Tranchée par Matteo : A (15372).** Ma liste reste (elle n'est pas ce que Claire sait, QS-5) ; la conversation ouverte : QS-12.

**QS-2 bis. Mémoire éteinte : Claire connaît-elle encore la classe et la voie du compte ?**
- A (reco) : non. Éteinte, Claire ne reçoit que la conversation en cours, comme aujourd'hui.
- B : oui, la classe et la voie partent toujours.

**Tranchée par Jarvis : A.** Repris par le contrat v1.2 (3.1).

**QS-4. L'élève supprime une conversation, ou tout son historique : Claire oublie-t-elle ce qu'elle y a appris ?**
- A (reco) : non, ce qu'elle a retenu reste dans « Ce que Claire sait de vous », où l'élève le voit et peut le retirer. Le résumé
  de la conversation part.
- B : oui, tout ce qui vient de cette conversation part avec elle.

**Tranchée par Matteo : A (15372).**

**QS-5. « Tout oublier » touche-t-il à Ma liste ?**
- A (reco) : non. La liste est celle de l'élève, elle a son propre bouton pour chaque formation.
- B : oui, liste comprise.

**Tranchée par Jarvis : A.** Étendu à « Éteindre », qui efface ce que « Tout oublier » efface (QS-2 A).

**QS-6. L'élève peut-il écrire lui-même dans sa fiche ?**
- A (reco) : oui, dans les rubriques à texte, avec « N'écrivez pas ici d'informations sur votre santé » sous le champ, et le filtre
  du moteur derrière. À confirmer par l'avocat.
- B : seulement des choix dans des listes, aucun texte libre.

**Tranchée par Jarvis : A**, sous réserve de l'avocat (`LEGAL-SITE.md`, point 4).

**QS-7. Relances : seulement pour la Terminale, ou aussi pour un élève dont la fiche dit Parcoursup ?**
- A : la carte dans le site pour tout élève dont la fiche parle de vœux Parcoursup ; l'e-mail pour la Terminale seule.
- B : Terminale seule, partout.

**Tranchée par Jarvis en A, puis réduite par la décision de Matteo du 15376** (plus de carte) : l'e-mail et le bloc `echeances`
pour la Terminale seule. Revient si la carte revient.

**QS-8. Un élève se connecte sur un navigateur où quelqu'un a enregistré des formations sans compte.**
- A (reco) : on lui demande une fois (« Cet appareil a 4 formations enregistrées sans compte. Les ajouter à votre liste ? »).
- B : ajoutées sans demander, comme les conversations.

**Tranchée par Jarvis : A.**

**QS-9. « Ce qui a changé » : combien de temps garder l'ancienne valeur ?**
- A (reco) : 30 jours, puis il ne reste que « Ville modifiée le 15 nov. », sans l'ancienne valeur.
- B : jusqu'à ce que l'élève efface, sans limite.
- C : jamais l'ancienne valeur.

**Tranchée par Jarvis : A.**

**QS-10. Forme des relances** (détail dans `RELANCES.md`).

**Tranchée par Matteo (15376)** : le lien « Faire le point avec Claire » dans l'e-mail de rappel existant, et la phrase de
Claire dans sa réponse ; ni carte ni calendrier dans le site ; notifications plus tard, avec une application mobile.
Attention : Matteo a répondu « B » aux options que Jarvis lui a présentées (15375), pas à celles de cette liste (où B était « la
carte seule », le contraire). Ce qui fait foi est le contenu ci-dessus.

---

**QS-11. Après un Oui à « Master 2 devient Terminale ? », la classe du compte change-t-elle ?** (ouverte)
Le contrat v1.2 dit non (5.5.4, point 5) : la mémoire de Claire prend « Terminale », mais la classe de Mon compte, qui règle
l'offre et les rappels par e-mail, reste « Master 2 ». Raison : le cas d'origine est l'élève qui demande pour son frère ; un Oui
par erreur ne doit pas changer ses rappels ni son offre.
- A (reco) : rien d'automatique ; sous le Oui, une ligne « Votre classe dans Mon compte reste Master 2. La changer » (lien vers
  « Vous »).
- B : rien d'automatique, rien de dit. Claire saura Terminale, Mon compte dira Master 2 ; la feuille montre l'écart (« Votre
  année, selon Claire »).
- C : un second bouton « Changer aussi ma classe » sous le Oui, qui change la classe du compte.

**QS-12. L'élève éteint la mémoire (ou clique « Tout oublier ») pendant qu'une conversation est ouverte.** (ouverte)
Le site efface tout ce qu'il garde, y compris l'état des conversations ouvertes (`PLAN-SITE.md`, section 4). Mais le moteur
garde en mémoire vive, jusqu'à 2 h après le dernier message, ce qu'il avait reçu au début de la conversation : pendant ce temps,
dans cette conversation-là, Claire peut encore se servir de la ville ou de la classe.
- A (reco) : on l'accepte, et la confirmation le dit (« Les conversations déjà ouvertes peuvent encore s'en servir quelques
  heures. »). Aucun travail côté moteur.
- B : le site demande au moteur d'oublier aussi cette conversation au message suivant. Coût moteur à chiffrer par Claudette 2
  (supposé quelques heures).
