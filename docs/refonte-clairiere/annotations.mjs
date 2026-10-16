// Annotations de la carte de la refonte Clairière (ordre 2026-10-15-1634, phase A).
//
// Ce fichier porte ce qui ne se lit pas dans l'atelier : route, composants, source des
// données, manques, lot. Les identifiants (fichier, page, titre, taille) ne sont PAS ici :
// scripts/refonte-clairiere/carte.mjs les lit dans atelier/canvas.json et refuse de
// produire la carte si un écran retenu n'a pas d'entrée ou si une entrée ne correspond à
// aucun écran.
//
// Références : S = site au commit de prod fb1ca08, M = moteur OrientIA origin/main
// 104ef0a1 (supposé égal à l'image servie par Railway, à vérifier par
// `railway deployment list` avant le lot 1). Chaque manque cite la ligne qui le mesure.

// ---------------------------------------------------------------------------
// Sources de données nommées une fois, citées par clé dans les écrans.
// ---------------------------------------------------------------------------
export const SOURCES = {
  profil: "stockage local `orientai_profile_v1`, champ firstName seul (S src/contexts/profile-context.tsx:28) ; le champ audience n'a plus d'usage",
  historique: "stockage local `orientai_history_v2`, 50 conversations max avec leurs messages (S src/lib/storage/conversations.ts:11, 20-51)",
  possibilites: "stockage local `orientai_possibilites_v1` (S src/lib/storage/possibilites.ts:17) + GET /api/v2/fiches pour le rafraîchissement (S src/lib/api/fiches.ts:15-36)",
  completions: "stockage local `orientai_calendar_completions_v1` (S src/lib/calendar/completions.ts:16)",
  dates: "SOURCE PROVISOIRE : dates de démo 2027 (décision du 14/10, README de l'atelier l.147-148), dans un module unique src/lib/clairiere/dates.ts à créer au lot 0, remplaçable par le calendrier officiel 2027 dès sa publication ; étapes, textes et liens repris de TIMELINE_2026 (S src/lib/calendar/timeline.ts:81, 24 événements)",
  rdv: "SOURCE PROVISOIRE, outil d'agenda à choisir au lot 3 : créneaux réels d'Ella et de Matteo pour la version équipe (Matteo 12672, 12674) ; dans l'atelier, créneaux fictifs (README l.171) ; stockage local du rendez-vous à créer (S : la réservation est inerte, booking-client.tsx:146-151, 377)",
  resume: "POST /api/v1/summarize (S src/app/api/[[...route]]/route.ts:435-436, Mistral mistral-small-2603), règles de S src/lib/booking/prompts.ts",
  reglages: "stockage local `orientai_a11y_prefs_v1` réduit à dyslexie + taille du texte (S src/hooks/use-a11y-prefs.ts:6-14)",
  fixe: "données fixes du site (textes de l'atelier)",
  flux: "flux POST /api/v1/ask/stream relayé vers M /v2/answer/stream (S route.ts:154-210 ; M src/api/server.py:296)",
  etapes: "trames `etape` {texte, n, outil} et `etape_fin` {n, trouve, erreur, texte} (M src/api/v2.py:400-404 ; textes M src/v2/pipeline.py:223-331)",
  token: "trame `token` {content}, texte entier en une fois (M v2.py:512)",
  sources: "trame `sources` : formations {source, id, nom, etablissement, ville} et procédures {id, nom, titre, provenance} (M v2.py:509, src/api/forme.py:177-225)",
  formations: "trame `formations` {blocs[{plateforme, forme, formations[{id, nom, etablissement, commune, apprentissage, lien, type_libelle, chiffres[{champ, libelle, session, valeur, unite, source}]}]}]} (M forme.py:125-156)",
  verification: "done.verification {etapes, chiffres_verifies, fiches, pages_procedure, ouvrir} : des COMPTES seulement (M forme.py:161-172)",
  aide: "done.aide {niveau leger|fort, type complet|doux, position tete|fin, texte} (M src/v2/routeur.py:369-370)",
  court_circuit: "done.court_circuit (bool) ; crise et hors sujet passent tous deux par le court-circuit (M routeur.py:291, 318, 332)",
  secours: "done.secours aucun|brouillon|fiches|vide (M v2.py:516 ; pipeline.py:773-796)",
  erreurs: "trame `error` {code ORIENTIA_TIMEOUT|MODELE_EN_PANNE|INTERNAL|REPONSE_VIDE} (M v2.py:472-504) et erreurs HTTP du relais (S route.ts:233-234)",
  fiche: "GET /api/v2/fiches : rubriques taux_acces, places, candidats, mentions_admis, bac_admis, cout (M src/api/fiches.py:32-45, 138-165)",
};

