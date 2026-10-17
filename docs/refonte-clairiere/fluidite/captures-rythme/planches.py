"""Planches image par image des vidéos du rythme (ordre Jarvis 2026-10-17-1610), pour l'oracle vision.

Pour chaque vidéo (une par côté, avant et après, filmées à part et donc pas synchronisées), repère les transitions :
une suite d'images où la zone de contenu change (différence moyenne > SEUIL entre deux images successives). Pour
chacune, une rangée de N images régulières, de l'image d'avant le changement à la première image stable. Les rangées
avant et après sont empilées dans une planche par scène, avec l'instant réel sous chaque image (LENT : facteur du
ralenti).

  python3 planches.py <dossier des vidéos> <sortie> [LENT=4]
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SEUIL = 0.6  # niveaux sur 255, moyenne sur la zone de contenu
CALME = 6  # images stables qui closent une transition
N = 12
MIN = 10  # une transition d'au moins 10 images (100 ms réelles au ralenti x4) ; écarte le balayage périodique du reflet
FENETRE = 48  # images montrées par rangée : 480 ms réelles au ralenti x4


def images(video, dossier):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(video), "-vf", "scale=640:-1", f"{dossier}/%05d.png"], check=True)
    return sorted(Path(dossier).glob("*.png"))


def transitions(fichiers):
    tabs = [np.asarray(Image.open(f).convert("L"), dtype=np.float32) for f in fichiers]
    # Zone de contenu : à droite de la barre latérale (252 px sur 1280, soit 20 %).
    diffs = [float(np.abs(tabs[i][:, 130:] - tabs[i - 1][:, 130:]).mean()) for i in range(1, len(tabs))]
    out, i = [], 0
    while i < len(diffs):
        if diffs[i] > SEUIL:
            debut, calme, j = i, 0, i
            while j < len(diffs) and calme < CALME:
                calme = calme + 1 if diffs[j] <= SEUIL else 0
                j += 1
            if j - CALME + 1 - debut >= MIN:
                out.append((debut, j - CALME + 1))
            i = j
        else:
            i += 1
    return out, diffs


def rangee(fichiers, debut, fin, lent, etiquette):
    idx = np.linspace(debut, min(fin + 1, len(fichiers) - 1), N).round().astype(int)
    vignettes = [Image.open(fichiers[k]).convert("RGB").resize((320, 200)) for k in idx]
    r = Image.new("RGB", (320 * N, 222), "white")
    d = ImageDraw.Draw(r)
    for n, (k, v) in enumerate(zip(idx, vignettes)):
        r.paste(v, (n * 320, 0))
        d.text((n * 320 + 4, 204), f"{etiquette} {(k - debut) * 40 / lent:.0f} ms", fill="black")
    return r


# Scène de Claire : fenêtres en millisecondes réelles depuis le début du passage (première transition repérée),
# reprises des relevés de rythme.mesure.mjs (mesures/rythme) : ligne de lecture et premières étapes du moteur (3,1 s),
# deuxième rafale (6,6 s), arrivée de la réponse (11,1 s).
FENETRES_CLAIRE = [("lecture-etapes", 2900, 5300), ("rafale-2", 6400, 8800), ("arrivee", 10900, 12400)]


def main():
    src, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    lent = float(sys.argv[3]) if len(sys.argv) > 3 else 4
    sortie.mkdir(parents=True, exist_ok=True)
    suffixe = f"-chromium-lent{int(lent)}.webm" if lent != 1 else "-chromium.webm"
    for scene in ["pages-ordi", "claire-ordi"]:
        rangs = []
        for cote in ["avant", "apres"]:
            v = src / f"{cote}-{scene}{suffixe}"
            with tempfile.TemporaryDirectory() as t:
                fs = images(v, t)
                # L'affichage initial de la page (transition à l'image 0) n'est pas un geste.
                tr = [x for x in transitions(fs)[0] if x[0] > 0]
                print(f"{v.name} : {len(fs)} images, transitions {[(a, b, f'{(b - a) * 40 / lent:.0f} ms') for a, b in tr]}")
                if scene == "pages-ordi":
                    rangs.append([rangee(fs, max(0, a - 2), a - 2 + FENETRE, lent, cote) for a, b in tr])
                else:
                    ancre = tr[0][0]
                    par_ms = lent / 40  # images de la vidéo par milliseconde réelle
                    rangs.append([rangee(fs, ancre + round(d * par_ms), ancre + round(f * par_ms), lent, f"{cote} +{d / 1000:.1f} s") for _, d, f in FENETRES_CLAIRE])
        if scene == "pages-ordi":
            # Appariement par la fin : la première navigation peut se confondre avec l'affichage de la page (vidéo
            # après du 17/10 : départ à l'image 0, écarté) ; les dernières sont Mes possibilités, Rendez-vous, accueil.
            k = min(map(len, rangs))
            rangs = [r[-k:] for r in rangs]
            noms = ["vers-" + x for x in ["echeances", "mes-possibilites", "rendez-vous", "accueil"][-k:]]
        else:
            noms = [n for n, _, _ in FENETRES_CLAIRE]
        for n, nom in enumerate(noms):
            p = Image.new("RGB", (320 * N, 444), "white")
            p.paste(rangs[0][n], (0, 0))
            p.paste(rangs[1][n], (0, 222))
            f = sortie / f"planche-{scene}-{nom}.png"
            p.save(f)
            print(f"  -> {f}")


main()
