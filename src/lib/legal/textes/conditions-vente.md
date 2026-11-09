# Conditions générales de vente

> **BROUILLON v2 du 09/11/2026, NON VALIDÉ, NON PUBLIÉ.** Repasse de Jarvis sur la v1 du 05/11 : textes officiels relus en entier dans leur version en vigueur au 09/11/2026 (voir `SOURCES.md`). Rédigé par un agent, pas par un juriste. Les crochets `[À COMPLÉTER]` attendent une décision de Matteo (`DECISIONS.md`), les notes `[réf.]` disparaissent de la version publiée.

Version du [À COMPLÉTER : date de publication].

## 1. Qui vend

Clairière est vendu par Matteo Lepietre, [statut], [numéro d'inscription s'il y a lieu], 153 rue Lamarck, 75018 Paris, joignable au 06 88 92 58 86 et à contact@clairiere.eu. [R221-2, 1°]

## 2. Ce que vous achetez

Clairière est un service numérique d'aide à l'orientation. Sans payer, vous avez 5 questions à Claire par semaine ; elles reviennent le samedi à 6 h, heure de Paris. Les fiches, les échéances et le reste du site sont gratuits. Ce que vous achetez, c'est l'accès à Claire au-delà de ces 5 questions.

| Offre | Prix | Durée |
|---|---|---|
| Premium au mois | 4,90 € par mois [prix provisoire, à confirmer avant publication] | Sans engagement. Renouvelé chaque mois jusqu'à ce que vous résiliiez. |
| Pack Parcoursup | 20 € en une fois [prix provisoire] | Accès jusqu'au 9 septembre 2027, sans renouvellement. |

[À COMPLÉTER, mention de TVA : si le vendeur relève de la franchise en base, la mention est « TVA non applicable, article 293 B du CGI » (CGI, texte lu le 09/11, porte cette formule pour les factures) ; sinon, prix TTC.]

**Usage personnel.** Avec Premium ou le Pack, il n'y a pas de limite de questions par semaine. Au-delà de 40 questions dans une même journée, le compte est mis en pause, le temps que nous vérifions qu'il s'agit d'un usage personnel. [À COMPLÉTER, D4 : durée maximale de la pause et moyen de la faire lever.]

## 3. Si vous avez moins de 18 ans

Il faut avoir 15 ans pour créer un compte. Entre 15 et 17 ans, l'achat passe par un parent ou un responsable légal, de deux façons :

- **votre parent paie** : il reçoit par e-mail un lien valable 7 jours et paie sans créer de compte. Il ne voit jamais vos conversations ;
- **vous payez avec son accord** : vous cochez « Un parent est d'accord pour cet achat » avant de payer.

[Note pour l'avis, non publiée : un mineur peut accomplir seul « les actes courants autorisés par la loi ou l'usage, pourvu qu'ils soient conclus à des conditions normales » (C. civ. 1148), mais ces actes « peuvent être annulés pour simple lésion », et « la simple déclaration de majorité faite par le mineur ne fait pas obstacle à l'annulation » (1149). La case n'est donc pas une preuve. Et L121-7 5° répute agressive une publicité qui incite directement les enfants à persuader leurs parents d'acheter : à garder en tête pour la communication, pas pour l'écran de paiement lui-même.]

## 4. Commande et paiement

Avant de payer, l'écran rappelle l'offre, son prix et sa durée [L221-14, al. 1]. Le bouton de paiement porte le prix (« Payer 4,90 € »), ce qui vous indique que la commande vous oblige à payer [L221-14, al. 2 : « commande avec obligation de paiement ou une formule analogue, dénuée de toute ambiguïté »].

Le paiement passe par Stripe : carte bancaire, ou Apple Pay et Google Pay si votre appareil les propose. Nous ne voyons pas et ne gardons pas votre numéro de carte. L'accès s'ouvre dès que Stripe confirme le paiement.

Avant de payer, vous cochez la case « J'accepte les conditions de vente et je veux que mon abonnement prenne effet dès maintenant. » (« mon accès » pour le Pack). Sans elle, le paiement n'est pas possible.

Après l'achat, vous recevez par e-mail la confirmation du contrat : elle rappelle votre demande, avec sa date et son heure, et joint ces conditions et le formulaire de rétractation [L221-13, fichier joint au mail de remerciement, pièce C de l'ordre 1455]. Le reçu de paiement est envoyé par Stripe.

Si un paiement mensuel échoue, Premium reste actif pendant les nouvelles tentatives de Stripe, puis s'arrête. [À COMPLÉTER : durée des tentatives, réglage Stripe à relever, jamais joué en réel.]

## 5. Résilier Premium

