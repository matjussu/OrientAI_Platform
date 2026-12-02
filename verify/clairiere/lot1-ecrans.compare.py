"""Lot 1 (ordre 2026-12-02-0910) : régression visuelle sans les instruments de pixel de main, rouges sur main (B803).
Baseline = les captures de main 87107fd prises par lot1-ecrans.capture.mjs ; témoin = une seconde passe sur main, qui doit
rendre 0 pixel différent avant que la comparaison avant / après serve de preuve.
  python3 verify/clairiere/lot1-ecrans.compare.py <dossier A> <préfixe A> <dossier B> <préfixe B>
Par capture : part des pixels différents et boîte englobante de la différence (x0, y0, x1, y1), en pixels de l'image."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops

da, pa, db, pb = sys.argv[1:5]
res = {}
for fa in sorted(Path(da).glob(f"{pa}-*.png")):
    nom = fa.name[len(pa) + 1:]
    fb = Path(db) / f"{pb}-{nom}"
    if not fb.exists():
        res[nom] = "absente"
        continue
    a, b = Image.open(fa).convert("RGB"), Image.open(fb).convert("RGB")
    if a.size != b.size:
        res[nom] = f"tailles {a.size} et {b.size}"
        continue
    d = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 16 else 0)
    n = d.histogram()[255]
    res[nom] = {"part": round(n / (a.size[0] * a.size[1]), 5), "boite": d.getbbox()}
print(json.dumps(res, ensure_ascii=False, indent=1))
