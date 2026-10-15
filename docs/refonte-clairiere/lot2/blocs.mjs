// Déclarations de la carte du lot 2 (fiche formation 2.4, Mes possibilités 5.1 à 5.3), lues par
// scripts/refonte-clairiere/carte-lot2.mjs. Chaque texte (et chaque aria-label) de la zone du lot 2 d'un artboard doit
// correspondre à UNE déclaration de TEXTES, chaque classe à une entrée de CLASSES : le script refuse sinon, et refuse
// aussi une déclaration qui ne correspond à rien. Préfixes : S = site (OrientAI_Platform), M = moteur (OrientIA,
// lu à 094f628f, la référence déployée le 15/10).

/** Écrans du lot 2 : fichier de l'atelier, racine de la zone propre au lot (le reste de l'écran est déjà mappé par
 * CARTE.md : coquille du lot 0, conversation du lot 1). */
export const ECRANS = [
  { fichier: "Conv-5-fiche-ordi.dc.html", racine: "aside.fiche", route: "/conversation/[id]?fiche=<id>" },
  { fichier: "Conv-5-fiche-tel.dc.html", racine: "aside.fiche", route: "/conversation/[id]?fiche=<id>" },
  { fichier: "Pos-1-parcours-ordi.dc.html", racine: "section.poss", route: "/mes-possibilites" },
  { fichier: "Pos-1-parcours-tel.dc.html", racine: "section.lecture", route: "/mes-possibilites" },
  { fichier: "Pos-2-vide-ordi.dc.html", racine: "section.poss", route: "/mes-possibilites" },
  { fichier: "Pos-2-vide-tel.dc.html", racine: "section.lecture", route: "/mes-possibilites" },
  { fichier: "Pos-3-une-ordi.dc.html", racine: "section.poss", route: "/mes-possibilites" },
  { fichier: "Pos-3-une-tel.dc.html", racine: "section.lecture", route: "/mes-possibilites" },
]

/** Base de prod attendue dans couverture_fiche.json (GET /health de la prod, 15/10 21:23Z : base_sha_fichier
 * 8f1827b322de, base_empreinte 8b2cd7faadd4 ; épinglée par ATTENDU_V2J, M src/api/v2.py). */
export const BASE_PROD = "8f1827b322de3114d7b0c5b2d86911bebb7ad9aba95e9724d674ca54a7eb4950"

/**
 * Sources. `etat` : existe (déjà servi et lu), C5 (à ajouter au moteur, contrat C5-fiche.md), decision (attend
 * Matteo), site (calculé ou écrit par le site). `couverture` : clés de lot2/mesures/couverture_fiche.json.
 */
