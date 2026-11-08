"""Compare deux dossiers de v3-telephone.capture.mjs, écran par écran : DOM visible égal, et pixels différents.

    python3 verify/clairiere/v3-telephone-compare.py <dossier A> <dossier B> [seuil de pixels, 0 par défaut]

Sort à 1 si un écran diffère (DOM ou plus de `seuil` pixels), ou si aucun écran n'est commun aux deux dossiers.
Écrit <B>/comparaison.json.
"""
import json
import pathlib
import re
import sys

from PIL import Image, ImageChops

A, B = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
SEUIL = int(sys.argv[3]) if len(sys.argv) > 3 else 0
noms = sorted(p.stem for p in A.glob("*.png") if (B / p.name).exists())
if not noms:
    sys.exit("aucun écran commun : une preuve sur zéro écran ne prouve rien")
out, rouges = [], 0
for n in noms:
    ia, ib = Image.open(A / f"{n}.png").convert("RGB"), Image.open(B / f"{n}.png").convert("RGB")
    if ia.size != ib.size:
        px = -1
    else:
        d = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v else 0)
        px = sum(1 for v in d.get_flattened_data() if v)
        boite = d.getbbox()
    # Le port du serveur (adresse de l'iframe de Stripe) change d'une capture à l'autre : il ne compte pas.
    lire = lambda d: re.sub(r"localhost(%3A|:)\d+", "localhost", (d / f"{n}.dom.txt").read_text())
    dom = lire(A) == lire(B)
    ok = dom and 0 <= px <= SEUIL
    rouges += not ok
    out.append({"ecran": n, "dom_identique": dom, "pixels": px, "boite": boite if px > 0 else None})
    print(f"{'OK  ' if ok else 'DIFF'} {n}: DOM {'=' if dom else '≠'}, {px} px")
(B / "comparaison.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(f"{len(noms) - rouges} identiques sur {len(noms)}")
sys.exit(1 if rouges else 0)
