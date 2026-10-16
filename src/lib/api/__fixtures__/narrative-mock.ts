/**
 * Fixture mock du mode recit OrientIA - 6 payloads reels (un par format).
 *
 * Source : OrientIA/audit_empirique_2026-06-09/results/gate_narrative_forme_structured.json
 * (gate de validation du mode recit structure). Champ `_example_recit` de
 * l'audit retire (non contractuel). Sert a builder et previsualiser les
 * composants StructuredAnswer sans backend live (flag structure OFF en prod).
 *
 * Contrat a jour (juin 2026) : champ top-level `sources` = map AUTORITAIRE
 * ref -> {label, url|null}. `url` = vraie fiche (Parcoursup/ONISEP/France
 * Travail) OU null (pas de vraie fiche, ex RNCP/MonMaster -> NON cliquable).
 * `Piste.url` est deja resolu (vraie fiche ou null, plus jamais un lien de
 * recherche ONISEP). Les refs `S1`.. des criteres et des blocs se resolvent via
 * le map top-level (cf source-resolver.ts).
 *
 * Genere - ne pas editer a la main. Les donnees sont brutes : titres avec liens
 * markdown, marqueurs source inline, valeurs "information non disponible",
 * champs `pourquoi` parfois vides. C'est VOULU : le rendu doit tenir face a
 * ces irregularites (cf src/lib/api/narrative-parse.ts).
 */
import type { NarrativeFormat, NarrativeResponse } from "@/lib/api/narrative-schemas"