export const SOURCES = {
  "fiche.nom": { etat: "existe", origine: "M /v2/fiches `nom` (forme.nom_affiche) ; S src/lib/api/fiches.ts" },
  "fiche.etablissement": { etat: "existe", origine: "M /v2/fiches `etablissement` (libellé de la base, pas le nom court de l'atelier)" },
  "fiche.statut": { etat: "existe", origine: "M /v2/fiches `statut` (table formation)", couverture: ["statut"] },
  "fiche.taux": { etat: "existe", origine: "M /v2/fiches rubriques.taux_acces (valeur et session)", couverture: ["taux_acces_route"] },
  "fiche.places_candidats": { etat: "existe", origine: "M /v2/fiches rubriques.places et rubriques.candidats", couverture: ["places_route", "candidats_route", "anneau_complet (taux, places, candidats)"] },
  "fiche.mentions": { etat: "existe", origine: "M /v2/fiches rubriques.mentions_admis (5 parts disjointes, dont part_mention_tbf : l'atelier en dessine 4)", couverture: ["mentions_5_parts", "mention_tbf_non_nulle"] },
  "fiche.bac_general": { etat: "existe", origine: "M /v2/fiches rubriques.bac_admis, champ repartition_admis_bac_general", couverture: ["bac_general"] },
  "fiche.cout": { etat: "existe", origine: "M /v2/fiches rubriques.cout ; la ligne de l'atelier est la forme droits + CVEC", couverture: ["cout_un_chiffre_au_moins", "cout_droits_et_cvec", "cout_scolarite_annuelle"] },
  "fiche.sources": { etat: "site", origine: "M source de chaque chiffre (libellés longs) ; S table de noms courts à écrire (« Service-public.fr »)", manque: "S-noms-courts-sources" },
  "fiche.lien": { etat: "existe", origine: "M /v2/fiches `lien` et `plateforme`" },
  "C5.serie": { etat: "C5", origine: "M valeur_lue, taux_acces sessions 2023 à 2025 (règle montre_au_modele) ; aucune rubrique de la route", couverture: ["serie_taux_3_sessions", "serie_taux_2_sessions_ou_plus"], manque: "M-fiche-tendance" },
  "C5.lieu": { etat: "C5", origine: "M table lieu (rang 1) : lat, lon, precision_geo, code_departement, departement ; lus par M src/v2/outils.py:651, jamais rendus", couverture: ["coordonnees", "coordonnees_precision_formation", "coordonnees_hors_metropole", "coordonnees_a_plus_de_20_km_de_la_commune", "departement"], manque: "M-fiche-carte" },
  "C5.boursiers": { etat: "C5", origine: "M valeur_lue part_boursiers (session la plus récente)", couverture: ["boursiers"], manque: "M-fiche-promo" },
  "C5.academie": { etat: "C5", origine: "M valeur_lue part_meme_academie", couverture: ["academie", "promo_3_chiffres"], manque: "M-fiche-promo" },
  "C5.selectivite": { etat: "C5", origine: "M formation.selectivite (« formation sélective » / « formation non sélective »), aussi dans la trame formations (Q16)", couverture: ["selectivite", "non_selective"], manque: "M-selectivite" },
  "C5.prepa": { etat: "C5", origine: "aucun champ dans la base : règle proposée sur formation.filiere = « Formation d'ingénieur Bac + 5 » (Q16)", couverture: ["prepa_integree_filiere_ingenieur_bac5", "prepa_integree_intitule"], manque: "M-prepa-integree" },
  "Q7.insertion": { etat: "decision", origine: "M insertion_lue et champs insertion_nationale_* ; exclus de /v2/fiches par conception (M src/api/fiches.py:8-9, Matteo 11140)", couverture: ["insertion_etablissement_avec_taux", "insertion_nationale_seule"], manque: "M-fiche-insertion" },
  "site.duree": { etat: "site", origine: "S src/lib/panneau/durees.ts (placer, texteDuree), depuis le type" },
  "site.suites": { etat: "site", origine: "S src/lib/panneau/suites.ts:7-21 (repères validés par Matteo 11143), joints par « , ou »" },
  "site.possibilites": { etat: "existe", origine: "S src/lib/storage/possibilites.ts (instantané : nom, établissement, commune, type, domaine(s), taux, places), rafraîchi par /v2/fiches" },
  "site.domaine": { etat: "existe", origine: "S instantané `domaines` (M2) ou `domaine`, libellé en capitales" },
  "site.type": { etat: "site", origine: "S instantané `type` : 3 couleurs dans l'atelier (licence, BUT, école), aucune pour les autres types", manque: "S-couleurs-types" },
  "site.carrousel": { etat: "site", origine: "4 formations réelles fixes, textes de l'atelier (psup:4098, psup:32743, psup:23251, psup:4188 dans la base 8f1827b322de)" },
  "site.vignette": { etat: "site", origine: "contour SVG de l'atelier (France et Corse), repère projeté depuis C5.lieu ; clic vers la carte zoomée (fond de carte à choisir)", manque: "S-fond-de-carte" },
  "site.derive": { etat: "site", origine: "texte construit à partir d'autres sources de la même fiche ou ligne" },
  "site.fixe": { etat: "site", origine: "texte d'interface de l'atelier, recopié" },
}

/** Manques nouveaux du lot 2 (ceux de CARTE.md gardent leur nom : M-fiche-tendance, M-fiche-carte, M-fiche-promo,
 * M-fiche-insertion). */
export const MANQUES = {
  "M-fiche-tendance": "moteur : aucune série de sessions rendue pour l'anneau et sa tendance",
  "M-fiche-carte": "moteur : coordonnées jamais rendues par l'API",
  "M-fiche-promo": "moteur : boursiers et part de l'académie absents de /v2/fiches (la base les a)",
  "M-fiche-insertion": "moteur : insertion exclue de /v2/fiches par conception ; décision de Matteo (Q7)",
  "M-selectivite": "moteur : sélectivité dans la base (formation.selectivite), ni dans /v2/fiches ni dans la trame formations",
  "M-prepa-integree": "moteur : aucun champ « prépa intégrée » ; règle sur la filière à valider",
  "S-noms-courts-sources": "site : noms courts des sources pour la note sous la fiche (« Parcoursup 2025, Service-public.fr »)",
  "S-couleurs-types": "site : l'atelier colore 3 types ; BTS, CPGE, PASS, LAS, IFSI, santé, master, CUPGE sans couleur",
  "S-fond-de-carte": "site : fond de carte réel de la vue zoomée, non dessinée dans l'atelier ; choix de Matteo",
}

