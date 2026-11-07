# Compte les pixels différents entre <écran>-A.png et <écran>-B.png (RGB, numpy ; jamais ImageChops sur RGBA).
import json, sys, pathlib
import numpy as np
from PIL import Image
d = pathlib.Path(sys.argv[1]); r = json.loads((d / "resultats.json").read_text())
for x in r:
    a = np.asarray(Image.open(d / f"{x['ecran']}-A.png").convert("RGB")).astype(int)
    b = np.asarray(Image.open(d / f"{x['ecran']}-B.png").convert("RGB")).astype(int)
    x["pixels_differents"] = int((np.abs(a - b).sum(axis=2) > 0).sum()) if a.shape == b.shape else -1
(d / "resultats.json").write_text(json.dumps(r, indent=2, ensure_ascii=False))
for x in r: print(f"{x['ecran']:32s} DOM {'=' if x['dom_identique'] else '≠'}  pixels {x['pixels_differents']:>8}  err A {len(x['erreurs_A'])} B {len(x['erreurs_B'])}")
