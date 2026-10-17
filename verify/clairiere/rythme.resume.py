"""Résumé des relevés de rythme.mesure.mjs (ordre Jarvis 2026-10-17-1610) : un tableau par scène, toutes passes.

  python3 verify/clairiere/rythme.resume.py <dossier> <etiquette> [<etiquette>...]
"""
import glob
import json
import sys


def pages(fichiers):
    print("| Navigation | appui -> ready (ms) | à-coup de départ (ms) | images > 20 ms pendant | pire image pendant (ms) | appui -> fin (ms) |")
    print("|---|---|---|---|---|---|")
    par = {}
    for f in fichiers:
        for n in json.load(open(f))["navs"]:
            par.setdefault(n["vers"], []).append(n)
    for vers, ns in par.items():
        def plage(cle, sous=None):
            xs = [(n[cle] or {}).get(sous) if sous else n[cle] for n in ns]
            xs = [x for x in xs if x is not None]
            return f"{min(xs):.0f}-{max(xs):.0f}" if xs else "?"
        plus20 = [n["pendant"]["plus20"] if n["pendant"] else 0 for n in ns]
        print(f"| vers {vers} | {plage('appui_vers_ready')} | {plage('acoup_depart')} | {min(plus20)}-{max(plus20)} sur {ns[0]['pendant']['n'] if ns[0]['pendant'] else '?'} | {plage('pendant', 'max')} | {plage('appui_vers_fin')} |")


def claire(fichiers):
    for f in fichiers:
        d = json.load(open(f))
        tr = d["transition"][0] if d["transition"] else {}
        passage = [x for x in d["images_longues"] if tr and x["t"] <= tr["fin"]]
        print(f"\n{f.split('/')[-1]} (charge {d['charge']:.2f}, cadence {d['cadence']})")
        print(f"  passage : début {tr.get('debut')} ms, ready {tr.get('ready')}, fin {tr.get('fin')} ; images > 20 ms pendant : {len(passage)} ({[x['d'] for x in passage]})")
        print(f"  trames du moteur : {[(t['t'], t['types']) for t in d['trames']]}")
        print("  états (début, durée à l'écran) :")
        for e in d["etats"]:
            et = " | ".join(e["etapes"]) if e["etapes"] else "-"
            print(f"    {e['t']:>6} ms  {str(e['duree']) + ' ms' if e['duree'] is not None else 'repos':>8}  bulle={int(bool(e.get('bulle')))} réponse={e['reponse']} symbole={int(e['symVisible'])}  {et}")
        sauts = d["symbole"]
        grands = [s for s in sauts if s.get("d", 0) >= 20]
        print(f"  ligne de lecture -> première étape : {d.get('lecture_vers_etape')}")
        print(f"  symbole : {len(grands)} images où il avance de 20 px ou plus ({[(s['t'], s['d']) for s in grands]})")
        apres = [x for x in d["images_longues"] if not tr or x["t"] > tr["fin"]]
        print(f"  images > 20 ms après le passage : {[(x['t'], x['d']) for x in apres]} ; tâches longues : {d['longues']}")


dossier, etiquettes = sys.argv[1], sys.argv[2:]
for et in etiquettes:
    print(f"\n## {et}\n")
    pages(sorted(glob.glob(f"{dossier}/{et}-pages-*.json")))
    claire(sorted(glob.glob(f"{dossier}/{et}-claire-*.json")))
