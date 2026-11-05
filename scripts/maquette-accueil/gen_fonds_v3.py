#!/usr/bin/env python3
"""Dix fonds pour le bloc du haut de la V3 (ordre 2026-11-05-2015). Même vocabulaire que le récent : aplats, arbres à
nervures de gen_foret6.py (par offres_a.py), soleil plein ; palette de la V3. Chaque scène est découpée en plans
superposés, dessinés dans le même cadre 1600 x 800 et calés en bas (xMidYMax slice) : la parallaxe et le lever du
soleil de la V3 s'y appliquent tels quels.

Zone calme : titre, champ et suggestions occupent x 340-1260, y 270-725 du cadre en 1536 x 695, et x 470-1130,
y 240-565 en 1920 x 1080 (mesuré sur les captures du 05/11). Rien de contrasté n'y entre ; le soleil reste dehors.

Usage : python3 scripts/maquette-accueil/gen_fonds_v3.py ~/projets/_orientai-ref/comptes-abonnements-2026-11-03
"""
import json
import pathlib
import random
import sys

REF = pathlib.Path(sys.argv[1]).expanduser()
sys.path.insert(0, str(REF))
sys.argv = [sys.argv[0], "/tmp"]
import offres_a as o  # noqa: E402

ICI = pathlib.Path(__file__).resolve().parents[2]
W, H = 1600, 800
SOLEIL = "#F6C445"
# Plans de la V3, du plus loin au plus près, et les arbres de chacun (ombre, ton moyen, nervure, tronc).
LOIN, MILIEU, PRES = "#2E8C5B", "#0E6A3E", "#0B5733"
A_LOIN = ("#287F52", "#3A9666", "#5DB386", "#226F47")
A_MILIEU = ("#0B5D37", "#0E6A3E", "#2F8A5A", "#0A4A2C")
A_PRES = ("#083F26", "#0A4A2C", "#2F8A5A", "#062F1C")
EAU, EAU_2 = "#4FAE7D", "#6BC292"
CHEMIN = "#E9D48C"


def f(v):
    return f"{v:.1f}"


def courbe(points, bas=H + 2):
    """Une crête lisse par les points (Catmull-Rom), fermée jusqu'au bas du cadre."""
    p = [points[0]] + points + [points[-1]]
    d = f"M{f(points[0][0])} {f(bas)} L{f(points[0][0])} {f(points[0][1])}"
    for i in range(1, len(p) - 2):
        (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p[i - 1], p[i], p[i + 1], p[i + 2]
        d += f" C{f(x1 + (x2 - x0) / 6)} {f(y1 + (y2 - y0) / 6)} {f(x2 - (x3 - x1) / 6)} {f(y2 - (y3 - y1) / 6)} {f(x2)} {f(y2)}"
    return d + f" L{f(points[-1][0])} {f(bas)}Z"


def hauteur(points, x):
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0) if x1 != x0 else 0
            return y0 + (y1 - y0) * t
    return points[0][1] if x < points[0][0] else points[-1][1]