// ---------------------------------------------------------------------------
// Manques nommés une fois (côté moteur ou côté site), cités par clé.
// ---------------------------------------------------------------------------
export const MANQUES = {
  "M-crise": "moteur : numéros de crise en texte seul (M src/rag/scope_classifier.py:216-232) ; champ structuré à créer, et un marqueur qui distingue la crise du hors sujet (les deux sont `court_circuit`, M routeur.py:291-332)",
  "M-aide-numeros": "moteur : les numéros de l'encart d'aide (SOS Amitié, 3114) sont dans le texte Markdown AIDE (M routeur.py:166-169) ; l'atelier les affiche en lignes touchables, il faut les mêmes en champ structuré",
  "M-signalement": "moteur : `done.tour_id` en prod avec M1 (094f628) ; POST /v2/signalements et son stockage (M2, OrientIA PR #276) prêts, PAS déployés (déploiement sur go de Matteo) : d'ici là le relais du site rend le 404 du moteur et la fenêtre montre l'échec d'envoi (Q11)",
  "M-verifie-listes": "moteur : verification() ne rend que des comptes (M forme.py:161-172) ; le panneau liste les fiches lues et les pages officielles par nom (à reconstituer depuis la trame `sources` si elle suffit, à mesurer)",
  "M-verifie-filtres": "moteur : les filtres d'une recherche ratée ne sont pas transmis (M forme.py:166 ne copie pas `arguments`) ; `apprentissage` n'est même pas dans la phrase d'étape (M pipeline.py:225-239)",
  "M-fiche-tendance": "moteur : pas de série sur 3 sessions pour l'anneau et sa tendance (grep tendance vide dans M src/api)",
  "M-fiche-carte": "moteur : lat/lon lus côté outils seulement (M src/v2/outils.py:651, 665), jamais exposés par l'API",
  "M-fiche-promo": "moteur : boursiers et part de l'académie absents des rubriques de /v2/fiches (M fiches.py:32-45 : bac_admis seulement) ; à vérifier dans la base",
  "M-fiche-insertion": "moteur : insertion exclue de /v2/fiches par conception (M fiches.py:8-9) ; la fiche de l'atelier l'affiche : décision à prendre, pas un oubli",
  "S-aide": "site : done.aide, done.court_circuit, done.secours ne sont lus nulle part (grep vide dans S src, inventaire site §3)",
  "S-flux-arret": "site : l'arrêt existe (S conversations-context registerInflightAbort) mais l'état « Vous avez arrêté la réponse » est à créer",
  "S-route-conversation": "site : aucune page de conversation, « Récents » renvoie vers / (S src/components/app-shell/Sidebar.tsx:209-211)",
  "S-recherche-historique": "site : aucune recherche dans l'historique (README l.42)",
  "S-effacer": "site : aucune fonction d'effacement (README l.40)",
  "S-rdv-stockage": "site : aucun rendez-vous enregistré, la réservation est inerte (S booking-client.tsx:146-151 ; BookingConfirmation jamais atteinte)",
  "S-rdv-reel": "à trancher avant la mise en ligne : vrai outil d'agenda et page Confidentialité (README l.47)",
  "S-dates-2027": "à trancher avant la mise en ligne : « dates 2027 à venir » tant que le calendrier officiel n'est pas publié (README l.45-46)",
  "S-tts": "site : TTSButton existe (S src/components/chat/Message.tsx:181), à reprendre dans la rangée copier / écouter / drapeau",
};

// ---------------------------------------------------------------------------
// Valeurs par défaut par page de l'atelier, complétées écran par écran.
// ---------------------------------------------------------------------------
const COQUILLE = "Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx)";

