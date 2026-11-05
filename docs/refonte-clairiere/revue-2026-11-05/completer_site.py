"""Complète docs/refonte-clairiere/BACKLOG.md (site) après le marquage : en-tête de revue avec des comptes CALCULÉS, ligne de
tableau orpheline remise dans un tableau, items nouveaux (carry-over du 05/11 et croisement du plan d'action).
Usage : python completer_site.py <inventaire.json> <BACKLOG à compléter>
"""
import json
import sys
from collections import Counter

inv = json.load(open(sys.argv[1]))
chemin = sys.argv[2]
lignes = open(chemin).read().split("\n")
LIB = {"ouverte": "ouverte", "faite": "faite", "perimee": "périmée", "doublon": "doublon", "decision": "décision attendue",
       "non_reverifiee": "non revérifiée"}
ORDRE = ("ouverte", "faite", "perimee", "doublon", "decision", "non_reverifiee")

# 1. Ligne 259 : rangée de tableau sans en-tête sous une liste. On lui rend un en-tête et son statut.
i = 259 - 1
assert lignes[i].startswith("| Recette du 05/11 : plus aucun défilement"), lignes[i][:60]
assert lignes[i - 1].startswith("- **À faire :** certificat"), lignes[i - 1][:40]
r259 = next(r for r in inv["site"] if r["ligne"] == 259)
lignes[i] = "| **[" + LIB[r259["statut"]] + ", 05/11]** " + lignes[i][2:]
lignes[i:i] = ["", "Fermés pendant la mise en service (ces lignes avaient perdu leur en-tête de tableau ; remis le 05/11) :", "",
               "| Item | Mesure qui le ferme |", "|---|---|"]

NOUVEAUX = [
    ("Remboursement ou litige : l'accès est fermé, l'abonnement Stripe n'est pas annulé", "avant l'ouverture",
     "lu sur origin/main 851a009 : `src/lib/comptes/paiement.ts:143-147`, `charge.refunded` et `charge.dispute.created` appellent `fermerDroit` seul ; `subscriptions.cancel` n'existe que dans `resiliation.ts:14` (suppression du compte), et `paiement.ts:169` ne fait que programmer la fin (résiliation par l'élève). Conséquence supposée, non jouée : Stripe prélève le mois suivant un abonné remboursé ou en litige. Carry-over du 05/11"),
    ("Rétractation, conditions générales de vente, mentions légales, confidentialité : aucune page", "avant toute communication",
     "`git grep -I -i` de « rétractation », « CGV », « mentions légales », « conditions générales » sur `docs` et `src` de origin/main : vide ; témoin dans le même run, « pare-feu » trouvé dans `docs/comptes/PROCEDURE-mise-en-service.md`. « Pages légales absentes » est déjà dans la liste « Mise en service réelle » ; moteur B86 : aucune page de confidentialité. Le contenu exigé pour un abonnement numérique : à faire relire, non établi ici. Carry-over du 05/11"),
    ("Répétition de restauration de la base, le 06/11 puis le 13/11", "avant l'ouverture",
     "carry-over du 05/11 ; la liste « Mise en service réelle » dit « à J+8 », sans date ni témoin. Le témoin : une base restaurée qui sert `/v1/moi`, chronométrée"),
    ("Reçu de Stripe jamais vu en vrai", "avant l'ouverture",
     "carry-over du 05/11 ; voisin de « Paiement : Apple Pay et Google Pay, case du parent, entrée dans le cadre, reçus jamais joués » ; `docs/comptes/PROCEDURE-mise-en-service.md`, point 5 : reçus « non joués, à activer ou non avec l'avis juridique »"),
    ("Plafond Premium : au plafond, un abonné coûte onze fois son prix de test", "chantier des prix (suivant)",
     "compteur du coût : 40 questions par jour (`src/lib/comptes/compteur.ts:2`), soit 1 200 par mois. Coût du cerveau par question, mêmes 128 tours du banc, tarifs relus le 05/11 : 0,091 EUR chez Scaleway, 0,042 chez Mistral (moteur, B412). Au plafond : 109 EUR et 50 EUR par mois. Prix de test du Premium : 9,90 € (`scripts/comptes/stripe-test-init.mjs:14`) ; le vrai prix se règle dans Stripe, non lu. À 9,90 €, le cerveau seul est payé jusqu'à 109 questions par mois chez Scaleway (3,6 par jour), 238 chez Mistral. Usage réel : inconnu, aucun abonné. Packs à 49 € jusqu'au 09/09/2027 : même compteur, supposé"),
]
c = Counter(r["statut"] for r in inv["site"]) + Counter({"ouverte": len(NOUVEAUX)})
entete = f"""## Revue du 05/11/2026 (ordre 2026-11-05-2020) : lire d'abord

Chaque ligne de tableau porte en tête son statut revérifié le 05/11 contre `origin/main` (851a009) : **[ouverte]**,
**[faite]**, **[périmée]**, **[doublon]**, **[décision attendue]** ou **[non revérifiée]** (rien n'a pu établir l'état en
lecture seule, souvent une mesure sur téléphone ou WebKit : ce n'est PAS « ouverte »). Preuves : `docs/refonte-clairiere/revue-2026-11-05/INVENTAIRE.md`.
Le texte des items n'est pas réécrit et rien n'a changé de section : {sum(1 for r in inv['site'] if r['statut'] in ('faite', 'doublon', 'perimee') and r['ligne'] < 143)} items de « Ouverts » sont faits, périmés ou en doublon, à déplacer quand on y touche.

Comptes, calculés par `revue-2026-11-05/completer_site.py` : **{sum(c.values())} lignes de tableau** ({' ; '.join(f'{LIB[s]} {c[s]}' for s in ORDRE)}), dont {len(NOUVEAUX)} items nouveaux en fin de fichier. Les listes à puces des trois dernières sections ne sont pas comptées.
"""
j = lignes.index("## Ouverts")
lignes[j:j] = entete.split("\n")
texte = "\n".join(lignes).rstrip("\n")
texte += "\n\n## Revue du 05/11 : carry-over et croisement du plan d'action\n\nOrdre 2026-11-05-2020. Plan : `~/projets/_orientai-ref/plan-action-2026-11-05/`.\n\n" \
         "| Item | Lot | Mesure qui l'ouvre |\n|---|---|---|\n" + "\n".join(f"| **[ouverte, 05/11]** {a} | {b} | {m} |" for a, b, m in NOUVEAUX) + "\n"
open(chemin, "w").write(texte)
print(sum(c.values()), dict(c))
