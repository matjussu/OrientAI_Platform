# Politique de confidentialité

> **BROUILLON v2 du 09/11/2026, NON VALIDÉ, NON PUBLIÉ.** Repasse de Jarvis sur la v1 du 05/11 : ajouts de ce qui est arrivé depuis (console d'administration, e-mails V3, mesures Brevo du 08/11), promesses non établies remplacées par ce que disent les contrats. Les changements sont listés dans `CHANGEMENTS.md`. Les notes renvoient au `SOURCES.md` de la v1 (`comptes-abonnements-2026-11-03/pages-legales-brouillon/`) et disparaissent de la version publiée. Sa structure suit la liste de l'article 13 du RGPD [L9].

Date de la version : [À COMPLÉTER : date]

## 1. Qui est responsable

[À COMPLÉTER : identité de l'éditeur, adresse, contact pour les données.] Délégué à la protection des données : [À COMPLÉTER : s'il y en a un].

## 2. Ce que nous gardons, pourquoi, combien de temps

La base légale de chaque ligne est une **proposition** : [À COMPLÉTER : à valider par l'avis]. La CNIL distingue les traitements fondés sur le consentement de ceux qui résultent d'un contrat [L10].

| Donnée | Pourquoi | Base proposée | Durée | Réf. |
|---|---|---|---|---|
| Adresse e-mail, en clair | Connexion, e-mails du service | Contrat | Durée du compte | S1 |
| Prénom, date de naissance, chiffrés ; mois de la majorité, en clair | Âge minimal, paiement des mineurs | Contrat | Durée du compte | S1, S15 |
| Classe et voie | Rappels de dates. Claire ne s'en sert pas pour répondre au lancement (A1) | Contrat | Durée du compte | A1 |
| Conversations, chiffrées | Les retrouver sur vos appareils | Contrat | Jusqu'à leur effacement, ou celui du compte | S1, S2 |
| Adresse IP et navigateur d'une session | Sécurité | Intérêt légitime | Jusqu'à la fin de la session, 30 jours au plus | S3, S6 |
| Codes de connexion et limites d'envoi | Connexion, éviter les abus | Intérêt légitime | Purgés sous un jour après leur fin | S3 |
| Adresse hachée, sans compte | Limiter les abus | Intérêt légitime | Jusqu'au lendemain | S3 |
| Compteurs de questions | Appliquer la limite | Contrat | 14 jours | S3 |
| Lignes de coût d'une question, sans le texte | Facturation interne, abus | Intérêt légitime | 13 mois ; le lien au compte se coupe à sa suppression | S1, S3 |
| Pauses levées | Abus | Intérêt légitime | 13 mois | S3 |
| Droit d'accès, identifiants Stripe du client et de l'abonnement | Exécuter l'achat | Contrat | Durée du compte | S1 |
| Événements reçus de Stripe, leur identifiant | Ne pas traiter deux fois | Intérêt légitime | 90 jours | S1, S3 |
| Adresse e-mail du parent | Lien de paiement, confirmation | Contrat | **Durée du compte de l'élève** : aucune purge plus courte | S1, S13, S14 |
| Accord d'un parent, choix des notifications | Preuve du choix | Consentement ou obligation, à l'avis | Durée du compte | S1, S14 |
| Rappels envoyés | Ne pas envoyer deux fois | Contrat | 13 mois | S3 |
| « Me prévenir » pour les rendez-vous | Vous prévenir | Consentement | 12 mois | S3 |
| Signalement d'une réponse : la question, la réponse, votre motif, **en clair** | Corriger Claire | Intérêt légitime | 12 mois, aux Pays-Bas | M5, Q17 |
| Code d'accès offert que vous avez utilisé, et le lien entre ce code et votre compte | Ouvrir l'accès offert, éviter les abus | Contrat | Durée du compte [à vérifier dans la migration 0007] | console #152, #153 |
| Journal de l'administration : chaque action sur un code et chaque ouverture de la fiche d'un compte, avec la date | Tracer qui a consulté quoi | Intérêt légitime | [À COMPLÉTER : aucune durée fixée] | console #152 (journal_console) |
| E-mails envoyés (code de connexion, accès, merci après un achat, résiliation, rappels) : adresse, objet, date | Faire fonctionner le service, ne pas envoyer deux fois | Contrat | Voir Brevo, section 4 | #154, #155 |
| Demande d'annulation et de remboursement : prénom, nom, achat visé, adresse de l'accusé, date et heure, et votre remarque facultative sur la raison du départ, chiffrées | Prouver la demande et rembourser ; la remarque, pour améliorer le service | Obligation légale (rétractation) ; la remarque, consentement (elle est facultative) | [À COMPLÉTER : durée, au moins le temps d'un litige possible] | #159 |
| Acceptation des conditions et demande d'accès immédiat, avec la date et l'heure | Preuve de la demande (L221-25, L221-13) | Obligation légale | Durée du droit ouvert, puis [à compléter] | #160 |

**Les durées de la colonne « 13 mois », « 12 mois » et « 90 jours » sont supposées,** elles ne sont pas décidées (Q12). À relire avec l'avis.

**Effacement.** Sans activité pendant 12 mois, le compte est effacé, après un e-mail environ 30 jours avant [S4]. Vous pouvez aussi effacer une conversation, tout l'historique ou le compte à tout moment [S5].

**Sauvegardes.** Une sauvegarde quotidienne est gardée 6 jours [T1]. [À COMPLÉTER : la phrase « effacé des sauvegardes sous 7 jours » n'est pas établie. La répétition du 13/11 mesure ce qu'une restauration fait de cette durée (F3, Q15). Une restauration peut aussi faire revenir des comptes effacés depuis cet instantané s'ils ne peuvent pas être retirés, un jour au plus (Q13).]

Une liste d'empreintes de comptes effacés est gardée 8 jours, pour les retirer après une restauration [S1, S5].

## 3. Les messages de détresse

Si un message laisse penser que vous allez mal, la conversation **n'est pas enregistrée sur nos serveurs** : elle reste sur votre appareil [A1, S7]. Il reste une empreinte qui ne permet pas de remonter à vous, pour refuser son enregistrement plus tard, 13 mois [S3, S7]. La ligne de coût ne remonte pas à vous non plus [S8].

Elle s'efface de l'appareil quand vous vous déconnectez ou quand votre session prend fin [S9, décision 14331].

**Ce message passe quand même par les modèles,** le temps de répondre : voir la section 4. [À COMPLÉTER : qualification de ces messages, données de santé ou non, à l'avis.] Un message que le filtre n'a pas reconnu comme tel est enregistré comme les autres, chiffré. [À COMPLÉTER : phrase à relire.]

## 4. Qui reçoit vos données

| Destinataire | Pour quoi | Où | Garanties et réserves |
|---|---|---|---|
| Railway | Base de données, serveur de Claire | Région `europe-west4`, Amsterdam [T1, F1] | Chiffrement au repos ; le traitement propre à Railway est surtout aux États-Unis [F1] ; DPA à signer (geste 1). [À COMPLÉTER : confirmation de la signature, garanties de transfert] |
| Vercel | Site | Fonctions en `cdg1` [S21] ; traitements principaux aux États-Unis, clauses types [C1, DPA lu le 12/10] | [À COMPLÉTER : relecture à jour, durée de ses journaux] |
| Stripe | Paiement | [À COMPLÉTER : lieu, rôle, garanties. Non lus dans ce travail] | Il reçoit la carte directement, et votre e-mail [S12] |
| Brevo | E-mails du service | OVH en France, Google Cloud en Belgique, Cloudflare aux États-Unis et dans l'UE [F2] | Sous-traitant, et responsable pour certaines finalités propres [F2]. Conservation : voir plus bas |
| Scaleway | Le modèle qui écrit les réponses (`glm-5.3`) | Paris, d'après une page de prix [M1] | [À COMPLÉTER : conservation, DPA, lieu confirmé. **Rien n'est établi sur la conservation chez Scaleway**] |
| Mistral | Filtre de sujet, recherche, et secours du modèle si Scaleway échoue | Point d'accès UE `api.eu.mistral.ai` [M2] ; centres en UE et AELE, liste non publiée [C2] | Voir plus bas |

**Le texte de vos questions et les réponses passent par Scaleway et Mistral** le temps du tour. Aucun n'est utilisé pour entraîner un modèle (A1). [À COMPLÉTER : confirmer le réglage d'exclusion de l'entraînement dans la console Mistral, et le texte de Scaleway.]

**Mistral.** Mistral peut garder le texte jusqu'à 30 jours pour détecter les abus, puis l'efface [C1, C2]. [Tranché par Jarvis le 09/11 : la v1 hésitait entre « sans conservation » et 30 jours. L'accord « sans conservation » n'a été « reçu par le chat, sans trace écrite » [O1] : on publie ce que dit le contrat. Si Mistral confirme un jour par écrit, la phrase pourra devenir plus favorable.]

**Brevo.** Les journaux et aperçus des e-mails, donc les codes, sont gardés 1 mois si le réglage est posé dans sa console, sans limite sinon [F2]. [À COMPLÉTER : confirmer que le réglage est fait.] L'effacement du compte demande leur retrait chez Brevo ; il reste au plus 1 mois si un e-mail part après ou si l'appel échoue [F2].

**Ce que Brevo ajoute à nos e-mails** (mesuré le 08/11 sur les en-têtes bruts d'un mail de code reçu dans Gmail) : un lien « Se désabonner » imposé par l'offre gratuite, et une image de suivi qui signale à Brevo l'ouverture du mail. [D6 : soit on éteint ou on anonymise ce suivi (Claudette 2, 08/11 : l'anonymisation est possible sur l'offre gratuite), soit on l'écrit ici. Il contredit aujourd'hui la phrase « aucun outil de mesure » de la section 6.]

**Se désabonner bloque tout.** Un appui sur « Se désabonner » fait refuser par Brevo tous nos e-mails vers cette adresse, codes de connexion compris, et Brevo interdit de lever ce blocage (mesuré le 08/11, aide Brevo du 01/11). [À COMPLÉTER selon le choix Brevo (alerte ou autre prestataire) : tant que ce n'est pas réglé, l'écrire, avec la marche à suivre pour l'élève.]

**Sur le serveur de Claire.** La conversation reste en mémoire 2 heures après le dernier message, puis disparaît [M3]. Le journal d'un tour porte des comptes et des noms de champs, jamais le texte [M4].

**Transferts hors de l'Union européenne.** [À COMPLÉTER : liste et garanties par destinataire (art. 13, 1, f) [L9]. Les données en base sont aux Pays-Bas, pas en France : la fiche d'offre et la décision du 03/11 disent « en France », à corriger avant toute communication (Q17, A1).]

**Relecture.** [À COMPLÉTER : décision à prendre avant publication. La décision du 03/11 prévoit une relecture anonymisée, jamais pour les mineurs, décochable pour les majeurs. **Elle n'existe pas : l'interrupteur de Mon compte est sans effet et activé par défaut [S20].** Ne rien promettre, et retirer ou faire fonctionner l'interrupteur.]

## 4 bis. Qui, chez nous, voit vos données

Une console d'administration, réservée à l'éditeur (connexion par code à usage unique, protection d'accès Vercel, limites par adresse), affiche pour chaque compte : l'adresse e-mail, la classe et la voie, mineur ou majeur, l'offre et son origine (paiement, code, attribution) et les dates. Elle n'affiche **ni le prénom ni la date de naissance, et jamais le contenu des conversations** : elle ne détient pas la clé qui les ouvre. Chaque ouverture de la fiche d'un compte est inscrite dans un journal. [Console en prod depuis le 08/11 ; décisions Matteo 14658 et 14668 ; architecture A, PROPOSITION.md du 08/11.]

## 5. Mineurs

Il faut avoir 15 ans pour créer un compte [S15] ; c'est aussi l'âge retenu par l'article 45 de la loi Informatique et Libertés pour le consentement [L10]. [À COMPLÉTER : portée de ce rapprochement, à l'avis : ce seuil vise le consentement, le contrat suit d'autres règles [L10].] Un parent qui paie ne voit jamais les conversations (fiche d'offre).

[Note, art. 45 de la loi Informatique et Libertés lu le 09/11 : « Le responsable de traitement rédige en des termes clairs et simples, aisément compréhensibles par le mineur, les informations et communications relatives au traitement qui le concerne. » Cette page vise des lycéens de 15 ans : la version publiée doit être relue sous cet angle, phrases courtes, sans jargon. Le seuil de 15 ans de cet article vise le **consentement** ; la plupart des lignes de la section 2 reposent sur le contrat, qui suit les règles du code civil (art. 1148 et 1149, voir les conditions de vente).]

## 6. Sur votre appareil

Le site enregistre sur votre appareil vos questions, vos formations sauvegardées et vos réglages [S17]. **Sans compte, ils ne sont pas gardés sur nos serveurs.** Si vous créez un compte ensuite, vos conversations de cet appareil y sont importées, sauf si un autre compte a déjà servi dessus (A1). Réglages permet de tout effacer [S17].

Un cookie maintient votre session, 30 jours au plus [S6]. Le site n'utilise aucun outil de mesure d'audience ni de publicité [S18] ; seul le suivi d'ouverture des e-mails par Brevo existe aujourd'hui (section 4, D6). [Note : l'article 82 de la loi Informatique et Libertés, lu le 09/11, exige un consentement pour tout accès ou dépôt sur l'appareil, sauf ce qui est « strictement nécessaire » au service demandé. Le cookie de session, le stockage des conversations et la vérification anti-robots de Vercel relèvent a priori de cette exception, donc pas de bandeau ; à confirmer par le relevé des cookies réels en prod.] [À COMPLÉTER : liste exacte des cookies, à relever sur la prod, y compris ce que pose le pare-feu de Vercel, non mesuré, et besoin ou non d'un bandeau, à l'avis.]

## 7. Vos droits

Vous avez le droit d'accéder à vos données, de les rectifier, de les effacer, d'en limiter le traitement, de vous opposer à certains traitements, de les recevoir dans un format réutilisable, et de retirer un consentement [L9].

- **Depuis Mon compte :** corriger votre prénom et votre classe, télécharger vos données [S16], supprimer votre compte [S5].
- **Par e-mail :** contact@clairiere.eu.
- **Réclamation :** vous pouvez saisir la CNIL (art. 13, 2, d) [L9]. [À COMPLÉTER : coordonnées.]

**Décision automatisée.** Un filtre automatique décide si une question compte et si elle relève de la détresse. [À COMPLÉTER : relève-t-il de l'article 22 [L9] ? À l'avis.]

## 8. Sécurité

Prénom, date de naissance et conversations sont chiffrés par l'application en AES-256-GCM, avec une clé par compte, elle-même protégée par une clé tenue chez un autre fournisseur que la base [S2, section 3 de la fiche]. Un accès à la base ou à une sauvegarde seule ne les rend donc pas lisibles. L'e-mail reste en clair [S1]. Qui contrôle le compte d'hébergement du site pourrait lire la clé [fiche, section 3]. Le service n'est pas certifié. [À COMPLÉTER : phrase à relire.]

## 9. Modifications

[À COMPLÉTER : à l'avis.]