export const PAGES = {
  home: {
    route: "/",
    composants: [COQUILLE, "Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice)", "Champ de question : remplacé (S MessageInput.tsx)", "Frise « Vos dates » : nouvelle"],
    donnees: ["profil", "historique", "possibilites", "dates", "fixe"],
    manques: ["S-dates-2027"],
    lot: "1",
  },
  conversation: {
    route: "/conversation/[id] (nouvelle, conversations locales)",
    composants: [COQUILLE, "Fil de conversation : remplacé (S Conversation.tsx, Message.tsx)", "Champ flottant : remplacé (S MessageInput.tsx)"],
    donnees: ["flux", "etapes", "token", "sources", "formations", "verification", "historique"],
    manques: ["S-route-conversation"],
    lot: "1",
  },
  cas: {
    route: "/conversation/[id]",
    composants: ["Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147"],
    donnees: ["flux", "token", "aide", "court_circuit"],
    manques: [],
    lot: "1 (sous-lot 1c)",
  },
  pannes: {
    route: "/conversation/[id]",
    composants: ["Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx"],
    donnees: ["flux", "erreurs", "secours"],
    manques: [],
    lot: "1 (sous-lot 1c)",
  },
  possibilites: {
    route: "/mes-possibilites",
    composants: [COQUILLE, "Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts"],
    donnees: ["possibilites"],
    manques: [],
    lot: "2",
  },
  verifie: {
    route: "/conversation/[id]",
    composants: ["Panneau Vérifié sous le badge : remplacé (S VerifieLigne.tsx, ouvert seulement si verification.ouvrir, Message.tsx:162-164)"],
    donnees: ["verification", "sources", "etapes"],
    manques: ["M-verifie-listes", "M-verifie-filtres"],
    lot: "1",
  },
  echeances: {
    route: "/echeances (remplace /calendrier, redirection)",
    composants: [COQUILLE, "Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero)", "Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités"],
    donnees: ["dates", "completions"],
    manques: ["S-dates-2027"],
    lot: "3 (sous-lot 3a)",
  },
  rendezvous: {
    route: "/rendez-vous",
    composants: [COQUILLE, "Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés)", "Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752)", "Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page", "Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr", "Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)"],
    donnees: ["rdv", "resume", "historique"],
    manques: ["S-rdv-reel"],
    lot: "3 (sous-lot 3c)",
  },
  reglages: {
    route: "/reglages (nouvelle, remplace le panneau A11ySettings)",
    composants: [COQUILLE, "Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE"],
    donnees: ["profil", "reglages", "historique", "possibilites", "completions"],
    manques: ["S-effacer"],
    lot: "3 (sous-lot 3b)",
  },
};

// ---------------------------------------------------------------------------
// Écrans retenus : une entrée par fichier, même vide. Les champs donnés ici
// s'AJOUTENT à ceux de la page (composants, donnees, manques) ou la remplacent
// (route, lot).
// ---------------------------------------------------------------------------
// Version CIO de Rendez-vous : construite plus tard, quand il y aura des conseillers (Matteo 12674, 15/10).
const HORS = "hors refonte, plus tard (version CIO, Matteo 12674)"

