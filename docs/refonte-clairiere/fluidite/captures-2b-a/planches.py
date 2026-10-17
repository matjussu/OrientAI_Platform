"""Planches image par image du repli et du dépli de la barre (fluidité 2b-a), depuis les vidéos ralenties x4 de
scripts/refonte-clairiere/videos-fluidite.mjs (côté « après »). Une image toutes les 160 ms de vidéo, soit 40 ms réelles ;
les deux gestes sont repérés par la différence entre images successives dans la bande de la barre (le halo de
l'accueil bouge en continu ailleurs).
Usage : python3 planches.py <dossier des vidéos> <dossier de sortie>"""
import subprocess, sys, tempfile, os
from PIL import Image, ImageChops, ImageStat

src, out = sys.argv[1], sys.argv[2]
for scene in ["barre-ordi", "barre-ordi-echeances"]:
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{src}/apres-{scene}-chromium-lent4.webm", "-vf", "fps=6.25,scale=480:-1", f"{t}/%03d.png"], check=True)
        fs = sorted(os.listdir(t))
        ims = [Image.open(f"{t}/{f}").convert("RGB") for f in fs]
        bande = lambda im: im.convert("L").crop((0, 0, im.width * 280 // 1280, im.height))
        bouge = [ImageStat.Stat(ImageChops.difference(bande(a), bande(b))).mean[0] > 2 for a, b in zip(ims, ims[1:])]
        debuts = [i for i in range(len(bouge)) if bouge[i] and (i == 0 or not bouge[i - 1])]
        debuts = [d for d in debuts if d > 2][:2]
        for geste, d in zip(["repli", "depli"], debuts):
            serie = ims[d - 1 : d + 11]
            w, h = serie[0].size
            planche = Image.new("RGB", (w * 4, h * 3), "white")
            for k, im in enumerate(serie):
                planche.paste(im, ((k % 4) * w, (k // 4) * h))
            planche.save(f"{out}/planche-{scene}-{geste}.png", optimize=True)
            print(f"{out}/planche-{scene}-{geste}.png", d)
