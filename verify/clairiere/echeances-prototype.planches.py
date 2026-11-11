"""PROTOTYPE, à jeter (ordre 2026-11-11-0051) : planches lisibles au téléphone à partir des captures.

    python3 verify/clairiere/echeances-prototype.planches.py <dossier des captures> <dossier des planches>

Le dossier des captures contient <taille>/<cas>-<version>.png (echeances-prototype.capture.mjs). Règle de l'ordre :
1600 px de large au plus, découpées quand la page est longue (une planche de 4900 px était illisible sur Telegram).
- Ordinateur, vue d'ensemble : pour chaque cas, les 4 versions (avant, liste, calendrier, thèmes) en 2 x 2, le haut
  de chaque page à demi-échelle (pour comparer la structure, pas pour lire).
- Ordinateur, pleine taille (terminale, cochée, 11 novembre) : chaque version à l'échelle 1 (1920 ramené à 1600),
  coupée en morceaux de 1400 px de haut au plus.
- Téléphone : les 4 versions en 2 x 2 à l'échelle de capture (780 px de large chacune), coupées en morceaux.
Chaque image porte son nom en tête. Une planche sans image source lève une erreur (une preuve sur zéro image ne prouve rien).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
VERSIONS = [("avant", "Avant (page actuelle)"), ("liste", "1. La liste d'abord"), ("calendrier", "2. Le calendrier d'abord"), ("themes", "3. Par thème")]
POLICE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
PETITE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
FOND, ENCRE, MAX_L = (244, 241, 232), (20, 53, 42), 1600
ecrites = []
CAS_PLANCHES = ["terminale", "terminale-cochee", "terminale-11-novembre", "licence2-monmaster"]
PLEINE = {"terminale", "terminale-cochee", "terminale-11-novembre"}


def etiquette(img: Image.Image, texte: str, sous: str = "") -> Image.Image:
    h = 56 if not sous else 84
    out = Image.new("RGB", (img.width, img.height + h), FOND)
    d = ImageDraw.Draw(out)
    d.text((16, 14), texte, font=POLICE, fill=ENCRE)
    if sous:
        d.text((16, 50), sous, font=PETITE, fill=(74, 92, 80))
    out.paste(img, (0, h))
    return out


def decouper(img: Image.Image, haut: int, nom: str, titre: str) -> None:
    n = max(1, -(-img.height // haut))
    for k in range(n):
        morceau = img.crop((0, k * haut, img.width, min(img.height, (k + 1) * haut)))
        sous = f"morceau {k + 1} sur {n}" if n > 1 else ""
        p = OUT / f"{nom}{f'-{k + 1}' if n > 1 else ''}.png"
        e = etiquette(morceau, titre, sous)
        assert e.width <= MAX_L, (p, e.width)
        e.save(p, optimize=True)
        ecrites.append(p)


def grille(imgs: list[tuple[str, Image.Image]], cellule_l: int) -> Image.Image:
    eti = [etiquette(i.resize((cellule_l, round(i.height * cellule_l / i.width)), Image.LANCZOS) if i.width != cellule_l else i, t) for t, i in imgs]
    gap = 16
    lignes = [eti[0:2], eti[2:4]]
    H = sum(max(x.height for x in l) for l in lignes) + gap
    W = cellule_l * 2 + gap
    out = Image.new("RGB", (W, H), (220, 214, 200))
    y = 0
    for l in lignes:
        for j, x in enumerate(l):
            out.paste(x, (j * (cellule_l + gap), y))
        y += max(x.height for x in l) + gap
    return out


for dossier in sorted(p for p in SRC.iterdir() if p.is_dir()):
    taille = dossier.name
    tel = taille.startswith("390")
    # Seconde et classe inconnue : identiques au pixel à terminale (classes-identiques.log, 11/11), pas de planche.
    cas = [c for c in CAS_PLANCHES if (dossier / f"{c}-avant.png").exists()]
    for c in cas:
        imgs = [(t, Image.open(dossier / f"{c}-{v}.png").convert("RGB")) for v, t in VERSIONS]
        if tel:
            decouper(grille(imgs, 780), 1700, f"{taille}-{c}", f"{c}, téléphone 390 x 844, page entière")
        else:
            haut = [(t, i.crop((0, 0, i.width, min(i.height, 1100)))) for t, i in imgs]
            g = grille(haut, (MAX_L - 16) // 2)
            p = OUT / f"{taille}-{c}-ensemble.png"
            etiquette(g, f"{c}, {taille}, haut de page, demi-échelle").save(p, optimize=True)
            ecrites.append(p)
            if c not in PLEINE:
                continue
            for (v, t), (_, i) in zip(VERSIONS, imgs):
                # 1920 : ramenée à 1600 de large (échelle 0,83), le texte reste lisible.
                if i.width > MAX_L:
                    i = i.resize((MAX_L, round(i.height * MAX_L / i.width)), Image.LANCZOS)
                decouper(i, 1400, f"{taille}-{c}-{v}", f"{t} | {c}, {taille}")

if not ecrites:
    raise SystemExit("aucune planche : aucune capture trouvée")
print(f"{len(ecrites)} planches, largeur max {max(Image.open(p).width for p in ecrites)} px")
