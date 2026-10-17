"""Réajustement en fin de mouvement de la barre (retour de Matteo du 17/10, 13002 : « la page principale glitch un peu
pour se réajuster »), mesuré image par image sur les vidéos ralenties x4 de videos-fluidite.mjs (une image = 10 ms
réelles). Pour chaque geste : différence moyenne entre images successives dans la zone du contenu (x >= 280 px sur
1280), pendant le geste ; « pic tardif » = maximum des 40 % finaux du geste rapporté à celui des 60 % initiaux : un mouvement qui
s'amortit reste sous 1, un réajustement d'un coup en fin de course y fait un pic au-dessus. Écrit aussi une planche des 8 dernières
images de chaque geste, côté avant au-dessus, côté après en dessous.
Usage : python3 fin-de-mouvement.py <dossier des vidéos> <dossier de sortie>"""
import os, statistics, subprocess, sys, tempfile
from PIL import Image, ImageChops, ImageStat

src, out = sys.argv[1], sys.argv[2]

def images(chemin, t):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-i", chemin, "-vf", "scale=640:-1", f"{t}/%04d.png"], check=True)
    return [Image.open(f"{t}/{f}").convert("RGB") for f in sorted(os.listdir(t))]

def gestes(ims):
    """Fenêtres des deux gestes : de la première image au-delà de 3 (après un repos) à la dernière avant 6 images de
    repos (< 0,5). Le halo de l'accueil et le grain restent sous 1."""
    zone = lambda im: im.convert("L").crop((im.width * 280 // 1280, 0, im.width, im.height))
    d = [ImageStat.Stat(ImageChops.difference(zone(a), zone(b))).mean[0] for a, b in zip(ims, ims[1:])]
    fen, i = [], 6
    while i < len(d) and len(fen) < 2:
        if d[i] > 3 and max(d[i - 6 : i]) < 3:
            j = i
            while j < len(d) and max(d[j : j + 6]) >= 0.5:
                j += 1
            fen.append((i, j))
            i = j
        i += 1
    return d, fen

for scene in ["barre-ordi", "barre-ordi-echeances"]:
    ligne = {}
    for cote in ["avant", "apres"]:
        with tempfile.TemporaryDirectory() as t:
            ims = images(f"{src}/{cote}-{scene}-chromium-lent4.webm", t)
            d, fen = gestes(ims)
            for geste, (a, b) in zip(["repli", "depli"], fen):
                serie = d[a:b]
                k = round(len(serie) * 0.6)
                tardif = max(serie[k:]) / max(serie[:k])
                print(f"{scene:22} {cote:5} {geste:5} images={len(serie):3} (= {len(serie) * 10} ms reels)  max debut={max(serie[:k]):5.1f}  "
                      f"max fin={max(serie[k:]):5.1f}  pic tardif={tardif:4.2f}  serie={' '.join(f'{x:.1f}' for x in serie)}")
                ligne.setdefault(geste, {})[cote] = ims[b - 7 : b + 1]
    for geste, cotes in ligne.items():
        w, h = cotes["avant"][0].size
        planche = Image.new("RGB", (w * 8 // 2, h * 2 // 2), "white")
        for r, cote in enumerate(["avant", "apres"]):
            for k, im in enumerate(cotes[cote]):
                planche.paste(im.resize((w // 2, h // 2)), (k * w // 2, r * h // 2))
        planche.save(f"{out}/fin-{scene}-{geste}.png", optimize=True)
