"""Motif des identifiants de fiche de la base servie (v2t), lecture seule."""
import collections, hashlib, re, sqlite3, sys
chemin = sys.argv[1]
print("sha256 fichier", hashlib.sha256(open(chemin, "rb").read()).hexdigest()[:12])
c = sqlite3.connect(f"file:{chemin}?mode=ro", uri=True)
ids = [r[0] for r in c.execute("select id from formation")]
motif = re.compile(r"^[A-Za-z0-9_:.-]{1,80}$")
pref = collections.Counter(i.split(":")[0] for i in ids)
car = collections.Counter(ch for i in ids for ch in i)
print("n", len(ids), "distincts", len(set(ids)), "hors motif", sum(not motif.fullmatch(i) for i in ids))
print("longueur max", max(map(len, ids)), "min", min(map(len, ids)))
print("prefixes", dict(pref))
print("caracteres", "".join(sorted(car)))
for p in pref:
    exemples = [i for i in ids if i.startswith(p + ":")]
    print(p, "max", max(map(len, exemples)), "ex", exemples[0], max(exemples, key=len))
