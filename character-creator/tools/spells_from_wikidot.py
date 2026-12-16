"""Build data/spells.json from a saved copy of https://dnd5e.wikidot.com/spells.
Usage: python3 -I tools/spells_from_wikidot.py <saved spells.html> tools/spell_classes.txt > data/spells.json
Keeps any description/higherLevels already in data/spells.json (matched by id)."""
import sys, re, json, html
from html.parser import HTMLParser

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.tab=-1; s.rows=[]; s.row=None; s.cell=None; s.sup=False; s.href=None
    def handle_starttag(s, t, a):
        a=dict(a)
        if t=="div" and re.fullmatch(r"wiki-tab-0-\d+", a.get("id","")): s.tab=int(a["id"].rsplit("-",1)[1])
        elif t=="tr" and s.tab>=0: s.row=[]
        elif t=="td" and s.row is not None: s.cell={"text":"","sup":""}
        elif t=="sup": s.sup=True
        elif t=="a" and s.cell is not None: s.cell["href"]=a.get("href","")
    def handle_endtag(s, t):
        if t=="sup": s.sup=False
        elif t=="td" and s.cell is not None: s.row.append(s.cell); s.cell=None
        elif t=="tr" and s.row is not None:
            if len(s.row)==6: s.rows.append((s.tab, s.row))
            s.row=None
    def handle_data(s, d):
        if s.cell is not None:
            if s.sup: s.cell["sup"]+=d.strip()
            else: s.cell["text"]+=d

p=P(); p.feed(open(sys.argv[1], encoding="utf-8").read())
classes = {}
if len(sys.argv) > 2:
    cur = None
    for line in open(sys.argv[2], encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("# "): continue
        if line.startswith("## "): cur = line[3:].strip(); classes[cur] = []; continue
        classes[cur] += [n.strip() for n in line.split(";") if n.strip()]
try: old = {sp["id"]: sp for sp in json.load(open("data/spells.json", encoding="utf-8")).get("spells", [])}
except Exception: old = {}
norm = lambda n: re.sub(r"[^a-z0-9]", "", n.lower().replace("(ua)",""))
by_class = {}
for cid, names in classes.items():
    for n in names: by_class.setdefault(norm(n), []).append(cid)

FLAGS={"D":"Dunamancy","DG":"Dunamancy (Graviturgy)","DC":"Dunamancy (Chronurgy)","T":"Technomagic"}
out={str(l):[] for l in range(10)}; seen=set()
for lvl,(name,school,cast,rng,dur,comp) in p.rows:
    nm=" ".join(name["text"].split()); slug=name.get("href","").split("spell:")[-1]
    ua = nm.endswith("(UA)")
    base = nm[:-4].strip() if ua else nm
    sid = slug or re.sub(r"[^a-z0-9]+","-",nm.lower()).strip("-")
    if sid in seen: continue
    seen.add(sid)
    sp={"id":sid,"name":base,"level":lvl,"school":" ".join(school["text"].split()),
        "castingTime":" ".join(cast["text"].split()),"ritual":cast["sup"]=="R",
        "range":" ".join(rng["text"].split()),"duration":" ".join(dur["text"].split()),
        "concentration":"concentration" in dur["text"].lower(),
        "components":re.sub(r"\s*,\s*",", ",comp["text"].strip()),
        "classes":sorted(set(by_class.get(norm(nm),[]) + by_class.get(norm(base),[]))),
        "description":(old.get(sid) or {}).get("description",""),"higherLevels":(old.get(sid) or {}).get("higherLevels",""),"url":name.get("href","")}
    if ua: sp["source"]="UA"
    if school["sup"] in FLAGS: sp["tag"]=FLAGS[school["sup"]]
    out[str(lvl)].append(sp)
print(" ".join(f"{k}:{len(v)}" for k,v in out.items()), "total", sum(map(len,out.values())), file=sys.stderr)
missing=[s["name"] for v in out.values() for s in v if not s["classes"] and "source" not in s]
allnames = {norm(sp["name"]) for v in out.values() for sp in v}
unmatched = [n for names in classes.values() for n in names if norm(n) not in allnames]
print("class-list names not found:", unmatched, file=sys.stderr)
print("spells on no class list:", len(missing), missing, file=sys.stderr)
doc = {
  "intro": "Browse spells by level and class. Select one to see its details.",
  "levels": ["Cantrip", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"],
  "classLists": {
    "artificer": {"name": "Artificer", "class": "artificer"},
    "bard": {"name": "Bard", "class": "bard"},
    "cleric": {"name": "Cleric", "class": "cleric"},
    "druid": {"name": "Druid", "class": "druid"},
    "eldritch-knight": {"name": "Eldritch Knight", "class": "fighter", "subclass": "eldritch-knight"},
    "paladin": {"name": "Paladin", "class": "paladin"},
    "ranger": {"name": "Ranger", "class": "ranger"},
    "arcane-trickster": {"name": "Arcane Trickster", "class": "rogue", "subclass": "arcane-trickster"},
    "sorcerer": {"name": "Sorcerer", "class": "sorcerer"},
    "warlock": {"name": "Warlock", "class": "warlock"},
    "wizard": {"name": "Wizard", "class": "wizard"}
  },
  "tags": {"UA": "Unearthed Arcana (playtest)"},
  "spells": [sp for l in range(10) for sp in sorted(out[str(l)], key=lambda x: x["name"])]
}
json.dump(doc, sys.stdout, indent=1, ensure_ascii=False)
