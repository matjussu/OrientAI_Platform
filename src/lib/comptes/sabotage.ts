/** Leviers de falsification (règle 9), `CLAIRIERE_SABOTAGE_COMPTES`, jamais posés en prod. Chacun a un test qui exige le défaut. */
export type Sabotage =
  | "age_ignore" // l'âge minimum n'est plus contrôlé
  | "refus_sans_suppression" // moins de 15 ans : refus, mais le compte reste
  | "suppression_partielle" // la suppression du compte laisse le profil et les clés
  | "profil_en_clair" // le prénom part en clair dans la base
  | "courriel_prod_affiche" // le mode d'affichage reste ouvert en production
  | "code_en_clair" // le code à 6 chiffres est stocké en clair
  | "quota_non_atomique" // la réservation lit puis écrit
  | "avis_non_verifie" // la signature de l'avis n'est plus contrôlée
  | "solde_double" // un second avis solde encore
  | "quitte_gratuit" // une question quittée une fois le texte reçu ne compte pas
  | "introuvable_sans_rendu" // contrat de reprise 6.1 : une réponse introuvable ne rend jamais la question
  | "introuvable_sans_conversation" // contrat de reprise 6.1 : la conversation de la reprise n'est plus comparée à celle du tour
  | "introuvable_reserve_solde" // contrat de reprise 6.1 : un tour encore réservé est soldé en panne (la course de la relecture du 16/11)
  | "texte_jamais_note" // contrat de reprise 6.1 : `texte_envoye` de l'avis n'est jamais rangé
  | "sensible_stockee" // une conversation sensible reste en base
  | "effacement_partiel" // l'effacement laisse les conversations
  | "tache_sans_secret" // la tâche quotidienne s'ouvre à n'importe qui
  | "tache_panne_muette" // une étape en panne se dit réussie
  | "tache_retard_muet" // plus aucun passage, et personne n'est prévenu
  | "rejeu_inerte" // le rejeu des effacements ne retire rien
  | "transport_non_oublie" // un compte effacé reste dans les journaux de Brevo
  | "courriels_ouverts" // la route des e-mails affichés ignore son drapeau
  | "courriels_paiement_sans_garde" // un e-mail de paiement repart à chaque livraison
  | "webhook_sans_signature" // n'importe qui ouvre un droit par le webhook
  | "session_autre_compte" // confirmer ouvre le droit d'un autre compte
  | "mineur_sans_accord" // un mineur paie sans l'accord d'un parent
  | "double_achat" // un compte déjà abonné repaie
  | "droit_sans_paiement" // une session impayée ouvre le droit
  | "suppression_sans_resilier" // le compte part, l'abonnement continue de débiter
  | "remboursement_sans_annuler" // remboursé, l'abonnement continue de débiter
  | "annulation_echec_muette" // l'annulation échoue, personne ne le sait et Stripe ne rejoue pas
  | "partiel_ferme_droit" // un remboursement partiel ferme le droit et annule l'abonnement
  | "fin_ferme_autre_droit" // la fin d'un ancien abonnement ferme le droit d'un nouvel achat
  | "fin_tache_sans_parent" // la tâche quotidienne ferme un droit payé par un parent sans le prévenir (la fin après une résiliation)
  | "suppression_oublie_rembourse" // un compte remboursé part, son abonnement encore actif continue
  | "rappel_deux_fois" // un rappel repart à chaque passage, y compris vers un compte parti entre-temps
  | "rappel_sans_case" // un rappel part sans la case des notifications
  | "rappel_toute_classe" // un rappel Parcoursup part à toutes les classes
  | "desinscription_sans_signature" // n'importe qui désinscrit n'importe quel compte
  | "console_fuite_prenom" // la fiche de compte de la console rend le prénom chiffré
  | "console_fuite_conversation" // la fiche de compte de la console rend les conversations chiffrées
  | "console_sans_session" // le secret de la console suffit, sans session de Matteo
  | "console_journal_hors_transaction" // le journal de la console s'écrit hors de la transaction du geste
  | "merci_sans_garde" // le remerciement d.achat repart à chaque confirmation ou livraison du même paiement
  | "retractation_hors_delai" // la fonction de rétractation reste ouverte après la fin du délai
  | "retractation_prorata_sans_case" // sans demande de commencer tout de suite, une part reste quand même due
  | "retractation_droit_reste_ouvert" // l'accès payant continue après la rétractation
  | "retractation_sans_annuler" // rétracté, l'abonnement continue de débiter
  | "retractation_double_remboursement" // un remboursement rejoué part une seconde fois
  | "retractation_panne_muette" // un accusé ou un remboursement en panne, et personne ne le sait
  | "retractation_autre_compte" // un parent se rétracte sur l'achat d'un autre lien, ou un élève sur l'achat de son parent
  | "retractation_sans_repli_client" // juste après le paiement, la facture n'a pas encore son paiement : rien ne rembourse
  | "case_ignoree" // la case cochée au paiement ne passe pas sur le droit
  | "case_apres_paiement" // la case s'écrit encore après le paiement
  | "case_autre_session" // la case s'écrit sur la session d'un autre compte
  | "confirmation_sans_conditions" // la confirmation d'achat part sans les conditions de vente jointes
  | "purge_parent_inerte" // l'adresse d'un parent sans achat reste indéfiniment
  | "purge_parent_achats" // la purge efface aussi l'adresse d'un parent qui a payé
  | "historique_tout_ou_rien" // au-delà de 50 conversations, le chargement jette tout l'historique de l'appareil
  | "fusion_sans_plafond" // la fusion avec le serveur dépasse 50 conversations
  | "plafond_sans_garder" // au plafond, une conversation laissée sur l'appareil part comme les autres
  | "adresse_parent_en_clair" // le bandeau « En attente » rend l'adresse du parent en entier
  | "lien_annule_ouvert" // un lien annulé par l'élève paie encore
  | "annulation_inerte" // « Annuler la demande » et un nouvel envoi laissent l'ancien lien en attente
  | "renvoi_sans_limite" // « Renvoyer » échappe à la limite de 3 envois par jour
  | "relecture_mineur_cochee" // un 15-17 ans a la case « Aider à améliorer Claire » cochée d'avance
  | "relecture_fermee_ecrite" // la case s'écrit pour un compte à qui elle n'est pas montrée
  | "comptage_double" // un avis rejoué écrit une seconde ligne de comptage pour le même tour
  | "comptage_sans_variable" // le comptage s'écrit sans CLAIRIERE_COMPTAGE
  | "signalement_double" // un signalement déjà reçu (200 du moteur) est compté une seconde fois
  | "copie_sans_case" // une copie s'écrit sans que la case vaille oui
  | "copie_apres_detresse" // une copie s'écrit dans une conversation marquée (détresse, santé, panne)
  | "decocher_sans_effacer" // décocher la case laisse les copies
  | "copie_en_clair" // le texte d'une copie est écrit sans chiffrement
  | "relecture_lecture_sans_journal" // lire une conversation gardée ne laisse pas de ligne au journal
  | "relecture_fuite_partielle" // « fuite » ne retire qu'un tour de la conversation
  | "memoire_sans_variable" // la mémoire s'ouvre sans CLAIRIERE_MEMOIRE=on
  | "memoire_en_clair" // la mémoire est écrite sans chiffrement
  | "memoire_sans_version" // une écriture de la mémoire écrase celle passée entre sa lecture et la sienne
  | "memoire_sans_filet" // une adresse e-mail ou un téléphone entre dans la mémoire
  | "avant_garde_30j" // l'ancienne valeur d'un changement reste au-delà de 30 jours
  | "eteindre_garde_memoire" // Éteindre ou « Tout oublier » laisse ce que Claire sait
  | "oubli_garde_reprises" // Éteindre ou « Tout oublier » laisse les reprises des conversations
  | "historique_garde_memoire" // effacer l'historique ou une conversation laisse ses résumés et ses reprises
  | "export_sans_memoire" // « Télécharger mes données » ne rend ni la mémoire, ni Ma liste, ni les reprises
  | "liste_en_clair" // Ma liste est écrite sans chiffrement
  | "liste_sans_version" // une écriture de Ma liste écrase celle passée entre sa lecture et la sienne
  | "liste_sans_plafond" // Ma liste dépasse 200 formations
  | "reception_sans_avis" // l'envoi de la mémoire s'écrit sans avis sûr (avis v1, santé vue)
  | "reception_sans_idempotence" // un second envoi du même tour écrit encore
  | "eteinte_ecrit" // mémoire éteinte : les changements et Ma liste de l'envoi s'écrivent quand même
  | "reprise_apres_oubli_rangee" // une conversation d'avant l'oubli range encore sa reprise (M-O1)
  | "changements_apres_oubli" // un tour d'après l'oubli, dans une conversation d'avant, écrit ses changements (M-O4)
  | "eleve_ecrase" // un changement de Claire remplace une correction de l'élève plus récente que le tour (M-C2)
  | "sensible_garde_memoire" // une détresse laisse ce que la conversation a appris (M-S3)
  | "sante_sans_marque" // un avis qui voit la santé ne marque pas la conversation (M-S7)
  | "avis_sur_toujours" // un avis qui voit la santé vaut quand même « sûr » (M-E2)
  | "allumee_omise" // mémoire éteinte : le bloc part sans `allumee` (M-F14)
  | "coupe_ordre_v12" // la coupe à 6 000 suit l'ordre de la v1.2, sans échéances ni `compte`
  | "livraison_sur_le" // les corrections se livrent « datées après reprise.le » au lieu de `livre_jusqu_a` (M-C3)
  | "propositions_anciennes" // les propositions d'une reprise qui n'est pas du dernier tour partent quand même (M-PR18)
  | "reponses_sur_reprise" // `reponses` prises sur le tour de la reprise au lieu du dernier tour (M-PR14)
  | "resume_conversation_sante" // une conversation marquée santé, détresse ou d'avant l'oubli est résumée quand même (M-O5)
  | "oui_avant_envoi" // le Oui au bouton s'écrit avant l'envoi signé de son tour (M-PR16, M-S8 bis)
  | "memoire_dans_historique" // `done.memoire` (valeurs des propositions) est rangé avec le message (M-PR15)

/** Posé par erreur en production, un levier n'y fait rien : l'âge ou l'effacement ne tiennent pas à l'absence d'une variable. Sous vitest, le test du refus en production a besoin de `courriel_prod_affiche`. */
export const sabotage = (s: Sabotage) => process.env.CLAIRIERE_SABOTAGE_COMPTES === s && (process.env.VERCEL_ENV !== "production" || Boolean(process.env.VITEST))