class Couche:
    def __init__(self, nom):
        self.d = o.Dessin(W, H, fond=None)
        self.nom = nom

    def forme(self, chemin, couleur):
        self.d.add(f'<path d="{chemin}" fill="{couleur}"/>')

    def soleil(self, cx, cy, r):
        self.d.add(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{SOLEIL}"/>')

    def arbres(self, liste, ton, graine, vent=False):
        """liste : (x, sol, hauteur, espèce). Les plus hauts d'abord ; au premier plan, chacun dans le vent de la V3."""
        rng = random.Random(graine)
        for i, (x, sol, h, espece) in enumerate(sorted(liste, key=lambda a: -a[2])):
            avant = len(self.d.corps)
            o.arbre(self.d, espece, x, sol, h, ton, 1 if x < W / 2 else -1, rng)
            if vent:
                groupe = "".join(self.d.corps[avant:])
                del self.d.corps[avant:]
                self.d.add(f'<g class="of-ar" style="--a: {2.4 + (i % 3) * .6:.1f}deg; animation-duration: {3.0 + (i % 4) * .4:.1f}s; animation-delay: -{i * .6:.1f}s">{groupe}</g>')

    def svg(self, prefixe):
        s = self.d.svg().replace('id="c', f'id="{prefixe}c').replace("url(#c", f"url(#{prefixe}c")
        return o._ferme(s).replace("<svg ", '<svg aria-hidden="true" ', 1)


def le_long(points, xs, decale, hmin, hmax, rng, especes=("feuillu", "sapin", "feuille", "elance")):
    return [(x, hauteur(points, x) + decale, rng.uniform(hmin, hmax), rng.choice(especes)) for x in xs]


def pas(a, b, n):
    return [a + (b - a) * (i + .5) / n for i in range(n)]


SCENES = []


def scene(phrase):
    def deco(fn):
        SCENES.append((phrase, fn))
        return fn
    return deco


@scene("Vallon et rivière : deux pentes boisées descendent vers le centre, une rivière claire en sort au premier plan.")
def s1(rng):
    loin, sol, milieu, pres = Couche("loin"), Couche("soleil"), Couche("milieu"), Couche("pres")
    pl = [(-20, 520), (300, 560), (800, 640), (1300, 560), (1620, 500)]
    loin.forme(courbe(pl), LOIN)
    sol.soleil(1345, 255, 84)
    pm = [(-20, 250), (220, 320), (420, 560), (640, 760), (960, 760), (1180, 560), (1380, 330), (1620, 260)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.forme(f"M720 802 C760 760 820 730 800 700 C790 680 820 664 840 660 L860 660 C850 680 830 700 860 730 C890 760 900 790 930 802Z", EAU)
    milieu.arbres(le_long(pm, pas(-10, 330, 6), 4, 120, 300, rng) + le_long(pm, pas(1290, 1610, 6), 4, 120, 300, rng), A_MILIEU, 11)
    pp = [(-20, 640), (160, 690), (330, 790), (1270, 790), (1440, 690), (1620, 630)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(-20, 230, 4), 2, 200, 420, rng) + le_long(pp, pas(1370, 1620, 4), 2, 200, 420, rng), A_PRES, 12, vent=True)
    return [(loin, 6), (sol, 10), (milieu, 14), (pres, 24)]


@scene("Le lac : un horizon bas, l'eau sur toute la largeur, le soleil posé sur la rive gauche et son reflet en bandes.")
def s2(rng):
    loin, sol, eau, pres = Couche("loin"), Couche("soleil"), Couche("milieu"), Couche("pres")
    sol.soleil(250, 640, 104)
    pl = [(-20, 650), (420, 630), (700, 668), (1100, 668), (1340, 610), (1620, 600)]
    loin.forme(courbe(pl), LOIN)
    eau.forme(f"M-20 668 L1620 668 L1620 802 L-20 802Z", EAU)
    for i, (y, l) in enumerate([(684, 170), (704, 120), (726, 84), (750, 50)]):
        eau.forme(f"M{f(250 - l / 2)} {y} h{l} v6 h{-l}Z", SOLEIL)
    for y, x0, l in [(694, 900, 260), (716, 1040, 180), (742, 760, 220), (770, 1120, 160)]:
        eau.forme(f"M{x0} {y} h{l} v5 h{-l}Z", EAU_2)
    pd = [(1280, 802), (1330, 640), (1460, 600), (1620, 580)]
    pres.forme(courbe(pd), PRES)
    pres.arbres(le_long(pd, pas(1310, 1620, 7), 6, 260, 560, rng), A_PRES, 21, vent=True)
    pg = [(-20, 668), (140, 662), (320, 668)]
    pres.forme(courbe(pg, 670), MILIEU)
    pres.arbres(le_long(pg, pas(-10, 160, 3), 2, 60, 130, rng), A_MILIEU, 22)
    return [(sol, 4), (loin, 6), (eau, 12), (pres, 24)]


@scene("Les montagnes : deux massifs nets à deux faces encadrent le bloc, le soleil se glisse derrière celui de droite.")
def s3(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1290, 300, 78)
    loin.forme("M-40 802 L-40 330 L170 110 L360 470 L420 802Z", LOIN)
    loin.forme("M170 110 L360 470 L420 802 L250 802 Z", "#258050")
    loin.forme("M1180 802 L1260 520 L1440 80 L1650 430 L1650 802Z", LOIN)
    loin.forme("M1440 80 L1650 430 L1650 802 L1480 802 Z", "#258050")
    pm = [(-20, 690), (400, 740), (800, 770), (1200, 740), (1620, 680)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, pas(-10, 330, 5), 4, 90, 200, rng) + le_long(pm, pas(1270, 1610, 5), 4, 90, 200, rng), A_MILIEU, 31)
    pp = [(-20, 760), (300, 790), (1300, 790), (1620, 750)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(-20, 200, 3), 2, 160, 300, rng, ("sapin",)) + le_long(pp, pas(1410, 1620, 3), 2, 160, 300, rng, ("sapin",)), A_PRES, 32, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("La futaie : de grands arbres sur toute la hauteur des deux côtés, la clairière ouverte au milieu, le soleil entre les cimes.")
