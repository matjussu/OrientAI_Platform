"""PROTOTYPE, branche maquette/reglages-compte (ordre 2026-11-11-0050) : planches « avant + 3 variantes » lisibles au
téléphone (Jarvis : une planche de 4900 px de large était illisible sur Telegram le 10/11). 1600 px de large au plus.
  python3 verify/clairiere/reglages-compte-planches.py <dossier des captures>
Ordinateur : les quatre empilées en hauteur, chacune sous une bande qui la nomme. Téléphone : les quatre sur une ligne
(4 x 390 + 5 marges de 8 = 1 600 px ; à 10 px, le garde de largeur a refusé 1 610 le 11/11), ce qui reste sous la limite et garde le texte à sa taille réelle.
Refuse de produire une planche si une capture manque : une planche à trois images se lirait comme complète.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RACINE = Path(sys.argv[1])
VARIANTES = [("avant", "Actuelle (prod)"), ("colonne", "1. Colonne"), ("panneaux", "2. Panneaux"), ("sections", "3. Sections")]
ETATS = ["reglages-connecte", "reglages-sans-compte", "compte-gratuit", "compte-premium", "compte-mineur-parent", "reglages-connecte-bas", "compte-premium-bas", "compte-mineur-parent-bas"]
POLICE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 30)
BANDE, MARGE, FOND, ENCRE = 56, 8, (20, 53, 42), (255, 254, 250)
LARGEUR_MAX = 1600

faites = 0
for taille in ["1536x695", "1920x840", "390x844"]:
    dossier = RACINE / taille
    sortie = RACINE / "planches"
    sortie.mkdir(exist_ok=True)
    for etat in ETATS:
        images = []
        for cle, nom in VARIANTES:
            f = dossier / f"{cle}-{etat}.png"
            if not f.exists():
                raise SystemExit(f"capture manquante : {f}")
            images.append((nom, Image.open(f).convert("RGB")))
        w, h = images[0][1].size
        telephone = w < 768
        if telephone:
            W = 4 * w + 5 * MARGE
            planche = Image.new("RGB", (W, BANDE + h + MARGE), FOND)
            for i, (nom, im) in enumerate(images):
                x = MARGE + i * (w + MARGE)
                ImageDraw.Draw(planche).text((x + 6, 12), nom, font=POLICE, fill=ENCRE)
                planche.paste(im, (x, BANDE))
        else:
            # 1920 de large : réduite à 1580 pour tenir sous 1600 (texte à 82 %, encore lisible au zoom du téléphone).
            echelle = min(1.0, (LARGEUR_MAX - 2 * MARGE) / w)
            iw, ih = round(w * echelle), round(h * echelle)
            W = iw + 2 * MARGE
            planche = Image.new("RGB", (W, 4 * (BANDE + ih) + MARGE), FOND)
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