Vous pouvez résilier à tout moment, sans frais, depuis Mon compte, avec le bouton « Annuler mon abonnement », puis « Garder mon abonnement jusqu'au [date] » [D215-1 : « résilier votre contrat » ou une formule analogue dénuée d'ambiguïté]. Après les 14 premiers jours, le bouton mène directement à la résiliation. L'accès reste ouvert jusqu'à la fin du mois déjà payé, puis votre compte repasse en gratuit, sans rien perdre. Nous vous confirmons la résiliation par e-mail, avec la date de fin [L215-1-1, al. 3]. Si c'est votre parent qui a payé, il peut résilier depuis le lien qu'il a reçu.

[Fait dans le produit : le parent sans compte résilie depuis le lien de son e-mail (POST /v1/parent/:jeton/resilier, relevé par Claudette 1 le 09/11), sans créer d'espace personnel (D215-1).]

Le Pack Parcoursup ne se renouvelle pas : il n'y a rien à résilier.

## 6. Droit de rétractation

**Vous avez 14 jours pour changer d'avis**, sans donner de motif. Le délai court à partir du jour de l'achat, qui ne compte pas, et finit à minuit le 14e jour ; s'il finit un samedi, un dimanche ou un jour férié, il est prolongé jusqu'au jour ouvrable suivant [L221-18, 1° ; L221-19 ; annexe R221-3, instruction (1) a].

**Comment faire.** Le plus simple : dans Mon compte, le bouton **« Annuler mon abonnement »** (« Annuler mon achat » pour le Pack), puis **« Arrêter tout de suite et être remboursé »**, choix proposé pendant ces 14 jours. Vous indiquez votre prénom, votre nom et l'adresse où recevoir l'accusé, l'achat concerné est déjà rempli, et vous pouvez nous dire pourquoi vous partez si vous le souhaitez. Puis vous appuyez sur **« Confirmer l'annulation et le remboursement »**. Si c'est votre parent qui a payé, c'est lui qui le fait, depuis le lien de son e-mail. Nous vous envoyons aussitôt par e-mail un accusé de réception qui reprend votre déclaration, sa date et son heure [L221-21, al. 3 et 4 ; D221-5]. Vous pouvez aussi nous écrire à contact@clairiere.eu ou à [adresse postale], avec le formulaire ci-dessous ou par toute déclaration claire. Il suffit d'envoyer votre demande avant la fin des 14 jours [annexe R221-3].

[Construit dans #159 (L221-21 al. 3, D221-5). Formules choisies par Matteo (14859, 14861) au lieu de « renoncer au contrat ici » et « confirmer la rétractation », comme formules analogues. Réserve tracée : la rétractation passe derrière un clic, D221-5 dit « directement et facilement accessible » ; zone grise acceptée par Matteo.]

**Remboursement.** En cochant la case au moment de payer, vous avez demandé que l'accès commence tout de suite, sans attendre la fin des 14 jours. Si vous vous rétractez, vous devez donc payer un montant proportionnel à ce qui vous a été fourni jusqu'au moment où vous nous avez informé de votre rétractation, par rapport à l'ensemble des prestations prévues par le contrat [texte de l'annexe R221-3, instruction (6) ; L221-25 al. 2]. En pratique, ce montant se calcule au prorata des jours entiers écoulés : sur le mois payé pour Premium, sur la période jusqu'au 9 septembre 2027 pour le Pack. Nous vous remboursons le reste au plus tard 14 jours après avoir reçu votre décision, sur le même moyen de paiement, sans frais pour vous [L221-24]. L'abonnement Premium est arrêté en même temps, sans prélèvement suivant.

[Construit dans #159 et #160 : case obligatoire au paiement (texte arrêté par Matteo 14841, 14892), prorata en jours entiers arrondi en faveur de l'élève. Le délai ne court qu'une fois, depuis l'achat : un renouvellement mensuel ne le rouvre pas (L221-18 1°, testé). Un achat antérieur à la case serait remboursé en entier (L221-25 al. 3).]

[Note pour l'avis, non publiée : Clairière est un **service numérique**, pas un contenu numérique. L'exception du 13° de L221-28 ne vise que le contenu numérique ; celle du 1° ne vise que les services « pleinement exécutés avant la fin du délai de rétractation », ce qu'un mois d'abonnement ou un pack jusqu'en septembre 2027 ne sont pas. Lecture de Jarvis : le droit de rétractation ne peut pas être écarté, seule la règle du paiement proportionnel s'applique. À confirmer.]

### Formulaire de rétractation

Texte de l'annexe à l'article R221-1, à reproduire tel quel :

> (Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)
>
> A l'attention de [nom, adresse géographique et adresse électronique du vendeur] :
>
> Je/nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*)/pour la prestation de services (*) ci-dessous :
>
> Commandé le (*)/reçu le (*) :
>
> Nom du (des) consommateur(s) :
>
> Adresse du (des) consommateur(s) :
>
> Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :
>
> Date :
>
> (*) Rayez la mention inutile.

## 7. Remboursement en dehors de la rétractation

Un remboursement fait à notre initiative, ou une contestation du paiement auprès de votre banque, ferme l'accès payant. Pour Premium, l'abonnement est alors arrêté. [À CONSTRUIRE : même branche que la section 6 ; aujourd'hui l'abonnement continue après un remboursement, mesuré le 05/11.]

## 8. Garantie légale de conformité

Encadré obligatoire pour un service numérique fourni en continu [D211-4, modèle de l'annexe, période adaptée à chaque offre] :

> Le consommateur a droit à la mise en œuvre de la garantie légale de conformité en cas d'apparition d'un défaut de conformité durant la période de fourniture du service numérique : pendant le mois payé pour Premium au mois, jusqu'au 9 septembre 2027 pour le Pack Parcoursup. Durant ce délai, le consommateur n'est tenu d'établir que l'existence du défaut de conformité et non la date d'apparition de celui-ci.
>
> La garantie légale de conformité emporte obligation de fournir toutes les mises à jour nécessaires au maintien de la conformité du service numérique durant cette même période.
>
> La garantie légale de conformité donne au consommateur droit à la mise en conformité du service numérique sans retard injustifié suivant sa demande, sans frais et sans inconvénient majeur pour lui.
>
> Le consommateur peut obtenir une réduction du prix en conservant le service numérique, ou il peut mettre fin au contrat en se faisant rembourser intégralement contre renoncement au service numérique, si :
> 1° Le professionnel refuse de mettre le service numérique en conformité ;
> 2° La mise en conformité du service numérique est retardée de manière injustifiée ;
> 3° La mise en conformité du service numérique ne peut intervenir sans frais imposés au consommateur ;
> 4° La mise en conformité du service numérique occasionne un inconvénient majeur pour le consommateur ;
> 5° La non-conformité du service numérique persiste en dépit de la tentative de mise en conformité du professionnel restée infructueuse.
>
> Le consommateur a également droit à une réduction du prix ou à la résolution du contrat lorsque le défaut de conformité est si grave qu'il justifie que la réduction du prix ou la résolution du contrat soit immédiate. Le consommateur n'est alors pas tenu de demander la mise en conformité du service numérique au préalable.
>
> Dans les cas où le défaut de conformité est mineur, le consommateur n'a droit à l'annulation du contrat que si le contrat ne prévoit pas le paiement d'un prix.
>
> Toute période d'indisponibilité du service numérique en vue de sa remise en conformité suspend la garantie qui restait à courir jusqu'à la fourniture du service numérique de nouveau conforme.
>
> Ces droits résultent de l'application des articles L. 224-25-1 à L. 224-25-31 du code de la consommation.
>
> Le professionnel qui fait obstacle de mauvaise foi à la mise en œuvre de la garantie légale de conformité encourt une amende civile d'un montant maximal de 300 000 euros, qui peut être porté jusqu'à 10 % du chiffre d'affaires moyen annuel (article L. 242-18-1 du code de la consommation).
>
> Le consommateur bénéficie également de la garantie légale des vices cachés en application des articles 1641 à 1649 du code civil, pendant une durée de deux ans à compter de la découverte du défaut. Cette garantie donne droit à une réduction de prix si le service numérique est conservé, ou à un remboursement intégral contre renonciation au service numérique.

[Adaptation faite : « contenu numérique ou service numérique » réduit à « service numérique », et le « X » de l'annexe remplacé par la période de chaque offre, comme D211-4 le demande. À relire : le modèle dit « contenu numérique ou service numérique » ; garder les deux termes est l'option la plus prudente.]

Pour faire jouer cette garantie : contact@clairiere.eu.

Ce qui n'est **pas** un défaut de conformité : Claire est une intelligence artificielle et peut se tromper ; ses réponses aident à préparer un choix et ne remplacent ni les sites officiels ni un conseiller (voir les conditions d'utilisation). [À l'avis : portée de cette phrase face à la garantie, qui s'apprécie sur la description du service.]

## 9. Réclamation et médiation

Pour toute réclamation : contact@clairiere.eu.

Si votre réclamation n'a pas abouti, vous pouvez recourir gratuitement au médiateur de la consommation : [À COMPLÉTER, D3 : nom, site, adresse du médiateur]. [L612-1 : « Tout consommateur a le droit de recourir gratuitement à un médiateur de la consommation […] le professionnel garantit au consommateur le recours effectif à un dispositif de médiation » ; L616-1 et R221-2 11° : ses coordonnées doivent figurer ici. Lu le 09/11 : obligation établie.]

## 10. Droit applicable

Ces conditions sont soumises au droit français. [À l'avis : clause de juridiction, sans pouvoir priver le consommateur des règles protectrices de son pays de résidence.]
