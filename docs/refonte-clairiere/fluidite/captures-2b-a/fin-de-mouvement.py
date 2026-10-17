"""Réajustement en fin de mouvement de la barre (retour de Matteo du 17/10, 13002 : « la page principale glitch un peu
pour se réajuster »), mesuré image par image sur les vidéos ralenties x4 de videos-fluidite.mjs (une image = 10 ms
réelles). Pour chaque geste : différence moyenne entre images successives dans la zone du contenu (x >= 280 px sur
1280), pendant le geste ; « rebond » = la plus forte image rapportée à la médiane des 4 images qui la précèdent (première version,
maximum des 40 % finaux contre les 60 % initiaux : un pic à 53 % de la fenêtre lui échappait, passe du 17/10). Écrit aussi une planche des 8 dernières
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
                # Rebond : chaque image rapportée à la médiane des 4 images non nulles qui la précèdent (une image nulle est une
                # image dupliquée par la capture, sautée), à partir de la 5e. Un mouvement qui s'amortit reste vers 1 ;
                # un réajustement d'un coup après la décroissance fait un saut.
                nz = [x for x in serie if x > 0.05]
                rebonds = [(nz[k] / statistics.median(nz[k - 4 : k]), k) for k in range(4, len(nz))]
                r, k = max(rebonds) if rebonds else (0, -1)
                print(f"{scene:22} {cote:5} {geste:5} images={len(serie):3} (= {len(serie) * 10} ms reels)  rebond={r:4.2f} (image non nulle {k}/{len(nz)})  "
                      f"serie={' '.join(f'{x:.1f}' for x in serie)}")
                ligne.setdefault(geste, {})[cote] = ims[b - 7 : b + 1]
    for geste, cotes in ligne.items():
        w, h = cotes["avant"][0].size
        planche = Image.new("RGB", (w * 8 // 2, h * 2 // 2), "white")
        for r, cote in enumerate(["avant", "apres"]):
            for k, im in enumerate(cotes[cote]):
                planche.paste(im.resize((w // 2, h // 2)), (k * w // 2, r * h // 2))
        planche.save(f"{out}/fin-{scene}-{geste}.png", optimize=True)
