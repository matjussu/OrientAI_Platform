"""Planches avant / après des correctifs break-ui (ordre 2026-11-11-2131), une par casse et par décision.

    python3 verify/clairiere/break-ui.planches.py <captures avant> <captures après> <sortie>

Les deux dossiers sont des sorties de verify/clairiere/break-ui.capture.mjs (branche locale de la bascule, jamais
poussée) : <jeu>[-tres-grand-dys]/<largeur>/<écran>[-bas].png. Avant : main (ca29295) + bascule ; après : cette branche +
bascule. Une planche : au téléphone, avant à gauche et après à droite ; à l'ordinateur, avant au-dessus et après dessous ;
1 600 px de large au plus. Une planche dont une image
manque lève une erreur (une preuve sur zéro image ne prouve rien).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

AVANT, APRES, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
GRAS = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
PETITE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
FOND, ENCRE, GRIS, GAP, LARGEUR_MAX = (244, 241, 232), (20, 53, 42), (74, 92, 80), 16, 1600

# nom de planche, image (relative aux dossiers de captures), ce qu'on regarde
PLANCHES = [
    ("03-compte-1024", "demo/1024/compte.png", "Casse 3 : Mon compte à 1024 px, libellés de Vous"),
    ("04-compte-adresse-longue-390", "pire/390/compte.png", "Casse 4 : adresse de 60 caractères, 390 px"),
    ("04-compte-adresse-longue-1024", "pire/1024/compte.png", "Casse 4 : adresse de 60 caractères, 1024 px"),
    ("04-compte-capitales-320", "prenom-capitales/320/compte.png", "Casse 4 : adresse en capitales, 320 px"),
    ("05-reglages-tres-grand-390", "demo-tres-grand-dys/390/reglages.png", "Casse 5 : Très grand + dyslexie, 390 px (haut)"),
    ("05-reglages-tres-grand-390-bas", "demo-tres-grand-dys/390/reglages-bas.png", "Casse 5 : Très grand + dyslexie, 390 px (bas)"),
    ("05-reglages-tres-grand-320", "demo-tres-grand-dys/320/reglages.png", "Casse 5 : Très grand + dyslexie, 320 px"),
    ("06-accueil-320", "pire/320/accueil.png", "Casse 6 : prénom de 30 lettres, 320 px, Envoyer"),
    ("07-frise-1536", "pire/1536/accueil.png", "Casse 7 : rendez-vous le jour de l'ouverture des vœux, vu ce jour-là, 1536 px"),
    ("07-frise-1024", "pire/1024/accueil.png", "Casse 7 : même cas, 1024 px"),
    ("08-reglages-320", "demo/320/reglages.png", "Casse 8 : Réglages à 320 px, données de démo"),
    ("09-reglages-1024-tres-grand", "demo/1024/reglages.png", "Casse 9 : tuile Très grand à 1024 px"),
    ("10-echeances-1024", "demo/1024/echeances.png", "Casse 10 : noms des barres à 1024 px"),
    ("11-accueil-1024", "demo/1024/accueil.png", "Casse 11 : « ? » à 1024 px"),
    ("12-menu-lien-colle-390", "pire/390/menu.png", "Casse 12 : question qui est un lien collé, 390 px"),
    ("13-menu-320", "pire/320/menu.png", "Casse 13 : tuiles à 320 px, 200 sauvegardées"),
    ("13-menu-320-demo", "demo/320/menu.png", "Casse 13 : tuiles à 320 px, données de démo"),
    ("14-D5-accueil-1024", "pire/1024/accueil.png", "Casse 14 et D5 : prénom composé de 30 lettres, 1024 px"),
    ("14-D5-accueil-1536", "pire/1536/accueil.png", "Casse 14 et D5 : prénom composé de 30 lettres, 1536 px"),
    ("14-D5-accueil-390", "pire/390/accueil.png", "D5 : prénom composé de 30 lettres, 390 px"),
    ("D1-accueil-390", "pire/390/accueil.png", "D1 : rendez-vous à 18 h le jour de l'ouverture des vœux, 390 px"),
    ("D2-accueil-390", "hier/390/accueil.png", "D2 : à 10 h, rendez-vous de 9 h (20 min), 390 px"),
    ("D3-echeances-390", "hier/390/echeances.png", "D3 : le 12 mars, vœux fermés la veille sans être cochés, 390 px"),
    ("D3-echeances-1536", "hier/1536/echeances-bas.png", "D3 : même cas, 1536 px (liste)"),
    ("D4-barre-1536", "pire/1536/accueil.png", "D4 : titres de la barre, 1536 px"),
    ("D4-barre-1024", "demo/1024/echeances.png", "D4 : titres de la barre, données de démo, 1024 px"),
    ("D6-echeances-390", "un/390/echeances.png", "D6 : toutes les étapes cochées, 390 px"),
    ("D6-echeances-1536", "un/1536/echeances.png", "D6 : toutes les étapes cochées, 1536 px"),
    ("D7-reglages-390", "vide/390/reglages.png", "D7 : aucun prénom enregistré, 390 px"),
    ("I1-echeances-1536", "contenu/1536/echeances.png", "I1 : nom de démarche long, 1536 px"),
    ("I2-echeances-390", "contenu/390/echeances-bas.png", "I2 : nom de démarche long, 390 px"),
    ("I3-frise-1536", "contenu/1536/accueil.png", "I3 : quatre dates dans la même semaine, 1536 px"),
]

ecrites = []
for nom, rel, legende in PLANCHES:
    a, b = Image.open(AVANT / rel).convert("RGB"), Image.open(APRES / rel).convert("RGB")
    haut = 78
    if a.width + b.width + GAP <= LARGEUR_MAX:
        # Téléphone : côte à côte.
        out = Image.new("RGB", (a.width + b.width + GAP, max(a.height, b.height) + haut), FOND)
        d = ImageDraw.Draw(out)
        d.text((12, 8), legende, font=PETITE, fill=GRIS)
        d.text((12, 40), "Avant (main)", font=GRAS, fill=ENCRE)
        d.text((a.width + GAP + 12, 40), "Après (cette PR)", font=GRAS, fill=ENCRE)
        out.paste(a, (0, haut))
        out.paste(b, (a.width + GAP, haut))
    else:
        # Ordinateur : l'un au-dessus de l'autre, à l'échelle (1 536 px au plus de large).
        titre = 44
        out = Image.new("RGB", (max(a.width, b.width), haut - titre + a.height + titre + GAP + b.height), FOND)
        d = ImageDraw.Draw(out)
        d.text((12, 8), legende, font=PETITE, fill=GRIS)
        d.text((12, 40), "Avant (main)", font=GRAS, fill=ENCRE)
        out.paste(a, (0, haut))
        y = haut + a.height + GAP
        d.text((12, y + 8), "Après (cette PR)", font=GRAS, fill=ENCRE)
        out.paste(b, (0, y + titre))
    if out.width > LARGEUR_MAX:
        out = out.resize((LARGEUR_MAX, round(out.height * LARGEUR_MAX / out.width)), Image.LANCZOS)
    p = OUT / f"{nom}.png"
    out.save(p, optimize=True)
    ecrites.append(p)

if len(ecrites) != len(PLANCHES):
    raise SystemExit("planches manquantes")
print(f"{len(ecrites)} planches dans {OUT}")
