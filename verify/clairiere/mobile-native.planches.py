"""Planches avant / après des correctifs mobile-native (ordre 2026-11-11-1856), au format du téléphone.

    python3 verify/clairiere/mobile-native.planches.py <captures avant> <captures après> <sortie> [état ...]

Chaque dossier contient <état>.png (mobile-native.verif.mjs, CAPTURES=, 390 x 844). Une planche par état : avant à
gauche, après à droite, à l'échelle de la capture, plus le nombre de pixels qui diffèrent. Sans état nommé : tous les
états présents des deux côtés. Une planche sans image source lève une erreur (une preuve sur zéro image ne prouve rien).
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

AVANT, APRES, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
NOMS = sys.argv[4:] or sorted(p.stem for p in APRES.glob("*.png") if (AVANT / p.name).exists())
OUT.mkdir(parents=True, exist_ok=True)
GRAS = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
PETITE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
FOND, ENCRE, GAP = (244, 241, 232), (20, 53, 42), 16
ecrites = []

for nom in NOMS:
    a, b = Image.open(AVANT / f"{nom}.png").convert("RGB"), Image.open(APRES / f"{nom}.png").convert("RGB")
    diff = ImageChops.difference(a, b) if a.size == b.size else None
    n = sum(1 for px in diff.getdata() if px != (0, 0, 0)) if diff else -1  # noqa
    haut = 78
    out = Image.new("RGB", (a.width + b.width + GAP, max(a.height, b.height) + haut), FOND)
    d = ImageDraw.Draw(out)
    d.text((12, 8), f"{nom} : {n} pixels différents" if n >= 0 else f"{nom} : tailles différentes", font=PETITE, fill=(74, 92, 80))
    d.text((12, 40), "Avant (main)", font=GRAS, fill=ENCRE)
    d.text((a.width + GAP + 12, 40), "Après (cette PR)", font=GRAS, fill=ENCRE)
    out.paste(a, (0, haut))
    out.paste(b, (a.width + GAP, haut))
    p = OUT / f"{nom}.png"
    out.save(p, optimize=True)
    ecrites.append((p, n))

if not ecrites:
    raise SystemExit("aucune planche écrite : une preuve sur zéro image ne prouve rien")
for p, n in ecrites:
    print(f"{p.name} : {n} pixels différents")
