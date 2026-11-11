"""Planches avant / après des correctifs de la frise Échelle (ordre 2026-11-11-1246), agrandies 4 fois au plus proche.

    python3 verify/clairiere/frise-hampe.planches.py <vignettes avant> <vignettes après> <sortie>

Chaque dossier contient <taille>/<cas>-<i>-<état>.png, les vignettes de 96 x 64 px de frise-hampe.capture.mjs (point de
la date au centre, trait 40 px sous le haut). Une ligne par date choisie, quatre colonnes : avant au repos, avant
survolé, après au repos, après survolé ; vignette recadrée à 88 px de large pour tenir sous 1600 px une fois x4.
Une vignette absente lève une erreur (une planche sur zéro image ne prouve rien).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

AVANT, APRES, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
GRAS = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
TEXTE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 21)
FOND, ENCRE, GRIS = (244, 241, 232), (20, 53, 42), (74, 92, 80)
X, L, GAP, MARGE, MAX_L = 4, 88, 16, 24, 1600

# (cas, rang de la date, ce qu'elle montre), relevés dans resultats.json du 11/11 (même placement avant et après).
LIGNES = [
    ("4-dates", 2, "1er avril, drapeau au-dessus, demi-soleil vert (un cran de mois tombait dessous)"),
    ("4-dates", 3, "1er juin, drapeau en dessous, demi-soleil vert (idem)"),
    ("2-dates", 0, "1er avril à 12 jours, drapeau au-dessus, soleil levé jaune"),
    ("4-dates", 0, "18 janvier, prochaine date, demi-soleil jaune (sans cran)"),
]
COLS = [("avant", "repos", "Avant, au repos"), ("avant", "survol", "Avant, survolé"), ("apres", "repos", "Après, au repos"), ("apres", "survol", "Après, survolé")]

for taille in ["1536x695", "1024x768"]:
    W = MARGE * 2 + 4 * L * X + 3 * GAP
    cell_h = 64 * X
    H = 70 + len(LIGNES) * (cell_h + 60) + 20
    out = Image.new("RGB", (W, H), FOND)
    d = ImageDraw.Draw(out)
    d.text((MARGE, 18), f"Frise de l'accueil, {taille}, agrandie 4 fois (un carré = un pixel de l'écran)", font=GRAS, fill=ENCRE)
    for k, (_, _, titre) in enumerate(COLS):
        d.text((MARGE + k * (L * X + GAP), 52), titre, font=TEXTE, fill=GRIS)
    y = 84
    for cas, i, legende in LIGNES:
        d.text((MARGE, y), legende, font=TEXTE, fill=ENCRE)
        y += 32
        for k, (quand, etat, _) in enumerate(COLS):
            p = (AVANT if quand == "avant" else APRES) / taille / f"{cas}-{i}-{etat}.png"
            im = Image.open(p).convert("RGB")
            assert im.size == (96, 64), (p, im.size)
            im = im.crop((4, 0, 4 + L, 64)).resize((L * X, cell_h), Image.NEAREST)
            out.paste(im, (MARGE + k * (L * X + GAP), y))
        y += cell_h + 28
    out = out.crop((0, 0, W, y))
    assert out.width <= MAX_L, out.width
    out.save(OUT / f"frise-correctifs-{taille}.png", optimize=True)
    print(OUT / f"frise-correctifs-{taille}.png", out.size)
