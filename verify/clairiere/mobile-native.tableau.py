"""Tableaux de la PR mobile-native (ordre 2026-11-11-1856), tirés du relevé de mobile-native.verif.mjs (SORTIE=).

    python3 verify/clairiere/mobile-native.tableau.py <apres-tel.json> [<avant-tel.json>]

1. Familles d'éléments touchables des pages de la coquille : nombre, avec retour d'appui forcé, voile ; avant / après
   si le relevé de main est donné.
2. Ce qui garde le voile du navigateur au téléphone (scènes du parcours, feuille de rétractation), par écran.
3. Champs : police minimale par état.
Lève une erreur sur un relevé vide (une preuve sur zéro élément ne prouve rien).
"""
import json
import sys
from collections import defaultdict

apres = json.load(open(sys.argv[1]))["releve"]
avant = json.load(open(sys.argv[2]))["releve"] if len(sys.argv) > 2 else None
if not apres:
    raise SystemExit("relevé vide")


def familles(releve):
    f = defaultdict(lambda: {"n": 0, "appui": 0, "voile": 0, "ex": "", "exception": None})
    for r in releve:
        if r["etat"].startswith("scene "):
            continue
        for t in r["touchables"]:
            if not t["coquille"] or t["legal"]:
                continue
            x = f[t["famille"]]
            x["n"] += 1
            x["appui"] += bool(t["appui"]) or bool(t.get("natif")) or bool(t.get("exception"))
            x["voile"] += t["voile"] == "rgba(0, 0, 0, 0)"
            x["ex"] = x["ex"] or t["nom"]
            x["exception"] = x["exception"] or t.get("exception") or ("select : sélecteur du système" if t.get("natif") else None)
    return f


fa = familles(apres)
fv = familles(avant) if avant else {}
print("| Famille (écran, élément) | Exemple | Éléments | Retour d'appui | Voile retiré |" + (" Appui sur main |" if avant else ""))
print("|---|---|---|---|---|" + ("---|" if avant else ""))
for k in sorted(fa):
    x = fa[k]
    v = fv.get(k)
    ap = f"{x['appui']}/{x['n']}" + (f" ({x['exception']})" if x["exception"] else "")
    ligne = f"| {k.replace(' | ', ' : ')} | {x['ex'][:30]} | {x['n']} | {ap} | {x['voile']}/{x['n']} |"
    if avant:
        ligne += f" {v['appui']}/{v['n']} |" if v else " absente |"
    print(ligne)

print("\nGardent le voile du navigateur (hors règle, exprès) :")
garde = defaultdict(int)
for r in apres:
    for t in r["touchables"]:
        if t["voile"] != "rgba(0, 0, 0, 0)" and (r["etat"].startswith("scene ") or t["legal"] or not t["coquille"]):
            garde[(r["etat"], t["famille"])] += 1
par_ecran = defaultdict(int)
for (e, _), n in garde.items():
    par_ecran[e] += n
for e in sorted(par_ecran):
    print(f"- {e} : {par_ecran[e]}")
print(f"total : {sum(par_ecran.values())} éléments sur {len(par_ecran)} états")

print("\nChamps, police minimale par état (après) :")
for r in apres:
    if r["champs"]:
        print(f"- {r['etat']} : {len(r['champs'])} champs, min {min(c['police'] for c in r['champs'])} px")
