"""Planches avant / après de la finition Échéances (ordre 2026-11-11-1300), lisibles au téléphone.

    python3 verify/clairiere/echeances-finition.planches.py <captures avant> <captures après> <sortie>

Chaque dossier de captures contient <taille>/<cas>.png (echeances-finition.capture.mjs, page entière). 1600 px de large
au plus, découpées en morceaux quand la page est longue :
- ordinateur, côte à côte : avant à gauche, après à droite, chacun à la moitié de 1584 px ;
- ordinateur, après seul à pleine taille (1920 ramené à 1600), pour lire ;
- téléphone : avant et après côte à côte, à l'échelle de la capture (780 px chacun).
Une planche sans image source lève une erreur (une preuve sur zéro image ne prouve rien).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

AVANT, APRES, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
GRAS = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
PETITE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
FOND, ENCRE, MAX_L, GAP = (244, 241, 232), (20, 53, 42), 1600, 16
ecrites = []


def etiquette(img, texte, sous=""):
    h = 84 if sous else 56
    out = Image.new("RGB", (img.width, img.height + h), FOND)
    d = ImageDraw.Draw(out)
    d.text((16, 14), texte, font=GRAS, fill=ENCRE)
    if sous:
        d.text((16, 50), sous, font=PETITE, fill=(74, 92, 80))
    out.paste(img, (0, h))
    return out


def decouper(img, haut, nom, titre):
    n = max(1, -(-img.height // haut))
    for k in range(n):
        m = img.crop((0, k * haut, img.width, min(img.height, (k + 1) * haut)))
        e = etiquette(m, titre, f"morceau {k + 1} sur {n}" if n > 1 else "")
        assert e.width <= MAX_L, (nom, e.width)
        p = OUT / f"{nom}{f'-{k + 1}' if n > 1 else ''}.png"
        e.save(p, optimize=True)
        ecrites.append(p)


def cote_a_cote(a, b, cell):
    a = a.resize((cell, round(a.height * cell / a.width)), Image.LANCZOS) if a.width != cell else a
    b = b.resize((cell, round(b.height * cell / b.width)), Image.LANCZOS) if b.width != cell else b
    a, b = etiquette(a, "Avant"), etiquette(b, "Après")
    out = Image.new("RGB", (cell * 2 + GAP, max(a.height, b.height)), (220, 214, 200))
    out.paste(a, (0, 0))
    out.paste(b, (cell + GAP, 0))
    return out


for dossier in sorted(p for p in APRES.iterdir() if p.is_dir()):
    taille = dossier.name
    tel = taille.startswith("390")
    for apres in sorted(dossier.glob("*.png")):
        cas = apres.stem
        avant = AVANT / taille / apres.name
        a, b = Image.open(avant).convert("RGB"), Image.open(apres).convert("RGB")
        if tel:
            decouper(cote_a_cote(a, b, 780), 1700, f"{taille}-{cas}", f"{cas}, téléphone 390 x 844, page entière")
        else:
            decouper(cote_a_cote(a, b, (MAX_L - GAP) // 2), 1400, f"{taille}-{cas}-avant-apres", f"{cas}, {taille}, avant et après, demi-échelle")
            if b.width > MAX_L:
                b = b.resize((MAX_L, round(b.height * MAX_L / b.width)), Image.LANCZOS)
            decouper(b, 1400, f"{taille}-{cas}-apres", f"Après | {cas}, {taille}")

if not ecrites:
    raise SystemExit("aucune planche : aucune capture trouvée")
print(f"{len(ecrites)} planches, largeur max {max(Image.open(p).width for p in ecrites)} px")