export const ECRANS = {
  // 1. Home
  "Dir-1-matiere.dc.html": { lot: "0 (coquille) puis 1 (contenu)" },
  "Home-1-tel-d1.dc.html": { lot: "0 (coquille) puis 1 (contenu)", composants: ["Carte « Prochaine date Parcoursup » : nouvelle"] },
  "Home-1b-sans-menu-ordi.dc.html": { lot: "0", composants: ["Repli de la barre latérale : repris de S AppShell.tsx:46-53, présentation nouvelle", "Symbole : logos/symbole-sombre.svg sur le site ; pour la référence, la pièce de l'atelier en ligne déposée par Jarvis le 15/10 (atelier/_blob/6e925716….svg, mêmes 81 cercles, sérialisation différente)"] },
  "Home-1c-calendrier-vide-ordi.dc.html": { composants: ["3 cartes vers Mes possibilités, Échéances, Rendez-vous : nouvelles"], donnees: ["completions"] },
  "Home-1c-calendrier-vide-tel.dc.html": { donnees: ["completions"] },
  "Home-1d-menu-tel-feuille-verte.dc.html": { lot: "0", composants: ["Feuille du bas verte : nouvelle (remplace le tiroir gauche S SidebarMobile.tsx:37-40)"] },
  "Home-2-retour-ordi.dc.html": { composants: ["Historique groupé (Aujourd'hui, Cette semaine, Plus ancien) et compteur : nouveaux (remplace « Récents » S Sidebar.tsx:194-227)"] },
  "Home-2-retour-tel.dc.html": {},
  "Home-2-menu-tel-retour.dc.html": { lot: "0 (feuille) puis 1 (historique en cartes glissantes)", composants: ["Historique en cartes glissantes : nouveau"] },
  "Home-3-rdv-ordi.dc.html": { donnees: ["rdv"], manques: ["S-rdv-stockage"], composants: ["Le rendez-vous devient la date proche de « Vos dates »", "Variante équipe (visio avec Ella, 18 h 00) validée par Matteo (12678, 15/10) : la SAUVEGARDE fait foi, pas l'atelier en ligne ; fichier à recopier dans atelier/ et empreinte à refaire au début du lot 1 (consigne de Jarvis du 15/10)"] },
  "Home-3-rdv-tel.dc.html": { donnees: ["rdv"], manques: ["S-rdv-stockage"], composants: ["Carte « Votre rendez-vous »", "Variante équipe validée (Matteo 12678), même consigne que l'écran ordinateur"] },
  "Home-4-recherche-ordi.dc.html": { composants: ["Champ de recherche dans « Vos questions » : nouveau"], manques: ["S-recherche-historique"] },
  "Home-4-recherche-tel.dc.html": { route: "/questions (nouvelle, téléphone, ouverte par « Tout voir »)", composants: ["Page « Vos questions » : nouvelle"], manques: ["S-recherche-historique"] },

  // 2. Conversation
  "Conv-1-attente-ordi.dc.html": { composants: ["Étapes en cours et symbole animé (éclosion, logos/symbole-anime.svg.txt, charte du mouvement du prototype)", "Bouton Arrêter"] },
  "Conv-1-attente-tel.dc.html": {},
  "Conv-2C-reponse-ordi.dc.html": { composants: ["Badge « Vérifié dans N sources officielles », sources en exposants + pastilles : remplacés (S TextesOfficiels.tsx)", "Rangée copier / écouter / drapeau"], manques: ["S-tts"] },
  "Conv-2C-reponse-tel.dc.html": { manques: ["S-tts"] },
  "Conv-3-formations-ordi.dc.html": { composants: ["Cartes de formation (3 chiffres, signet Sauvegarder) : remplacent S FormationsBlocs.tsx (liste, tableau, fiche) ; aucun tableau"], donnees: ["possibilites"] },
  "Conv-3-formations-tel.dc.html": { donnees: ["possibilites"] },
  "Conv-5-fiche-ordi.dc.html": { lot: "2", route: "/conversation/[id]?fiche=<id> (proposé, pour l'état reproductible)", composants: ["Fiche formation : remplace S src/components/panneau/PanneauFiche.tsx:385 ; la barre latérale se replie tant que la fiche est ouverte", "Carte de France avec repère : nouvelle (fond de carte réel à brancher, MapLibre ou équivalent, README l.64-65)"], donnees: ["fiche", "possibilites"], manques: ["M-fiche-tendance", "M-fiche-carte", "M-fiche-promo", "M-fiche-insertion"] },
  "Conv-5-fiche-tel.dc.html": { lot: "2", route: "/conversation/[id]?fiche=<id>", composants: ["Fiche en feuille du bas haute"], donnees: ["fiche", "possibilites"], manques: ["M-fiche-tendance", "M-fiche-carte", "M-fiche-promo", "M-fiche-insertion"] },

  // 3. Cas sensibles
  "Cas-1-crise-ordi.dc.html": { composants: ["6 numéros, le 15 en premier, deux colonnes ; titre neutre « Conversation » ; pas de badge ; champ « Écrire à Claire »"], manques: [] },
  "Cas-1-crise-tel.dc.html": { manques: [] },
  "Cas-2-aide-fort-ordi.dc.html": { composants: ["Encart au-dessus de la réponse (aide.position = tete)"], donnees: ["sources", "verification"], manques: [] },
  "Cas-2-aide-fort-tel.dc.html": { donnees: ["sources", "verification"], manques: [] },
  "Cas-3-aide-leger-ordi.dc.html": { composants: ["Encart après les sources (aide.position = fin)"], donnees: ["sources"], manques: [] },
  "Cas-3-aide-leger-tel.dc.html": { donnees: ["sources"], manques: [] },
  "Cas-4-phrase-douce-ordi.dc.html": { composants: ["Phrase douce .doux en fin de réponse, avant les sources (aide.type = doux)", "Cartes compactes (2 cartes ou moins, lib/clairiere/cartes.ts) ; comparé à une référence dérivée : cartes et note sous l'essentiel (place absente de la trame, décision Jarvis 15/10 23h33, à confirmer par Matteo), « 17 places » en insécable (accord 16/10 00h22)"], donnees: ["sources", "formations"] },
  "Cas-4-phrase-douce-tel.dc.html": { donnees: ["sources"] },
  "Cas-5-hors-sujet-ordi.dc.html": { composants: ["Réponse simple sans badge"] },
  "Cas-5-hors-sujet-tel.dc.html": {},

  // 4. Pannes et Signaler
  "Pan-1-reponse-incomplete-ordi.dc.html": { composants: ["Réponse de secours : phrase du moteur en gras, cartes de formation, « Reprendre la question » (ReponseSecours dans Reponse.tsx, lireSecours dans reponse.ts) ; pastilles tirées des sources des chiffres des cartes (cartes.ts : le secours n'écrit pas « Sources : »)"], donnees: ["formations", "sources", "verification"] },
  "Pan-1-reponse-incomplete-tel.dc.html": { donnees: ["formations"] },
  "Pan-2-connexion-perdue-ordi.dc.html": { composants: ["Échec réseau côté élève : la question est gardée"] },
  "Pan-2-connexion-perdue-tel.dc.html": {},
  "Pan-3-claire-indisponible-ordi.dc.html": { composants: ["Erreur moteur ou délai total"] },
  "Pan-3-claire-indisponible-tel.dc.html": {},
  "Pan-4-reponse-arretee-ordi.dc.html": { composants: ["« Vous avez arrêté la réponse. » + Relancer"], manques: [] },
  "Pan-4-reponse-arretee-tel.dc.html": { manques: [] },
  "Pan-5-signaler-ordi.dc.html": { composants: ["Petite fenêtre Signaler : src/components/clairiere/conversation/Signaler.tsx (3 motifs, détail facultatif, identifiant du tour joint sans être affiché) ; relais POST /api/v1/signalements (route.ts, lib/clairiere/signalement.ts) ; échec d'envoi : Q11"], manques: ["M-signalement"] },
  "Pan-5-signaler-tel.dc.html": { composants: ["Feuille du bas Signaler"], manques: ["M-signalement"] },
  "Pan-6-signale-ordi.dc.html": { composants: ["Drapeau plein + « Merci, c'est transmis. »"], manques: ["M-signalement"] },
  "Pan-6-signale-tel.dc.html": { manques: ["M-signalement"] },

  // 5. Mes possibilités
  "Pos-1-parcours-ordi.dc.html": { composants: ["Légende par type (licence, BUT, école), suites en pointillés, croix pour retirer"] },
  "Pos-1-parcours-tel.dc.html": { composants: ["Une formation par ligne + piste alignée sur la règle des années"] },
  "Pos-2-vide-ordi.dc.html": { composants: ["Carrousel CSS de 4 formations réelles (3 s chacune), repli prefers-reduced-motion ; @keyframes carte-defile, signet-plein, signet-anneau de clairiere.css"], donnees: ["fixe"] },
  "Pos-2-vide-tel.dc.html": { donnees: ["fixe"] },
  "Pos-3-une-ordi.dc.html": { composants: ["Invitation « Demander à Claire »"] },
  "Pos-3-une-tel.dc.html": {},

  // 6. Vérifié
  "Ver-1-ouvert-ordi.dc.html": { composants: ["En tête « N chiffres de cette réponse retrouvés » (chiffres_verifies), fiches lues cliquables, pages officielles en lien externe"] },
  "Ver-1-ouvert-tel.dc.html": {},
  "Ver-2-absence-ordi.dc.html": { composants: ["Absence affirmée : ouvert tout seul (ouvrir = true), « Cherché sans résultat » en pointillés avec la recherche nommée"] },
  "Ver-2-absence-tel.dc.html": {},

  // 7. Échéances
  "Ech-1-annee-ordi.dc.html": { composants: ["Prochaine étape en tête (date en grand, site officiel, C'est fait)", "Frise de l'année déc. à sept., une piste par démarche, trait ocre pour aujourd'hui", "Filtres par démarche"] },
  "Ech-1-annee-tel.dc.html": { composants: ["Filtres défilants sur une ligne"] },
  "Ech-2-coche-ordi.dc.html": { composants: ["« C'est fait » en un geste avec Annuler (toast de l'atelier, pas sonner : la classe .toast de clairiere.css, en position absolue comme l'atelier ; en position fixe le texte est lissé autrement, 175 pixels au compte strict)"] },
  "Ech-2-coche-tel.dc.html": {},
  "Ech-3-bas-ordi.dc.html": { composants: ["« Déjà fait » avec « Remettre à faire », provenance des dates"] },
  "Ech-3-bas-tel.dc.html": {},

  // 8. Rendez-vous
  "Rdv-1-reserver-ordi.dc.html": { composants: ["Ville ou code postal tapés, 3 CIO les plus proches + visio, semaine, créneaux, résumé modifiable, récapitulatif vert"], lot: HORS },
  "Rdv-1-reserver-tel.dc.html": { lot: HORS },
  "Rdv-1-reserver-tel-bas.dc.html": { composants: ["Résumé lu en entier, e-mail, barre Réserver"], lot: HORS },
  "Rdv-1b-mois-ordi.dc.html": { composants: ["« Voir le mois » déplie le mois"], lot: HORS },
  "Rdv-1b-mois-tel.dc.html": { lot: HORS },
  "Rdv-2-confirme-ordi.dc.html": { composants: ["Confirmation façon Échéances : agenda, déplacer ou annuler, retirer le résumé"], lot: HORS },
  "Rdv-2-confirme-tel.dc.html": { lot: HORS },
  "Rdv-3-retour-ordi.dc.html": { composants: ["Le prochain rendez-vous en tête, un seul à venir à la fois"], lot: HORS },
  "Rdv-3-retour-tel.dc.html": { lot: HORS },
  "Rdv-4-equipe-ordi.dc.html": { composants: ["Version équipe, celle qui va en prod (Matteo 12674) : 20 minutes en visio avec Ella ou Matteo"] },
  "Rdv-4-equipe-tel.dc.html": {},
  "Rdv-4-equipe-tel-bas.dc.html": {},
  "Rdv-5-equipe-confirme-ordi.dc.html": {},
  "Rdv-5-equipe-confirme-tel.dc.html": {},

  // 9. Réglages
  "Reg-1-page-ordi.dc.html": { composants: ["Vous (prénom, Retirer), Lecture (taille du texte, police dyslexie), Vos données (effacer), À propos (liens vers des pages reportées, voir la liste des pages sans écran)"] },
  "Reg-1-page-tel.dc.html": { composants: ["Bloc « À propos » ajouté à l'atelier (gen_regl.py l.1717 l'omettait, l'écran bas l'a ; sauvegarde corrigée par Jarvis le 15/10, sha256 2571ce1f)"] },
  "Reg-1-page-tel-bas.dc.html": {},
  "Reg-2-effacer-ordi.dc.html": { composants: ["Confirmation « Tout effacer » (fenêtre), comptes réels"] },
  "Reg-2-effacer-tel.dc.html": { composants: ["Confirmation en feuille du bas"] },
  "Reg-3-tres-grand-ordi.dc.html": { lot: "3, après le lot 1 (agit sur la conversation)", route: "/conversation/[id]", composants: ["Classes tg-o / tg-t sur question et réponse seulement"], donnees: ["flux", "token", "sources"] },
  "Reg-3-tres-grand-tel.dc.html": { lot: "3, après le lot 1 (agit sur la conversation)", route: "/conversation/[id]", donnees: ["flux", "token", "sources"] },
};
