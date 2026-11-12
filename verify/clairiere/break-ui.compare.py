"""Compare les relevés de deux passes de break-ui.capture.mjs (ordre 2026-11-11-2131) : avant et après les correctifs.

    python3 verify/clairiere/break-ui.compare.py <mesures avant.json> <mesures après.json>

Par cas (jeu, lecture, largeur, écran, haut ou bas), quatre signaux du relevé : défilement de côté, textes hors de la
fenêtre, textes coupés par leur boîte (hors points de suspension et coupes à plusieurs lignes voulues), textes qui se
chevauchent. Ce sont des signaux à relire sur l'image, pas des verdicts. Sortie : les totaux avant et après, puis chaque
cas où un signal monte (candidat de casse nouvelle, à relire), puis chaque cas où il baisse. Lève une erreur si une passe
a des cas en erreur ou si les deux passes n'ont pas les mêmes cas (une comparaison sur des cas absents ne prouve rien).
"""
import json
import sys
from collections import Counter

AVANT, APRES = (json.load(open(p)) for p in sys.argv[1:3])


def cle(m):
    return (m["jeu"], m["lecture"], m["largeur"], m["ecran"])


def signaux(rel):
    if not rel:
        return Counter()
    coupes = [c for c in rel["coupes"] if not c.get("ellipse") and not c.get("clamp")]
    return Counter(
        defilement=1 if rel["defilementHorizontal"] else 0,
        hors=len(rel["hors"]),
        coupes=len(coupes),
        chevauchent=len(rel["chevauchent"]),
    )


def table(mesures):
    erreurs = [cle(m) for m in mesures if m.get("erreur")]
    if erreurs:
        raise SystemExit(f"cas en erreur : {erreurs}")
    t = {}
    for m in mesures:
        for cote in ("haut", "bas"):
            if m.get(cote):
                t[cle(m) + (cote,)] = (signaux(m[cote]), m[cote])
    return t


a, b = table(AVANT), table(APRES)
if set(a) != set(b):
    raise SystemExit(f"cas différents : {sorted(set(a) ^ set(b))[:10]}")

tot_a, tot_b = Counter(), Counter()
monte, baisse = [], []
for k in sorted(a):
    sa, sb = a[k][0], b[k][0]
    tot_a += sa
    tot_b += sb
    if any(sb[s] > sa[s] for s in sb):
        monte.append((k, sa, sb, b[k][1]))
    elif any(sb[s] < sa[s] for s in sa):
        baisse.append((k, sa, sb))

cas = len({k[:4] for k in a})
print(f"{cas} cas, {len(a)} relevés (haut et bas)")
for s in ("defilement", "hors", "coupes", "chevauchent"):
    print(f"  {s:12} avant {tot_a[s]:5}   après {tot_b[s]:5}")
print(f"\nSignaux en hausse ({len(monte)} relevés) :")
for k, sa, sb, rel in monte:
    print(f"  {'/'.join(map(str, k))} : {dict(sa)} -> {dict(sb)}")
    for c in rel["coupes"][:3]:
        if not c.get("ellipse") and not c.get("clamp"):
            print(f"      coupé {c['el']} « {c['texte'][:50]} »")
    for c in rel["hors"][:3]:
        print(f"      hors {c['el']} « {c['texte'][:50]} »")
    for c in rel["chevauchent"][:3]:
        print(f"      chevauche {c['a'][:60]} / {c['b'][:60]}")
print(f"\nSignaux en baisse ({len(baisse)} relevés) :")
for k, sa, sb in baisse:
    print(f"  {'/'.join(map(str, k))} : {dict(sa)} -> {dict(sb)}")