def s4(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1345, 330, 76)
    pl = [(-20, 700), (500, 720), (1100, 720), (1620, 690)]
    loin.forme(courbe(pl), LOIN)
    loin.arbres(le_long(pl, pas(-10, 1610, 22), 4, 60, 150, rng), A_LOIN, 41)
    pm = [(-20, 760), (800, 790), (1620, 760)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, pas(-10, 340, 4), 2, 420, 620, rng) + le_long(pm, pas(1260, 1610, 4), 2, 420, 620, rng), A_MILIEU, 42)
    pp = [(-20, 790), (1620, 790)]
    pres.forme(courbe(pp), PRES)
    pres.arbres([(40, 800, 760, "elance"), (190, 800, 690, "sapin"), (1440, 800, 740, "elance"), (1570, 800, 680, "feuillu")], A_PRES, 43, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("Les terrasses : des gradins plats montent des deux côtés, chaque marche bordée de petits arbres, le soleil en haut à gauche.")
def s5(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(180, 300, 92)
    for y, x1, x2, couche, teinte, ton in [(370, 330, 1270, loin, LOIN, A_LOIN), (510, 300, 1300, milieu, MILIEU, A_MILIEU), (650, 250, 1350, pres, PRES, A_PRES)]:
        couche.forme(f"M-20 802 L-20 {y} L{x1 - 60} {y} L{x1} {y + 120} L{x2} {y + 120} L{x2 + 60} {y} L1620 {y} L1620 802Z", teinte)
        xs = pas(-10, x1 - 70, 4) + pas(x2 + 70, 1610, 4)
        couche.arbres([(x, y + 2, rng.uniform(50, 110), rng.choice(("sapin", "feuille", "feuillu"))) for x in xs], ton, int(y), vent=couche is pres)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("Le chemin : une allée claire part du premier plan et rejoint l'horizon à droite, où le soleil se couche.")
def s6(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1380, 610, 82)
    pl = [(-20, 590), (500, 640), (1000, 640), (1300, 612), (1620, 590)]
    loin.forme(courbe(pl), LOIN)
    pm = [(-20, 650), (600, 690), (1300, 640), (1620, 650)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.forme("M140 802 C420 760 700 740 1000 700 C1180 676 1300 650 1372 640 L1392 640 C1330 660 1210 690 1060 720 C820 766 600 790 470 802Z", CHEMIN)
    milieu.arbres(le_long(pm, pas(1440, 1610, 3), 2, 80, 180, rng), A_MILIEU, 61)
    pp = [(-20, 330), (120, 360), (300, 620), (330, 802)]
    pres.forme(courbe(pp + [(330, 802)]), PRES)
    pres.arbres([(30, 360, 330, "elance"), (150, 400, 300, "sapin"), (240, 560, 240, "feuillu")], A_PRES, 62, vent=True)
    pd = [(1450, 802), (1500, 700), (1620, 660)]
    pres.forme(courbe(pd), PRES)
    pres.arbres([(1530, 700, 380, "sapin"), (1590, 690, 460, "elance")], A_PRES, 63, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("Le grand soleil : un disque immense à droite, coupé par une seule crête où se dressent quelques arbres.")
def s7(rng):
    sol, milieu, pres = Couche("soleil"), Couche("milieu"), Couche("pres")
    sol.soleil(1440, 640, 230)
    pm = [(-20, 700), (500, 730), (1000, 700), (1300, 600), (1620, 560)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, [1290, 1360, 1470, 1560], 4, 120, 260, rng, ("sapin", "elance")), A_MILIEU, 71)
    pp = [(-20, 300), (150, 420), (330, 760), (360, 802)]
    pres.forme(courbe(pp), PRES)
    pres.arbres([(40, 340, 300, "feuillu"), (170, 470, 260, "sapin"), (260, 640, 200, "feuille")], A_PRES, 72, vent=True)
    return [(sol, 8), (milieu, 14), (pres, 24)]


@scene("Le plateau : une table haute et droite à gauche, boisée sur le dessus, une plaine basse à droite sous le soleil.")
def s8(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1470, 500, 84)
    pl = [(-20, 650), (700, 690), (1300, 600), (1620, 580)]
    loin.forme(courbe(pl), LOIN)
    milieu.forme("M-20 802 L-20 330 L300 330 L330 380 L345 700 L380 802Z", MILIEU)
    milieu.forme("M300 330 L330 380 L345 700 L380 802 L300 802Z", "#0B5D37")
    milieu.arbres([(x, 332, rng.uniform(90, 200), rng.choice(("sapin", "feuillu", "feuille"))) for x in pas(-10, 290, 6)], A_MILIEU, 81)
    pp = [(-20, 780), (600, 790), (1250, 760), (1620, 720)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(1290, 1610, 5), 2, 120, 260, rng), A_PRES, 82, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("La pente : un seul versant monte de gauche à droite et se couvre de forêt vers le haut, le ciel ouvert à gauche.")
def s9(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(200, 610, 96)
    pl = [(-20, 660), (300, 640), (700, 690), (1620, 720)]
    loin.forme(courbe(pl), LOIN)
    pm = [(-20, 790), (500, 760), (1000, 690), (1300, 520), (1620, 300)]
    milieu.forme(courbe(pm), MILIEU)
    milieu.arbres(le_long(pm, pas(1270, 1610, 9), 6, 120, 260, rng), A_MILIEU, 91)
    pp = [(-20, 802), (1100, 790), (1400, 700), (1620, 620)]
    pres.forme(courbe(pp), PRES)
    pres.arbres(le_long(pp, pas(1380, 1610, 4), 2, 220, 420, rng), A_PRES, 92, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


@scene("La prairie : un horizon très bas, deux bosquets francs aux bords, des bandes de prairie, un arbre seul devant le soleil.")
def s10(rng):
    sol, loin, milieu, pres = Couche("soleil"), Couche("loin"), Couche("milieu"), Couche("pres")
    sol.soleil(1410, 330, 80)
    pl = [(-20, 700), (800, 712), (1620, 698)]
    loin.forme(courbe(pl), LOIN)
    for y, l in [(730, LOIN), (760, MILIEU)]:
        milieu.forme(f"M-20 {y} C400 {y - 6} 1200 {y + 6} 1620 {y - 4} L1620 802 L-20 802Z", l)
    pres.forme(courbe([(-20, 790), (1620, 790)]), PRES)
    pres.arbres([(40, 792, 420, "feuillu"), (150, 792, 560, "elance"), (260, 792, 300, "feuillu"), (1350, 792, 600, "feuille"), (1480, 792, 360, "feuillu"), (1570, 792, 300, "feuillu")], A_PRES, 101, vent=True)
    return [(sol, 4), (loin, 6), (milieu, 14), (pres, 24)]


fonds = []
for i, (phrase, fn) in enumerate(SCENES, 1):
    couches = fn(random.Random(1000 + i))
    fonds.append({"phrase": phrase, "couches": [{"role": c.nom, "profondeur": p, "svg": c.svg(f"f{i}{c.nom[:2]}")} for c, p in couches]})
sortie = ICI / "src/components/clairiere/accueil-recent/fonds-v3.gen.ts"
sortie.write_text("// Généré par scripts/maquette-accueil/gen_fonds_v3.py. Ne pas modifier à la main.\nexport const FONDS_V3: { phrase: string; couches: { role: string; profondeur: number; svg: string }[] }[] = "
                  + json.dumps(fonds, ensure_ascii=False) + "\n", encoding="utf-8")
print(len(fonds), "fonds,", sortie.stat().st_size // 1024, "Ko")