/** Composants à construire (S = fichier remplacé). */
export const COMPOSANTS = {
  fiche: "Fiche formation (remplace S src/components/panneau/PanneauFiche.tsx) : panneau de droite sur ordinateur (barre latérale repliée), feuille du bas haute sur téléphone",
  entete: "En-tête de fiche : nom, établissement, étiquettes (durée, statut, « Non sélective » avec définition au toucher), vignette",
  vignette: "Vignette carte de France (SVG de l'atelier, repère projeté), lien vers la carte zoomée",
  acces: "Bloc Admission : anneau du taux, places et candidats, tendance sur 3 sessions",
  admis: "Bloc Qui est admis : barre des mentions, légende, 3 chiffres de promo",
  cout: "Bloc Coût en une ligne",
  apres: "Bloc Après la formation (insertion, ou une ligne si absente)",
  pied: "Pied de fiche : Sauvegarder, lien officiel",
  frise: "Frise par années (remplace S src/components/possibilites/FriseOrdi.tsx), barres par type, suites en pointillés, croix",
  ligne: "Ligne téléphone (remplace S FriseTelephone.tsx) : une formation par ligne, piste alignée sur la règle",
  vide: "Page vide (remplace S FriseVide.tsx) : carrousel CSS décoratif (aria-hidden), repli prefers-reduced-motion, bouton vers Claire",
  astuce: "Invitation à demander à Claire (une seule formation)",
  tete: "Titre de page",
}

/** Classes de l'atelier présentes dans les zones du lot 2 : composant qui les porte. */
export const CLASSES = {
  fiche: "fiche", "fiche-tete": "fiche", sur: "fiche", ico: "fiche", "fiche-corps2": "fiche",
  "f-entete": "entete", "lieu-f": "entete", etiqs: "entete", etiq: "entete", info: "entete", "f-carte": "vignette",
  "f-section": "fiche", "f-acces": "acces", anneau: "acces", tendance: "acces", "tendance-lib": "acces", der: "acces",
  "barre-empilee": "admis", legende: "admis", "f-promo": "admis", fait: "admis",
  "f-vide": "apres", "note-chiffres": "fiche", "fiche-pied": "pied", "btn-f": "pied", plein: "pied", ligne: "pied",
  poss: "frise", "poss-tete": "tete", "frise-p": "frise", "frise-fond": "frise", "frise-an": "frise", "frise-dom": "frise",
  barre: "frise", licence: "frise", but: "frise", ecole: "frise", "barre-x": "frise", "suite-p": "frise", "legende-p": "frise",
  lecture: "ligne", regle: "ligne", "ligne-p": "ligne", "lieu-p": "ligne", piste: "ligne", pointille: "ligne", "suite-tel": "ligne",
  "vide-p": "vide", carrousel: "vide", "mini-carte": "vide", garder: "vide", "btn-claire": "vide", astuce: "astuce",
}

/**
 * Textes. `ecran` : motif sur le nom de fichier ; `dans` : sélecteur que le texte doit avoir pour ancêtre (closest) ;
 * `motif` : expression sur le texte (espaces normalisés) ; `aria` : vrai pour un aria-label ; `regle` : comment le site
 * produit ce texte quand il n'est pas recopié tel quel.
 */