export const NARRATIVE_MOCKS: Record<NarrativeFormat, NarrativeResponse> = {
  "exploratoire": {
    "format": "exploratoire",
    "overlays": {
      "anchor_constraint": false,
      "reassure": false
    },
    "blocks": [
      {
        "role": "lead",
        "heading": "1. Ce que je retiens",
        "markdown": "Tu as un profil solide en maths et SES, une curiosite pour l'economie et la societe, et une preference pour des etudes moins theoriques et plus concretes. Tu veux rester dans le Sud (Occitanie ici) et eviter les cursus trop longs si possible.\n\n---",
        "items": [],
        "table": null,
        "sources": []
      },
      {
        "role": "options",
        "heading": "2. Des familles de pistes",
        "markdown": "- **Les licences courtes et non selectives en sciences sociales/economie** :\n  La **[Licence - Sciences sociales - Parcours bi disciplinaire Economie - Sociologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=4172&typeBac=0&originePc=0)** a l'**Universite Toulouse 2 Jean Jaures** est accessible a 99 % des candidats [source S5] et propose 210 places [source S5]. Taux d'emploi a 12 mois : 60 % [source S5].\n  Autre option : la **[Licence - Administration economique et sociale - Parcours Sciences de l'homme et de la societe](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=4614&typeBac=0&originePc=0)** a **Beziers** (100 % d'acces, 90 places [source S1]), avec un taux d'emploi a 12 mois de 46,32 % [source S1].\n\n- **Les masters pro en 5 ans (si tu changes d'avis sur la duree)** :\n  Si tu envisages un bac+5 plus applique, le **Master SCIENCES SOCIALES - Reseaux et societes : donnees, methodes, analyses (RESO)** a Toulouse offre un salaire median d'embauche de 1760 EUR net/mois [source S8] et un taux d'emploi a 12 mois de 77,4 % [source S8].\n  Le **Master SCIENCES SOCIALES - Economie Ecologique et Developpement Durable (2E2D)** propose aussi 2070 EUR net/mois median [source S4] et 77,4 % d'emploi a 12 mois [source S4].\n\n- **Les masters en economie sociale/solidaire ou transition** :\n  A creuser si tu veux allier economie et impact social. Exemples : **Master ECONOMIE SOCIALE ET SOLIDAIRE - Economie sociale et solidaire** a Montpellier (66,7 % d'emploi a 12 mois [source S3]) ou **Master SCIENCES ECONOMIQUES ET SOCIALES - Ingenierie de la Transition des Territoires** a Toulouse (80,3 % d'emploi a 12 mois [source S6]).\n\n---",
        "items": [
          {
            "titre": "Les licences courtes et non selectives en sciences sociales/economie",
            "url": null,
            "pourquoi": "",
            "sources": [],
            "markdown": "- **Les licences courtes et non selectives en sciences sociales/economie** :"
          },
          {
            "titre": "Les masters pro en 5 ans (si tu changes d'avis sur la duree)",
            "url": null,
            "pourquoi": "",
            "sources": [],
            "markdown": "- **Les masters pro en 5 ans (si tu changes d'avis sur la duree)** :"
          },
          {
            "titre": "Les masters en economie sociale/solidaire ou transition",
            "url": null,
            "pourquoi": "",
            "sources": [],
            "markdown": "- **Les masters en economie sociale/solidaire ou transition** :"
          }
        ],
        "table": null,
        "sources": [
          "S5",
          "S1",
          "S8",
          "S4",
          "S3",
          "S6"
        ]
      },
      {
        "role": "closing",
        "heading": "3. Pour t'aider a choisir",
        "markdown": "Tu te vois plutot :\n- **Entrer vite dans le concret** avec une licence pro ou generale (3 ans) et un acces quasi garanti ?\n- **Accepter 5 ans** si le projet est motivant (ex : donnees sociales, transition ecologique) avec des debouches solides ?\n- **Privilegier l'oral et le terrain** (intervention sociale, reseaux) ou **l'analyse de donnees** (economie, sociologie quantitative) ?\n\nDis-moi ce qui te parle le plus, et on affine ensemble.",
        "items": [],
        "table": null,
        "sources": []
      }
    ],
    "sources": [
      {
        "ref": "S1",
        "label": "Licence - Administration economique et sociale - Parcours Sciences de l'homme et de la societe",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=4614&typeBac=0&originePc=0"
      },
      {
        "ref": "S2",
        "label": "ECONOMIE - Economie - Science Politique : Gouvernance des societes et territoires en transition",
        "url": null
      },
      {
        "ref": "S3",
        "label": "ECONOMIE SOCIALE ET SOLIDAIRE - Economie sociale et solidaire",
        "url": null
      },
      {
        "ref": "S4",
        "label": "SCIENCES SOCIALES - Economie Ecologique et Developpement Durable (2E2D)",
        "url": null
      },
      {
        "ref": "S5",
        "label": "Licence - Sciences sociales - Parcours bi disciplinaire Economie - Sociologie",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=4172&typeBac=0&originePc=0"
      },
      {
        "ref": "S6",
        "label": "SCIENCES ECONOMIQUES ET SOCIALES - Ingenierie de la Transition des Territoires",
        "url": null
      },
      {
        "ref": "S7",
        "label": "SOCIOLOGIE - Pratiques reflexives et emancipatrices de l'intervention sociale",
        "url": null
      },
      {
        "ref": "S8",
        "label": "SOCIOLOGIE - Reseaux et societes : donnees, methodes, analyses (RESO)",
        "url": null
      }
    ],
    "markdown_full": "**1. Ce que je retiens**\nTu as un profil solide en maths et SES, une curiosite pour l'economie et la societe, et une preference pour des etudes moins theoriques et plus concretes. Tu veux rester dans le Sud (Occitanie ici) et eviter les cursus trop longs si possible.\n\n---\n\n**2. Des familles de pistes**\n- **Les licences courtes et non selectives en sciences sociales/economie** :\n  La **Licence - Sciences sociales - Parcours bi disciplinaire Economie - Sociologie** a l'**Universite Toulouse 2 Jean Jaures** est accessible a 99 % des candidats [source S5] et propose 210 places [source S5]. Taux d'emploi a 12 mois : 60 % [source S5].\n  Autre option : la **Licence - Administration economique et sociale** a **Beziers** (100 % d'acces, 90 places [source S1]), avec un taux d'emploi a 12 mois de 46,32 % [source S1].\n\n- **Les masters pro en 5 ans (si tu changes d'avis sur la duree)** :\n  Si tu envisages un bac+5 plus applique, le **Master RESO** a Toulouse offre un salaire median d'embauche de 1760 EUR net/mois [source S8] et un taux d'emploi a 12 mois de 77,4 % [source S8].\n  Le **Master 2E2D** propose aussi 2070 EUR net/mois median [source S4] et 77,4 % d'emploi a 12 mois [source S4].\n\n- **Les masters en economie sociale/solidaire ou transition** :\n  A creuser si tu veux allier economie et impact social. Exemples : **Master Economie sociale et solidaire** a Montpellier (66,7 % d'emploi a 12 mois [source S3]) ou **Master Ingenierie de la Transition des Territoires** a Toulouse (80,3 % d'emploi a 12 mois [source S6]).\n\n---\n**3. Pour t'aider a choisir**\nTu te vois plutot :\n- **Entrer vite dans le concret** avec une licence pro ou generale (3 ans) et un acces quasi garanti ?\n- **Accepter 5 ans** si le projet est motivant (ex : donnees sociales, transition ecologique) avec des debouches solides ?\n- **Privilegier l'oral et le terrain** (intervention sociale, reseaux) ou **l'analyse de donnees** (economie, sociologie quantitative) ?\n\nDis-moi ce qui te parle le plus, et on affine ensemble.",
    "parse_confidence": 1.0,
    "truncated": false
  },
  "comparaison": {
    "format": "comparaison",
    "overlays": {
      "anchor_constraint": false,
      "reassure": false
    },
    "blocks": [
      {
        "role": "lead",
        "heading": "1. Ta question en clair",
        "markdown": "Tu hesites entre un BTS Comptabilite-Gestion et une Licence Economie et Gestion (GEA) a Lyon, avec deux priorites : entrer rapidement dans l'emploi tout en gardant la possibilite de poursuivre en ecole plus tard. Voici comment les deux options se comparent sur ces criteres pour ton profil STMG.\n\n---",
        "items": [],
        "table": null,
        "sources": []
      },
      {
        "role": "comparison_table",
        "heading": "2. Le face a face",
        "markdown": "| Critere | [Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2) | [BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille) |\n|---|---|---|\n| **Niveau et duree** | bac+3 (3 ans) | bac+2 (2 ans) |\n| **Selectivite / acces** | Taux d'acces 32 % [source S1] | Taux d'acces 40 % [source S3] |\n| **Insertion a 6 mois** | 31,39 % [source S1] | information non disponible dans mes sources |\n| **Poursuite d'etudes** | Tres ouverte (ecoles de commerce, master) | Possible mais moins directe (ecoles specialisees, licences pro) |\n| **Cadre / geo** | Lyon (7e arrondissement) | Lille (hors Lyon) |\n| **Profil des admis** | 100 % bac general [source S1] | 27 % bac general, 42 % technologique, 31 % professionnel [source S3] |\n\n---",
        "items": [],
        "table": {
          "options": [
            "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)",
            "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)"
          ],
          "criteria": [
            {
              "label": "Niveau et duree",
              "values": {
                "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)": "bac+3 (3 ans)",
                "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)": "bac+2 (2 ans)"
              },
              "sources": []
            },
            {
              "label": "Selectivite / acces",
              "values": {
                "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)": "Taux d'acces 32 % [source S1]",
                "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)": "Taux d'acces 40 % [source S3]"
              },
              "sources": [
                "S1",
                "S3"
              ]
            },
            {
              "label": "Insertion a 6 mois",
              "values": {
                "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)": "31,39 % [source S1]",
                "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)": "information non disponible dans mes sources"
              },
              "sources": [
                "S1"
              ]
            },
            {
              "label": "Poursuite d'etudes",
              "values": {
                "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)": "Tres ouverte (ecoles de commerce, master)",
                "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)": "Possible mais moins directe (ecoles specialisees, licences pro)"
              },
              "sources": []
            },
            {
              "label": "Cadre / geo",
              "values": {
                "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)": "Lyon (7e arrondissement)",
                "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)": "Lille (hors Lyon)"
              },
              "sources": []
            },
            {
              "label": "Profil des admis",
              "values": {
                "[Licence - Economie et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0) (Lyon 2)": "100 % bac general [source S1]",
                "[BTS - Services - Comptabilite et gestion](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0) (Lycee Gaston Berger, Lille)": "27 % bac general, 42 % technologique, 31 % professionnel [source S3]"
              },
              "sources": [
                "S1",
                "S3"
              ]
            }
          ]
        },
        "sources": [
          "S1",
          "S3"
        ]
      },
      {
        "role": "closing",
        "heading": "3. Ma reco",
        "markdown": "A ta place, je partirais sur la **[Licence - Economie et gestion a Lyon 2](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0)** : meme si elle est moins selective que le BTS de Lille (32 % vs 40 % [source S1, S3]), elle te permet de garder toutes les portes ouvertes pour une ecole ensuite (master, ecole de commerce), tout en restant dans ta region. Le BTS reprend l'avantage si tu veux un diplome **plus court** et **plus professionnel** des bac+2, mais attention a la mobilite geographique (Lille vs Lyon).\n\nTu veux que je verifie si un BTS Comptabilite-Gestion **a Lyon** existe dans mes sources, ou preferes-tu creuser les poursuites d'etudes apres la licence ?",
        "items": [],
        "table": null,
        "sources": []
      }
    ],
    "sources": [
      {
        "ref": "S1",
        "label": "Licence - Economie et gestion",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=35453&typeBac=0&originePc=0"
      },
      {
        "ref": "S2",
        "label": "GEOENERGIES - GREEN - SustainAble GeoEnergies (SAGE)",
        "url": null
      },
      {
        "ref": "S3",
        "label": "BTS - Services - Comptabilite et gestion",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6872&typeBac=0&originePc=0"
      },
      {
        "ref": "S4",
        "label": "Diplome de Comptabilite et de Gestion",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=8496&typeBac=0&originePc=0"
      },
      {
        "ref": "S5",
        "label": "GEOMATIQUE - None",
        "url": null
      },
      {
        "ref": "S6",
        "label": "BTS - Services - Comptabilite et gestion",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3465&typeBac=0&originePc=0"
      },
      {
        "ref": "S7",
        "label": "Diplome de Comptabilite et de Gestion",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=8311&typeBac=0&originePc=0"
      },
      {
        "ref": "S8",
        "label": "GEOMATIQUE - Geographies Numeriques",
        "url": null
      }
    ],
    "markdown_full": "**1. Ta question en clair**\nTu hesites entre un BTS Comptabilite-Gestion et une Licence Economie et Gestion (GEA) a Lyon, avec deux priorites : entrer rapidement dans l'emploi tout en gardant la possibilite de poursuivre en ecole plus tard. Voici comment les deux options se comparent sur ces criteres pour ton profil STMG.\n\n---\n\n**2. Le face a face**\n\n| Critere | Licence - Economie et gestion (Lyon 2) | BTS - Comptabilite et gestion (Lille) |\n|---|---|---|\n| **Niveau et duree** | bac+3 (3 ans) | bac+2 (2 ans) |\n| **Selectivite / acces** | Taux d'acces 32 % [source S1] | Taux d'acces 40 % [source S3] |\n| **Insertion a 6 mois** | 31,39 % [source S1] | information non disponible dans mes sources |\n| **Poursuite d'etudes** | Tres ouverte | Possible mais moins directe |\n| **Cadre / geo** | Lyon (7e arrondissement) | Lille (hors Lyon) |\n| **Profil des admis** | 100 % bac general [source S1] | 27 % bac general, 42 % technologique, 31 % professionnel [source S3] |\n\n---\n**3. Ma reco**\nA ta place, je partirais sur la **Licence - Economie et gestion a Lyon 2** : meme si elle est moins selective que le BTS de Lille (32 % vs 40 % [source S1, S3]), elle te permet de garder toutes les portes ouvertes pour une ecole ensuite (master, ecole de commerce), tout en restant dans ta region. Le BTS reprend l'avantage si tu veux un diplome **plus court** et **plus professionnel** des bac+2, mais attention a la mobilite geographique (Lille vs Lyon).\n\nTu veux que je verifie si un BTS Comptabilite-Gestion **a Lyon** existe dans mes sources, ou preferes-tu creuser les poursuites d'etudes apres la licence ?",
    "parse_confidence": 1.0,
    "truncated": false
  },
  "trajectoire": {
    "format": "trajectoire",
    "overlays": {
      "anchor_constraint": false,
      "reassure": true
    },
    "blocks": [
      {
        "role": "lead",
        "heading": "1. D'ou tu pars",
        "markdown": "Deux ans en L2 de droit, ce n'est pas du temps perdu : tu as developpe des competences en analyse, en redaction et en logique juridique - des atouts reutilisables en developpement (analyse des besoins, resolution de problemes) ou en data (structuration de l'information). Ton option NSI au lycee est un vrai plus : tu as deja un premier contact avec le code, ce qui te place devant une transition plus fluide que tu ne le penses.\n\n---",
        "items": [],
        "table": null,
        "sources": []
      },
      {
        "role": "passerelles",
        "heading": "2. Les passerelles",
        "markdown": "Ton profil (droit + NSI) te permet de basculer vers des metiers techniques comme **[Developpeur / Developpeuse informatique](https://candidat.francetravail.fr/metierscope/fiche-metier/M1805)** [source S8], avec des specialisations possibles en data (data analyst, data engineer) ou en developpement logiciel. Les transitions vers ces metiers sont explicitement identifiees comme accessibles via des certifications RNCP (reconversion, VAE, alternance) [source S1, S2, S3, S4, S5, S7].\n\n---",
        "items": [],
        "table": null,
        "sources": [
          "S8"
        ]
      },
      {
        "role": "options",
        "heading": "3. Le chemin concret",
        "markdown": "Voici des formations **accessibles a Lille ou en distanciel** (sans mobilite geographique) et adaptees a une reconversion depuis ton niveau actuel :\n- **Developpeur informatique (Titre RNCP bac+2)** [source S4] : Formation en ligne (OpenClassrooms), compatible avec une reconversion. Duree, frais et taux d'insertion : information non disponible dans mes sources.\n- **Developpeur web (Titre RNCP bac+2)** [source S5] : Proposee par EPITECH (presence nationale, verifie si Lille est concerne). Alternance possible (dispositif de reconversion) [source S5].\n- **Developpeur concepteur logiciel (Titre RNCP bac+3)** [source S1] : OpenClassrooms, 100 % en ligne. Ideal pour monter en competences tout en validant un niveau bac+3.\n\n---",
        "items": [
          {
            "titre": "Developpeur informatique (Titre RNCP bac+2)",
            "url": null,
            "pourquoi": "Formation en ligne (OpenClassrooms), compatible avec une reconversion. Duree, frais et taux d'insertion : information non disponible dans mes sources.",
            "sources": [
              "S4"
            ],
            "markdown": "- **Developpeur informatique (Titre RNCP bac+2)** [source S4] : Formation en ligne (OpenClassrooms), compatible avec une reconversion. Duree, frais et taux d'insertion : information non disponible dans mes sources."
          },
          {
            "titre": "Developpeur web (Titre RNCP bac+2)",
            "url": null,
            "pourquoi": "Proposee par EPITECH (presence nationale, verifie si Lille est concerne). Alternance possible (dispositif de reconversion).",
            "sources": [
              "S5"
            ],
            "markdown": "- **Developpeur web (Titre RNCP bac+2)** [source S5] : Proposee par EPITECH (presence nationale, verifie si Lille est concerne). Alternance possible (dispositif de reconversion) [source S5]."
          },
          {
            "titre": "Developpeur concepteur logiciel (Titre RNCP bac+3)",
            "url": null,
            "pourquoi": "OpenClassrooms, 100 % en ligne. Ideal pour monter en competences tout en validant un niveau bac+3.",
            "sources": [
              "S1"
            ],
            "markdown": "- **Developpeur concepteur logiciel (Titre RNCP bac+3)** [source S1] : OpenClassrooms, 100 % en ligne. Ideal pour monter en competences tout en validant un niveau bac+3."
          }
        ],
        "table": null,
        "sources": [
          "S4",
          "S5",
          "S1",
          "S6"
        ]
      },
      {
        "role": "closing",
        "heading": "4. Premier pas",
        "markdown": "Cette semaine, explore les fiches metiers pour te projeter :\n- **[Developpeur / Developpeuse informatique](https://candidat.francetravail.fr/metierscope/fiche-metier/M1805)** [source S8] : Decris les missions, les competences attendues et les passerelles vers d'autres metiers du numerique.\n- Contacte **OpenClassrooms** ou **EPITECH Lille** pour un entretien conseil sur leurs titres RNCP en developpement (duree, cout, alternance).\n\nTes parents s'inquietent pour le salaire ? Rappelle-leur que les metiers du numerique (developpement, data) sont parmi les plus porteurs, et que ton profil hybride (droit + code) peut etre un atout pour des postes comme chef de projet technique. Veux-tu que l'on creuse ensemble les dispositifs d'alternance pour allier formation et remuneration ?",
        "items": [],
        "table": null,
        "sources": [
          "S8"
        ]
      }
    ],
    "sources": [
      {
        "ref": "S1",
        "label": "Developpeur concepteur logiciel",
        "url": null
      },
      {
        "ref": "S2",
        "label": "Developpeur integrateur en informatique industrielle",
        "url": null
      },
      {
        "ref": "S3",
        "label": "Metiers de l'informatique : conception, developpement et tests de logiciels (fiche nationale)",
        "url": null
      },
      {
        "ref": "S4",
        "label": "Developpeur informatique",
        "url": null
      },
      {
        "ref": "S5",
        "label": "Developpeur web",
        "url": null
      },
      {
        "ref": "S6",
        "label": "36 mois apres le diplome",
        "url": null
      },
      {
        "ref": "S7",
        "label": "Chef de projets developpement web",
        "url": null
      },
      {
        "ref": "S8",
        "label": "Developpeur / Developpeuse informatique",
        "url": "https://candidat.francetravail.fr/metierscope/fiche-metier/M1805"
      }
    ],
    "markdown_full": "**1. D'ou tu pars**\nDeux ans en L2 de droit, ce n'est pas du temps perdu : tu as developpe des competences en analyse, en redaction et en logique juridique - des atouts reutilisables en developpement (analyse des besoins, resolution de problemes) ou en data (structuration de l'information). Ton option NSI au lycee est un vrai plus : tu as deja un premier contact avec le code, ce qui te place devant une transition plus fluide que tu ne le penses.\n\n---\n\n**2. Les passerelles**\nTon profil (droit + NSI) te permet de basculer vers des metiers techniques comme **Developpeur / Developpeuse informatique** [source S8], avec des specialisations possibles en data (data analyst, data engineer) ou en developpement logiciel. Les transitions vers ces metiers sont explicitement identifiees comme accessibles via des certifications RNCP (reconversion, VAE, alternance) [source S1, S2, S3, S4, S5, S7].\n\n---\n**3. Le chemin concret**\nVoici des formations **accessibles a Lille ou en distanciel** (sans mobilite geographique) et adaptees a une reconversion depuis ton niveau actuel :\n- **Developpeur informatique (Titre RNCP bac+2)** [source S4] : Formation en ligne (OpenClassrooms), compatible avec une reconversion. Duree, frais et taux d'insertion : information non disponible dans mes sources.\n- **Developpeur web (Titre RNCP bac+2)** [source S5] : Proposee par EPITECH (presence nationale, verifie si Lille est concerne). Alternance possible (dispositif de reconversion) [source S5].\n- **Developpeur concepteur logiciel (Titre RNCP bac+3)** [source S1] : OpenClassrooms, 100 % en ligne. Ideal pour monter en competences tout en validant un niveau bac+3.\n\n---\n**4. Premier pas**\nCette semaine, explore les fiches metiers pour te projeter :\n- **Developpeur / Developpeuse informatique** [source S8] : Decris les missions, les competences attendues et les passerelles vers d'autres metiers du numerique.\n- Contacte **OpenClassrooms** ou **EPITECH Lille** pour un entretien conseil sur leurs titres RNCP en developpement (duree, cout, alternance).\n\nTes parents s'inquietent pour le salaire ? Rappelle-leur que les metiers du numerique (developpement, data) sont parmi les plus porteurs, et que ton profil hybride (droit + code) peut etre un atout pour des postes comme chef de projet technique. Veux-tu que l'on creuse ensemble les dispositifs d'alternance pour allier formation et remuneration ?",
    "parse_confidence": 1.0,
    "truncated": false
  },
  "validation": {
    "format": "validation",
    "overlays": {
      "anchor_constraint": false,
      "reassure": false
    },
    "blocks": [
      {
        "role": "lead",
        "heading": "1. Reponse directe",
        "markdown": "Oui, la MIAGE correspond bien a ton profil. Elle allie informatique et gestion d'entreprise, avec une approche appliquee des maths, et ne se limite pas au developpement web pur. Ton niveau (15 de moyenne avec maths/NSI) te permet de viser les masters MIAGE les plus selectifs.\n\n---",
        "items": [],
        "table": null,
        "sources": []
      },
      {
        "role": "justification",
        "heading": "2. Pourquoi",
        "markdown": "- **Adequation avec tes gouts** : La MIAGE forme a l'analyse, la modelisation et l'optimisation des systemes d'information pour les entreprises - bien loin du developpement web exclusif. Les parcours comme **Intelligent Business Informatics** a Paris 1 ou **Informatique decisionnelle** a Paris-Saclay misent sur des competences en data, optimisation et aide a la decision [source S1, S6].\n- **Selectivite** : Les masters MIAGE sont tres demandes. Par exemple, a Paris 1 (Intelligent Business Informatics), **26 places** pour **1081 candidats** (taux d'admission de **2,4 %**) [source S1], et a Paris-Saclay, **25 places** pour **740 candidats** (taux d'admission de **3,4 %**) [source S6]. Ton dossier (15 de moyenne) est dans la fourchette des admis (dernier appele a Paris 1 : rang **64** [source S1] ; a Paris-Saclay : rang **85** [source S6]).\n- **Insertion pro** : Les salaires a l'embauche sont attractifs : **2760 EUR net/mois** (mediane) pour les sortants de Paris 1 (Intelligent Business Informatics) [source S1], et **2710 EUR net/mois** pour Paris-Saclay [source S6]. Les taux d'emploi a 12 mois atteignent **46,48 %** (Paris 1) [source S1] et **59,53 %** (Paris-Saclay) [source S6], avec une progression significative apres 6 mois.\n\n---",
        "items": [],
        "table": null,
        "sources": [
          "S1",
          "S6"
        ]
      },
      {
        "role": "options",
        "heading": "3. Alternatives proches",
        "markdown": "Si tu veux explorer d'autres angles de l'informatique appliquee a la gestion :\n- **MIAGE - Sustainable Business Informatics** (Paris 1) : meme universite, mais avec une dimension durable (alternance possible) [source S7].\n- **MIAGE - Ingenierie d'Affaires Numeriques** (Toulouse) : plus oriente business et moins selectif (**17 places** pour **522 candidats**, dernier appele au rang **30**) [source S2].\n\n**Prochaine etape** : Compare les programmes des parcours MIAGE qui t'interessent (notamment les UE en gestion vs. tech pure). Veux-tu que je t'aide a identifier les licences d'informatique qui preparent le mieux a ces masters ?",
        "items": [
          {
            "titre": "MIAGE - Sustainable Business Informatics",
            "url": null,
            "pourquoi": "(Paris 1) : meme universite, mais avec une dimension durable (alternance possible).",
            "sources": [
              "S7"
            ],
            "markdown": "- **MIAGE - Sustainable Business Informatics** (Paris 1) : meme universite, mais avec une dimension durable (alternance possible) [source S7]."
          },
          {
            "titre": "MIAGE - Ingenierie d'Affaires Numeriques",
            "url": null,
            "pourquoi": "(Toulouse) : plus oriente business et moins selectif (17 places pour 522 candidats, dernier appele au rang 30).",
            "sources": [
              "S2"
            ],
            "markdown": "- **MIAGE - Ingenierie d'Affaires Numeriques** (Toulouse) : plus oriente business et moins selectif (**17 places** pour **522 candidats**, dernier appele au rang **30**) [source S2]."
          }
        ],
        "table": null,
        "sources": [
          "S7",
          "S2"
        ]
      }
    ],
    "sources": [
      {
        "ref": "S1",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - Intelligent Business informatics",
        "url": null
      },
      {
        "ref": "S2",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - Ingenierie d'Affaires Numeriques (IAN)",
        "url": null
      },
      {
        "ref": "S3",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - None",
        "url": null
      },
      {
        "ref": "S4",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - None",
        "url": null
      },
      {
        "ref": "S5",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - M1 Parcours classique",
        "url": null
      },
      {
        "ref": "S6",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - M1 MIAGE - Informatique decisionnelle",
        "url": null
      },
      {
        "ref": "S7",
        "label": "METHODES INFORMATIQUES APPLIQUEES A LA GESTION DES ENTREPRISES-MIAGE - Sustainable Business informatics",
        "url": null
      },
      {
        "ref": "S8",
        "label": "INFORMATIQUE - Methodes informatiques appliquees a la gestion des entreprises - MIAGE (M1)",
        "url": null
      }
    ],
    "markdown_full": "**1. Reponse directe**\nOui, la MIAGE correspond bien a ton profil. Elle allie informatique et gestion d'entreprise, avec une approche appliquee des maths, et ne se limite pas au developpement web pur. Ton niveau (15 de moyenne avec maths/NSI) te permet de viser les masters MIAGE les plus selectifs.\n\n---\n\n**2. Pourquoi**\n- **Adequation avec tes gouts** : La MIAGE forme a l'analyse, la modelisation et l'optimisation des systemes d'information pour les entreprises - bien loin du developpement web exclusif. Les parcours comme **Intelligent Business Informatics** a Paris 1 ou **Informatique decisionnelle** a Paris-Saclay misent sur des competences en data, optimisation et aide a la decision [source S1, S6].\n- **Selectivite** : Les masters MIAGE sont tres demandes. Par exemple, a Paris 1, **26 places** pour **1081 candidats** (taux d'admission de **2,4 %**) [source S1], et a Paris-Saclay, **25 places** pour **740 candidats** (taux d'admission de **3,4 %**) [source S6]. Ton dossier (15 de moyenne) est dans la fourchette des admis (dernier appele a Paris 1 : rang **64** [source S1] ; a Paris-Saclay : rang **85** [source S6]).\n- **Insertion pro** : Les salaires a l'embauche sont attractifs : **2760 EUR net/mois** (mediane) pour les sortants de Paris 1 [source S1], et **2710 EUR net/mois** pour Paris-Saclay [source S6]. Les taux d'emploi a 12 mois atteignent **46,48 %** (Paris 1) [source S1] et **59,53 %** (Paris-Saclay) [source S6].\n\n---\n**3. Alternatives proches**\nSi tu veux explorer d'autres angles de l'informatique appliquee a la gestion :\n- **MIAGE - Sustainable Business Informatics** (Paris 1) : meme universite, mais avec une dimension durable (alternance possible) [source S7].\n- **MIAGE - Ingenierie d'Affaires Numeriques** (Toulouse) : plus oriente business et moins selectif (**17 places** pour **522 candidats**, dernier appele au rang **30**) [source S2].\n\n**Prochaine etape** : Compare les programmes des parcours MIAGE qui t'interessent (notamment les UE en gestion vs. tech pure). Veux-tu que je t'aide a identifier les licences d'informatique qui preparent le mieux a ces masters ?",
    "parse_confidence": 1.0,
    "truncated": false
  },
  "shortlist": {
    "format": "shortlist",
    "overlays": {
      "anchor_constraint": false,
      "reassure": false
    },
    "blocks": [
      {
        "role": "options",
        "heading": "Le palmares",
        "markdown": "Classees par taux d'insertion a 12 mois.\n\n1. **[BUT - Genie biologique parcours biologie medicale et biotechnologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3880&typeBac=0&originePc=0)** a l'I.U.T de Quimper - taux d'insertion a 12 mois de 81,97 % et 63 places [source S3].\n2. **[BUT - Genie biologique parcours biologie medicale et biotechnologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3839&typeBac=0&originePc=0)** a l'I.U.T de Brest - taux d'insertion a 12 mois de 81,97 % et 56 places [source S8].\n3. **[BUT - Genie biologique parcours biologie medicale et biotechnologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3056&typeBac=0&originePc=0)** a l'I.U.T. La Rochelle - taux d'insertion a 12 mois de 80,95 % et 58 places [source S2].\n4. **[C.M.I - Cursus Master en Ingenierie - Sciences pour la sante - Genie biotechnologique](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=20976&typeBac=0&originePc=0)** a La Rochelle Universite - 20 places, taux d'acces Parcoursup de 47 % [source S1].\n\nA viser en priorite : les BUT de Quimper ou Brest pour leur taux d'insertion. Tu veux que je verifie les attendus Parcoursup de ces formations ?",
        "items": [
          {
            "titre": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
            "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3880&typeBac=0&originePc=0",
            "pourquoi": "a l'I.U.T de Quimper - taux d'insertion a 12 mois de 81,97 % et 63 places.",
            "sources": [
              "S3"
            ],
            "markdown": "1. **[BUT - Genie biologique parcours biologie medicale et biotechnologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3880&typeBac=0&originePc=0)** a l'I.U.T de Quimper - taux d'insertion a 12 mois de 81,97 % et 63 places [source S3]."
          },
          {
            "titre": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
            "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3839&typeBac=0&originePc=0",
            "pourquoi": "a l'I.U.T de Brest - taux d'insertion a 12 mois de 81,97 % et 56 places.",
            "sources": [
              "S8"
            ],
            "markdown": "2. **[BUT - Genie biologique parcours biologie medicale et biotechnologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3839&typeBac=0&originePc=0)** a l'I.U.T de Brest - taux d'insertion a 12 mois de 81,97 % et 56 places [source S8]."
          },
          {
            "titre": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
            "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3056&typeBac=0&originePc=0",
            "pourquoi": "a l'I.U.T. La Rochelle - taux d'insertion a 12 mois de 80,95 % et 58 places.",
            "sources": [
              "S2"
            ],
            "markdown": "3. **[BUT - Genie biologique parcours biologie medicale et biotechnologie](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3056&typeBac=0&originePc=0)** a l'I.U.T. La Rochelle - taux d'insertion a 12 mois de 80,95 % et 58 places [source S2]."
          },
          {
            "titre": "C.M.I - Cursus Master en Ingenierie - Sciences pour la sante - Genie biotechnologique",
            "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=20976&typeBac=0&originePc=0",
            "pourquoi": "a La Rochelle Universite - 20 places, taux d'acces Parcoursup de 47 %.",
            "sources": [
              "S1"
            ],
            "markdown": "4. **[C.M.I - Cursus Master en Ingenierie - Sciences pour la sante - Genie biotechnologique](https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=20976&typeBac=0&originePc=0)** a La Rochelle Universite - 20 places, taux d'acces Parcoursup de 47 % [source S1]."
          }
        ],
        "table": null,
        "sources": [
          "S3",
          "S8",
          "S2",
          "S1"
        ]
      }
    ],
    "sources": [
      {
        "ref": "S1",
        "label": "C.M.I - Cursus Master en Ingenierie - Sciences pour la sante - Genie biotechnologique",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=20976&typeBac=0&originePc=0"
      },
      {
        "ref": "S2",
        "label": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3056&typeBac=0&originePc=0"
      },
      {
        "ref": "S3",
        "label": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3880&typeBac=0&originePc=0"
      },
      {
        "ref": "S4",
        "label": "INGENIERIE DE LA SANTE - Genie Physiologique, Biotechnologique et Informatique",
        "url": null
      },
      {
        "ref": "S5",
        "label": "BIOTECHNOLOGIES - Genie biotechnologique et management en agro-industries",
        "url": null
      },
      {
        "ref": "S6",
        "label": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=6892&typeBac=0&originePc=0"
      },
      {
        "ref": "S7",
        "label": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=4868&typeBac=0&originePc=0"
      },
      {
        "ref": "S8",
        "label": "BUT - Genie biologique parcours biologie medicale et biotechnologie",
        "url": "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=3839&typeBac=0&originePc=0"
      }
    ],
    "markdown_full": "**Le palmares**\nClassees par taux d'insertion a 12 mois.\n\n1. **BUT - Genie biologique parcours biologie medicale et biotechnologie** a l'I.U.T de Quimper - taux d'insertion a 12 mois de 81,97 % et 63 places [source S3].\n2. **BUT - Genie biologique parcours biologie medicale et biotechnologie** a l'I.U.T de Brest - taux d'insertion a 12 mois de 81,97 % et 56 places [source S8].\n3. **BUT - Genie biologique parcours biologie medicale et biotechnologie** a l'I.U.T. La Rochelle - taux d'insertion a 12 mois de 80,95 % et 58 places [source S2].\n4. **C.M.I - Cursus Master en Ingenierie - Sciences pour la sante - Genie biotechnologique** a La Rochelle Universite - 20 places, taux d'acces Parcoursup de 47 % [source S1].\n\nA viser en priorite : les BUT de Quimper ou Brest pour leur taux d'insertion. Tu veux que je verifie les attendus Parcoursup de ces formations ?",
    "parse_confidence": 1.0,
    "truncated": false
  },
  "conseil": {
    "format": "conseil",
    "overlays": {
      "anchor_constraint": false,
      "reassure": false
    },
    "blocks": [
      {
        "role": "lead",
        "heading": "1. Ta situation",
        "markdown": "Tu es en terminale et tu envisages le metier de developpeur informatique, attire par les debouches et les salaires. Mais tu as un doute de taille : tu n'aimes pas l'idee de passer des heures devant un ecran a coder, et la programmation en elle-meme ne t'inspire pas. Tu te demandes si c'est compatible avec ce metier.",
        "items": [],
        "table": null,
        "sources": []
      },
      {
        "role": "options",
        "heading": "2. Les pistes qui collent",
        "markdown": "D'apres les fiches metiers disponibles, le coeur du travail de **[developpeur/euse informatique](https://www.onisep.fr/recherche?q=d%C3%A9veloppeur/euse%20informatique)** repose sur la realisation technique d'applications, de sites web ou de logiciels, ce qui implique effectivement d'ecrire du code et de travailler sur ecran [source S7]. Les autres formations listees (CESI, Epitech, OpenClassrooms, etc.) preparent toutes a ce type de missions, sans alternative claire pour eviter la programmation.",
        "items": [],
        "table": null,
        "sources": [
          "S7"
        ]
      },
      {
        "role": "vigilance",
        "heading": "3. Points de vigilance",
        "markdown": "Aucune source ne mentionne de parcours ou de specialisation en developpement informatique qui permettrait d'eviter l'ecriture de code ou le travail sur ecran. Au contraire, les descriptions disponibles soulignent que coder est au centre du metier. Si cette activite te semble rebarbative, il y a un risque fort de desengagement ou de frustration dans ce domaine.",
        "items": [],
        "table": null,
        "sources": []
      },
      {
        "role": "closing",
        "heading": "4. Prochaine etape",
        "markdown": "Avant de t'engager, explore d'autres metiers du numerique ou ton profil pourrait mieux s'epanouir (ex : chef de projet digital, UX designer, etc.). Pour affiner, question : *Quelles sont les taches liees au numerique qui t'attirent vraiment, meme si ce n'est pas coder ?* (ex : resoudre des problemes, travailler en equipe, concevoir des interfaces, etc.)",
        "items": [],
        "table": null,
        "sources": []
      }
    ],
    "sources": [
      {
        "ref": "S1",
        "label": "Developpeur informatique",
        "url": null
      },
      {
        "ref": "S2",
        "label": "developpeur web (Epitech)",
        "url": "https://www.onisep.fr/http/redirection/formation/slug/FOR.11396"
      },
      {
        "ref": "S3",
        "label": "Developpeur informatique",
        "url": null
      },
      {
        "ref": "S4",
        "label": "36 mois apres le diplome",
        "url": null
      },
      {
        "ref": "S5",
        "label": "Developpeur integrateur en informatique industrielle",
        "url": null
      },
      {
        "ref": "S6",
        "label": "Analyste developpeur d'applications informatiques",
        "url": null
      },
      {
        "ref": "S7",
        "label": "developpeur/euse informatique",
        "url": null
      },
      {
        "ref": "S8",
        "label": "Developpeur Integrateur Web",
        "url": null
      }
    ],
    "markdown_full": "**1. Ta situation**\nTu es en terminale et tu envisages le metier de developpeur informatique, attire par les debouches et les salaires. Mais tu as un doute de taille : tu n'aimes pas l'idee de passer des heures devant un ecran a coder, et la programmation en elle-meme ne t'inspire pas. Tu te demandes si c'est compatible avec ce metier.\n\n**2. Les pistes qui collent**\nD'apres les fiches metiers disponibles, le coeur du travail de **developpeur/euse informatique** repose sur la realisation technique d'applications, de sites web ou de logiciels, ce qui implique effectivement d'ecrire du code et de travailler sur ecran [source S7]. Les autres formations listees (CESI, Epitech, OpenClassrooms, etc.) preparent toutes a ce type de missions, sans alternative claire pour eviter la programmation.\n\n**3. Points de vigilance**\nAucune source ne mentionne de parcours ou de specialisation en developpement informatique qui permettrait d'eviter l'ecriture de code ou le travail sur ecran. Au contraire, les descriptions disponibles soulignent que coder est au centre du metier. Si cette activite te semble rebarbative, il y a un risque fort de desengagement ou de frustration dans ce domaine.\n\n**4. Prochaine etape**\nAvant de t'engager, explore d'autres metiers du numerique ou ton profil pourrait mieux s'epanouir (ex : chef de projet digital, UX designer, etc.). Pour affiner, question : *Quelles sont les taches liees au numerique qui t'attirent vraiment, meme si ce n'est pas coder ?* (ex : resoudre des problemes, travailler en equipe, concevoir des interfaces, etc.)",
    "parse_confidence": 1.0,
    "truncated": false
  }
} as Record<NarrativeFormat, NarrativeResponse>

/** Ordre d'affichage privilegie pour la preview (les formats riches d'abord). */
export const NARRATIVE_PREVIEW_ORDER: NarrativeFormat[] = [
  "comparaison",
  "trajectoire",
  "validation",
  "shortlist",
  "conseil",
  "exploratoire",
]
