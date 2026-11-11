"""Panneaux (ordre 2026-11-11-1245) : planches « avant / après » lisibles au téléphone, 1600 px de large au plus.
  python3 verify/clairiere/panneaux.planches.py <dossier des captures>
Ordinateur : avant puis après, empilés en hauteur, chacun sous une bande qui le nomme ; 1920 réduit à 1584 de large.
Téléphone : avant et après côte à côte, à leur taille réelle (2 x 390 + 3 marges de 8 = 804 px).
Refuse de produire une planche si une capture manque (une planche à moitié se lirait comme complète), ou si une planche
dépasse 1600 px. Lancer sans -I : PIL est dans les paquets de l'utilisateur ; les entrées sont nos propres captures.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RACINE = Path(sys.argv[1])
COTES = [("avant", "Avant (prod)"), ("apres", "Après : Panneaux")]
ETATS = ["reglages-connecte", "reglages-sans-compte", "compte-gratuit", "compte-premium", "compte-pack-parcoursup",
         "compte-mineur-parent", "compte-mineur-attente", "reglages-connecte-bas", "compte-premium-bas",
         "compte-mineur-parent-bas", "compte-mineur-attente-bas"]
POLICE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 30)
BANDE, MARGE, FOND, ENCRE = 56, 8, (20, 53, 42), (255, 254, 250)
LARGEUR_MAX = 1600

faites = 0
sortie = RACINE / "planches"
sortie.mkdir(exist_ok=True)
for taille in ["1536x695", "1920x840", "390x844"]:
    for etat in ETATS:
        images = []
        for cle, nom in COTES:
            f = RACINE / taille / f"{cle}-{etat}.png"
            if not f.exists():
                raise SystemExit(f"capture manquante : {f}")
            images.append((nom, Image.open(f).convert("RGB")))
        w, h = images[0][1].size
        if w < 768:
            planche = Image.new("RGB", (2 * w + 3 * MARGE, BANDE + h + MARGE), FOND)
            for i, (nom, im) in enumerate(images):
                x = MARGE + i * (w + MARGE)
                ImageDraw.Draw(planche).text((x + 6, 12), nom, font=POLICE, fill=ENCRE)
                planche.paste(im, (x, BANDE))
        else:
            echelle = min(1.0, (LARGEUR_MAX - 2 * MARGE) / w)
            iw, ih = round(w * echelle), round(h * echelle)
            planche = Image.new("RGB", (iw + 2 * MARGE, 2 * (BANDE + ih) + MARGE), FOND)
            for i, (nom, im) in enumerate(images):
                y = i * (BANDE + ih)
                ImageDraw.Draw(planche).text((MARGE + 6, y + 12), nom, font=POLICE, fill=ENCRE)
                planche.paste(im.resize((iw, ih), Image.LANCZOS) if echelle < 1 else im, (MARGE, y + BANDE))
        if planche.width > LARGEUR_MAX:
            raise SystemExit(f"planche trop large ({planche.width} px) : {taille} {etat}")
        planche.save(sortie / f"planche-{taille}-{etat}.png", optimize=True)
        faites += 1
if faites == 0:
    raise SystemExit("aucune planche : une preuve sur zéro image ne prouve rien")
print(f"{faites} planches, toutes sous {LARGEUR_MAX} px de large")