export const TEXTES = [
  // ---------- 2.4 fiche ----------
  { id: "fiche-sur", ecran: /^Conv-5/, dans: ".fiche-tete", motif: /^FICHE FORMATION$/, source: "site.fixe" },
  { id: "fiche-fermer", ecran: /^Conv-5/, dans: ".fiche-tete", aria: true, motif: /^Fermer la fiche$/, source: "site.fixe" },
  { id: "fiche-nom", ecran: /^Conv-5/, dans: ".f-entete h3", motif: /.+/, source: "fiche.nom" },
  { id: "fiche-etab", ecran: /^Conv-5/, dans: ".lieu-f", motif: /.+/, source: "fiche.etablissement" },
  { id: "fiche-duree", ecran: /^Conv-5/, dans: ".etiq", motif: /^\d ans?$/, source: "site.duree" },
  { id: "fiche-statut", ecran: /^Conv-5/, dans: ".etiq", motif: /^(Public|Privé)$/, source: "fiche.statut" },
  { id: "fiche-non-selective", ecran: /^Conv-5/, dans: ".etiq.info", motif: /^Non sélective$/, source: "C5.selectivite", regle: "étiquette seulement pour « formation non sélective » ; définition au toucher (texte à écrire, non dessiné)" },
  { id: "fiche-vignette", ecran: /^Conv-5/, dans: ".f-carte", motif: /^[^()]+ \(\d[\dAB]\d?\)$/, source: "C5.lieu", regle: "commune (code du département)" },
  { id: "fiche-vignette-aria", ecran: /^Conv-5/, dans: ".f-carte", aria: true, motif: /^Voir sur la carte : [^,]+, .+$/, source: "C5.lieu", regle: "« Voir sur la carte : <commune>, <département> »" },
  { id: "fiche-admission", ecran: /^Conv-5/, dans: ".f-section", motif: /^ADMISSION \d{4}$/, source: "fiche.taux", regle: "session du taux" },
  { id: "fiche-anneau", ecran: /^Conv-5/, dans: ".anneau", motif: /^\d+ %$/, source: "fiche.taux" },
  { id: "fiche-anneau-aria", ecran: /^Conv-5/, dans: ".anneau", aria: true, motif: /^\d+ % des candidats ont reçu une proposition$/, source: "fiche.taux" },
  { id: "fiche-anneau-legende", ecran: /^Conv-5/, dans: ".f-acces", motif: /^des candidats ont reçu une proposition$/, source: "site.fixe" },
  { id: "fiche-places", ecran: /^Conv-5/, dans: ".f-acces small", motif: /^\d[\d  ]* places pour \d[\d  ]* candidats$/, source: "fiche.places_candidats" },
  { id: "fiche-tendance-valeur", ecran: /^Conv-5/, dans: ".tendance-lib", motif: /^\d+ %$/, source: "C5.serie" },
  { id: "fiche-tendance-annee", ecran: /^Conv-5/, dans: ".tendance-lib", motif: /^20\d\d$/, source: "C5.serie" },
  { id: "fiche-tendance-aria", ecran: /^Conv-5/, dans: ".tendance", aria: true, motif: /^Taux de proposition : (\d+ % en 20\d\d(, |$))+/, source: "C5.serie" },
  { id: "fiche-qui", ecran: /^Conv-5/, dans: ".f-section", motif: /^QUI EST ADMIS$/, source: "site.fixe" },
  { id: "fiche-mentions-nom", ecran: /^Conv-5/, dans: ".legende", motif: /^(Sans mention|AB|B|TB)$/, source: "site.fixe" },
  { id: "fiche-mentions-valeur", ecran: /^Conv-5/, dans: ".legende", motif: /^\d+ %$/, source: "fiche.mentions" },
  { id: "fiche-mentions-aria", ecran: /^Conv-5/, dans: ".barre-empilee", aria: true, motif: /^Mention au bac des admis : /, source: "fiche.mentions" },
  { id: "fiche-promo-bac", ecran: /^Conv-5/, dans: ".f-promo .fait:nth-child(1)", motif: /^(\d+ %|bac général)$/, source: "fiche.bac_general" },
  { id: "fiche-promo-boursiers", ecran: /^Conv-5/, dans: ".f-promo .fait:nth-child(2)", motif: /^(\d+ %|boursiers)$/, source: "C5.boursiers" },
  { id: "fiche-promo-academie", ecran: /^Conv-5/, dans: ".f-promo .fait:nth-child(3)", motif: /^(\d+ %|de l'académie)$/, source: "C5.academie" },
  { id: "fiche-cout-titre", ecran: /^Conv-5/, dans: ".f-section", motif: /^COÛT$/, source: "site.fixe" },
  { id: "fiche-cout-valeur", ecran: /^Conv-5/, dans: ".f-section p", motif: /^\d+ €$/, source: "fiche.cout" },
  { id: "fiche-cout-texte", ecran: /^Conv-5/, dans: ".f-section p", motif: /^(par an, plus|de CVEC)$/, source: "site.fixe", regle: "forme droits + CVEC seulement dans l'atelier" },
  { id: "fiche-apres-titre", ecran: /^Conv-5/, dans: ".f-section", motif: /^APRÈS LA LICENCE$/, source: "site.derive", regle: "« APRÈS LA » + type : seule la licence est dessinée" },
  { id: "fiche-apres-vide", ecran: /^Conv-5/, dans: ".f-vide", motif: /^Pas encore de chiffres d'insertion pour cette licence\.$/, source: "Q7.insertion", regle: "ligne d'absence ; dépend de Q7 (le chiffre national de la mention existe pour cette licence)" },
  { id: "fiche-note", ecran: /^Conv-5/, dans: ".note-chiffres", motif: /^Parcoursup \d{4}, .+$/, source: "fiche.sources" },
  { id: "fiche-sauver", ecran: /^Conv-5/, dans: ".btn-f.plein", motif: /^Sauvegarder( dans Mes possibilités)?$/, source: "site.fixe" },
  { id: "fiche-lien", ecran: /^Conv-5/, dans: ".btn-f.ligne", motif: /^(Parcoursup|MonMaster)$/, source: "fiche.lien" },
  // ---------- 5.x Mes possibilités, ordinateur ----------
  { id: "poss-titre", ecran: /^Pos-/, dans: ".poss-tete, section.lecture > div", motif: /^Mes possibilités$/, source: "site.fixe" },
  { id: "poss-frise-aria", ecran: /^Pos-/, dans: ".frise-p", aria: true, motif: /^Formations sauvegardées, rangées par année d'études$/, source: "site.fixe" },
  { id: "poss-annees", ecran: /^Pos-/, dans: ".frise-an, .regle", motif: /^(\dR?E ANNÉE|ENSUITE|\dr?e|Après)$/, source: "site.fixe" },
  { id: "poss-domaine", ecran: /^Pos-/, dans: ".frise-dom, section.lecture > div > p", motif: /^[A-ZÉÈÀÇ' ,-]+$/, source: "site.domaine" },
  { id: "poss-nom", ecran: /^Pos-/, dans: ".barre b, .ligne-p b", motif: /.+/, source: "site.possibilites" },
  { id: "poss-lieu", ecran: /^Pos-/, dans: ".barre span, .lieu-p", motif: /^[^·]+, [^·]+$/, source: "site.possibilites", regle: "établissement, commune" },
  { id: "poss-chiffres", ecran: /^Pos-/, dans: ".barre span, .lieu-p", motif: /^\d+ places · \d+ % ont reçu une proposition$/, source: "site.possibilites" },
  { id: "poss-sans-chiffres", ecran: /^Pos-/, dans: ".barre span, .lieu-p", motif: /^Pas de chiffres Parcoursup ici$/, source: "site.fixe", regle: "formation sans taux ni places" },
  { id: "poss-suite", ecran: /^Pos-/, dans: ".suite-p, .suite-tel", motif: /^(Ensuite : )?(Master|Emploi|.+, ou .+)/, source: "site.suites" },
  { id: "poss-retirer", ecran: /^Pos-/, dans: ".barre-x", aria: true, motif: /^Retirer .+, .+$/, source: "site.derive", regle: "« Retirer <nom>, <établissement>, <commune> »" },
  { id: "poss-piste", ecran: /^Pos-/, dans: ".piste", aria: true, motif: /^\d ans, puis .+$/, source: "site.derive", regle: "durée (site.duree) + suites (site.suites)" },
  { id: "poss-legende-type", ecran: /^Pos-/, dans: ".legende-p", motif: /^(Licence|BUT|École d'ingénieurs)$/, source: "site.type" },
  { id: "poss-legende-suites", ecran: /^Pos-/, dans: ".legende-p, .suite-tel", motif: /^Suites possibles : repères généraux, à vérifier sur la fiche officielle$/, source: "site.fixe" },
  { id: "poss-menu", ecran: /-tel\.dc\.html$/, dans: "section.lecture .ico", aria: true, motif: /^Menu$/, source: "site.fixe" },
  // ---------- 5.2 vide ----------
  { id: "vide-carrousel-nom", ecran: /^Pos-2/, dans: ".mini-carte b", motif: /.+/, source: "site.carrousel" },
  { id: "vide-carrousel-lieu", ecran: /^Pos-2/, dans: ".mini-carte span", motif: /.+, .+/, source: "site.carrousel" },
  { id: "vide-titre", ecran: /^Pos-2/, dans: ".vide-p", motif: /^Rien de sauvegardé pour l'instant$/, source: "site.fixe" },
  { id: "vide-texte", ecran: /^Pos-2/, dans: ".vide-p", motif: /^Quand Claire vous propose des formations, touchez le signet/, source: "site.fixe" },
  { id: "vide-bouton", ecran: /^Pos-2/, dans: ".btn-claire", motif: /^Poser une question à Claire$/, source: "site.fixe" },
  // ---------- 5.3 une formation ----------
  { id: "une-astuce", ecran: /^Pos-3/, dans: ".astuce", motif: /^Pour voir d'autres voies, demandez à Claire, par exemple : « Quelles autres formations en .+ près de .+ \? »$/, source: "site.derive", regle: "domaine en minuscules et commune de la formation sauvegardée" },
  { id: "une-bouton", ecran: /^Pos-3/, dans: ".btn-claire", motif: /^Demander à Claire$/, source: "site.fixe" },
]
