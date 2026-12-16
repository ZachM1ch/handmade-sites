"""Build data/races.json from trait lists pulled off the Erie World Anvil race pages.

Input:  tools/wa/index.txt   group-id|Group name|race-slug,race-slug,...
        tools/wa/raw/*.txt   '# race: slug', '## Heading', '- Label :: text', optional TABLE / NOTES lines
Output: data/races.json

The first '## Heading' on a page is the base race; each later heading is a subrace.
Anything the bullet text can't express cleanly (ability choices, speeds hidden in features,
skill/tool picks, pick-one tables) is set in the OVERRIDES section below.
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
WA = ROOT / "tools" / "wa"
OUT = ROOT / "data" / "races.json"

AB = {"strength": "STR", "dexterity": "DEX", "constitution": "CON", "intelligence": "INT", "wisdom": "WIS", "charisma": "CHA"}
LANGS = ["Common", "Elvish", "Elven", "Dwarvish", "Giant", "Gnomish", "Goblin", "Halfling", "Orc", "Abyssal", "Celestial", "Draconic",
         "Deep Speech", "Infernal", "Primordial", "Sylvan", "Undercommon", "Aquan", "Auran", "Terran", "Ignan", "Grung", "Merfolk",
         "Aarakocra", "Aqua", "Penguin", "Khenra", "Leonin", "Loxodon"]
FIELD_LABELS = {"ability score increase", "ability score improvement", "age", "alignment", "size", "speed", "languages", "subrace", "type", "physical enhancement"}
NUM = {"one": 1, "two": 2, "three": 3, "an": 1, "a": 1}

def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")

# ---------------------------------------------------------------- overrides
ANY = "any"
def fixed(**kw): return {"fixed": kw}
def choice(id, label, amount, count=1, frm=ANY, stack=False):
    c = {"id": id, "label": label, "count": count, "amount": amount, "from": frm}
    if stack: c["stack"] = True
    return c
PLUS2_PLUS1 = [choice("major", "+2 to one ability", 2), choice("minor", "+1 to a different ability", 1)]

ASI = {
  "merfolk": fixed(CHA=1), "merfolk/green-merfolk": fixed(WIS=2), "merfolk/blue-merfolk": fixed(INT=2),
  "grung": fixed(DEX=2, CON=1), "locathah": fixed(STR=2, DEX=1), "tortle": fixed(STR=2, WIS=1), "triton": fixed(STR=1, CON=1, CHA=1),
  "aarakocra": fixed(DEX=2, WIS=1), "kenku": fixed(DEX=2, WIS=1),
  "penguinfolk": {"fixed": {"CON": 1}, "choices": [choice("mind", "+1 to Intelligence, Wisdom or Charisma", 1, frm=["INT", "WIS", "CHA"])]},
  "penguinfolk/polar": {"choices": [choice("polar", "+1 to Charisma or Wisdom", 1, frm=["CHA", "WIS"])]},
  "penguinfolk/sub-arctic": fixed(INT=1),
  "penguinfolk/atoll": {"choices": [choice("atoll", "+1 to Strength or Dexterity", 1, frm=["STR", "DEX"])]},
  "khenra": fixed(DEX=2, STR=1), "leonin": fixed(CON=2, STR=1), "loxodon": fixed(CON=2, WIS=1),
  "nekomimi": fixed(DEX=2), "nekomimi/domestic": fixed(CHA=1), "nekomimi/wild": fixed(WIS=1),
  "otterfolk": fixed(STR=1, INT=1), "otterfolk/builder": fixed(CON=1), "otterfolk/fighter": fixed(STR=1), "otterfolk/fisher": fixed(DEX=1),
  "shifter": fixed(DEX=1), "shifter/beasthide": fixed(CON=2), "shifter/longtooth": fixed(STR=2), "shifter/swiftstride": fixed(DEX=1, CHA=1),
  "shifter/wildhunt": fixed(WIS=2), "shifter/cliffwalk-ua": fixed(DEX=1), "shifter/razorclaw-ua": fixed(DEX=1),
  "tabaxi": fixed(DEX=2, CHA=1), "rabbitfolk": {"choices": PLUS2_PLUS1},
  "half-elf": {"fixed": {"CHA": 2}, "choices": [choice("two", "+1 to two other abilities", 1, count=2, frm=["STR", "DEX", "CON", "INT", "WIS"])]},
  "half-orc": fixed(STR=2, CON=1),
  "dwarf": fixed(CON=2), "dwarf/hill-dwarf": fixed(WIS=1), "dwarf/mountain-dwarf": fixed(STR=2), "dwarf/duergar-gray-dwarf": fixed(STR=1),
  "elf": fixed(DEX=2), "elf/dark-elf": fixed(CHA=1), "elf/high-elf": fixed(INT=1), "elf/sea-elf": fixed(CON=1), "elf/wood-elf": fixed(WIS=1), "elf/shadar-kai": fixed(CON=1),
  "gnome": fixed(INT=2), "gnome/forest-gnome": fixed(DEX=1), "gnome/rock-gnome": fixed(CON=1), "gnome/svirfneblin-deep-gnome": fixed(DEX=1),
  "halfling": fixed(DEX=2), "halfling/lightfoot-halfling": fixed(CHA=1), "halfling/stout-halfling": fixed(CON=1),
  "halfling/ghostwise-halfling": fixed(WIS=1), "halfling/lotusden-halfling": fixed(WIS=1),
  "human/standard-human": fixed(STR=1, DEX=1, CON=1, INT=1, WIS=1, CHA=1),
  "human/variant-human": {"choices": [choice("two", "+1 to two different abilities", 1, count=2)]},
  "kalashtar": fixed(WIS=2, CHA=1),
  "aasimar": fixed(CHA=2), "aasimar/protector-aasimar": fixed(WIS=1), "aasimar/scourge-aasimar": fixed(CON=1), "aasimar/fallen-aasimar": fixed(STR=1),
  "changeling": {"fixed": {"CHA": 2}, "choices": [choice("other", "+1 to one other ability", 1, frm=["STR", "DEX", "CON", "INT", "WIS"])]},
  "genasi": fixed(CON=2), "genasi/air-genasi": fixed(DEX=1), "genasi/earth-genasi": fixed(STR=1), "genasi/fire-genasi": fixed(INT=1), "genasi/water-genasi": fixed(WIS=1),
  "tiefling": fixed(CHA=2), "tiefling/bloodline-of-asmodeus": fixed(INT=1), "tiefling/bloodline-of-baalzebul": fixed(INT=1),
  "tiefling/bloodline-of-dispater": fixed(DEX=1), "tiefling/bloodline-of-fierna": fixed(WIS=1), "tiefling/bloodline-of-glasya": fixed(DEX=1),
  "tiefling/bloodline-of-levistus": fixed(CON=1), "tiefling/bloodline-of-mammon": fixed(INT=1), "tiefling/bloodline-of-mephistopheles": fixed(INT=1),
  "tiefling/bloodline-of-zariel": fixed(STR=1),
  "warforged": {"fixed": {"CON": 2}, "choices": [choice("other", "+1 to one other ability", 1, frm=["STR", "DEX", "INT", "WIS", "CHA"])]},
  "dragonborn/standard-dragonborn": fixed(STR=2, CHA=1), "dragonborn/draconblood": fixed(INT=2, CHA=1), "dragonborn/ravenite": fixed(STR=2, CON=1),
  "dragonborn/chromatic-dragonborn-ua": {"choices": PLUS2_PLUS1, "text": "Or +1 to three different abilities instead; ask your DM."},
  "dragonborn/metallic-dragonborn-ua": {"choices": PLUS2_PLUS1, "text": "Or +1 to three different abilities instead; ask your DM."},
  "dragonborn/gem-dragonborn-ua": {"choices": PLUS2_PLUS1, "text": "Or +1 to three different abilities instead; ask your DM."},
  "kobold": fixed(DEX=2), "lizardfolk": fixed(CON=2, WIS=1),
  "firbolg": fixed(WIS=2, STR=1), "goblin": fixed(DEX=2, CON=1), "goblin/dankwood-goblin": fixed(DEX=2, WIS=1),
  "oni": fixed(STR=1, CON=1), "oni/aka-oni-red-oni": fixed(DEX=1), "oni/ao-oni-blue-oni": fixed(INT=1), "oni/shiro-oni-pale-oni": fixed(WIS=1),
  "orc": fixed(STR=2, CON=1), "orc/eberron-orc": fixed(STR=2, CON=1), "orc/exandria-orc": fixed(STR=2, CON=1), "orc/ixalan-orc": fixed(STR=2, CON=1),
  "dhampir": {"choices": PLUS2_PLUS1 + [choice("physical", "Physical Enhancement: +1 to Strength, Dexterity or Constitution", 1, frm=["STR", "DEX", "CON"], stack=True)]},
  "dullahan": {"choices": [choice("two", "+1 to two different abilities", 1, count=2)]},
  "vampire": {"fixed": {"CHA": 2}, "choices": [choice("other", "+1 to one other ability", 1, frm=["STR", "DEX", "CON", "INT", "WIS"])]},
}

# speeds that live in feature text, or need fixing up
SPEED = {
  "grung": {"walk": 25, "climb": 25}, "aarakocra": {"walk": 25, "fly": 50, "text": "Flying only while not wearing medium or heavy armor."},
  "tabaxi": {"walk": 30, "climb": 20}, "penguinfolk": {"walk": 25, "swim": 50}, "penguinfolk/atoll": {"walk": 30, "swim": 60},
  "otterfolk/fisher": {"swim": 40}, "shifter/swiftstride": {"walk": 35}, "nekomimi/wild": {"walk": 35}, "elf/wood-elf": {"walk": 35},
  "elf/sea-elf": {"swim": 30}, "genasi/water-genasi": {"swim": 30}, "dwarf": {"walk": 25, "text": "Heavy armor doesn't reduce your speed."},
}
# fixed skill/tool proficiencies stated in feature text (used to stop class picks doubling up)
PROFS = {
  "grung": {"skills": ["Perception"]}, "locathah": {"skills": ["Athletics", "Perception"]}, "tortle": {"skills": ["Survival"]},
  "nekomimi": {"skills": ["Acrobatics"]}, "nekomimi/wild": {"skills": ["History"]}, "otterfolk/fighter": {"skills": ["Athletics"]},
  "shifter": {"skills": ["Perception"]}, "shifter/beasthide": {"skills": ["Athletics"]}, "shifter/longtooth": {"skills": ["Intimidation"]},
  "shifter/swiftstride": {"skills": ["Acrobatics"]}, "shifter/wildhunt": {"skills": ["Survival"]}, "tabaxi": {"skills": ["Perception", "Stealth"]},
  "rabbitfolk": {"skills": ["Perception"]}, "half-orc": {"skills": ["Intimidation"]}, "elf": {"skills": ["Perception"]},
  "penguinfolk/polar": {"skills": ["Persuasion"]}, "penguinfolk/sub-arctic": {"tools": ["Tinker's tools"]}, "merfolk/blue-merfolk": {"skills": ["History", "Nature"]},
  "dullahan": {"skills": ["Intimidation"]}, "orc/ixalan-orc": {"skills": ["Intimidation"]}, "gnome/rock-gnome": {"tools": ["Tinker's tools"]},
}
ORC_SKILLS = ["Animal Handling", "Insight", "Intimidation", "Medicine", "Nature", "Perception", "Survival"]
PCHOICES = {
  "kenku": [{"id": "skills", "label": "Kenku Training: 2 skills", "count": 2, "from": ["Acrobatics", "Deception", "Stealth", "Sleight of Hand"]}],
  "leonin": [{"id": "skills", "label": "Hunter's Instincts: 1 skill", "count": 1, "from": ["Athletics", "Intimidation", "Perception", "Survival"]}],
  "changeling": [{"id": "skills", "label": "Changeling Instincts: 2 skills", "count": 2, "from": ["Deception", "Insight", "Intimidation", "Persuasion"]}],
  "lizardfolk": [{"id": "skills", "label": "Hunter's Lore: 2 skills", "count": 2, "from": ["Animal Handling", "Nature", "Perception", "Stealth", "Survival"]}],
  "orc": [{"id": "skills", "label": "Primal Intuition: 2 skills", "count": 2, "from": ORC_SKILLS}],
  "orc/eberron-orc": [{"id": "skills", "label": "Primal Intuition: 2 skills", "count": 2, "from": ORC_SKILLS}],
  "orc/exandria-orc": [{"id": "skills", "label": "Primal Intuition: 2 skills", "count": 2, "from": ORC_SKILLS}],
  "warforged": [{"id": "skill", "label": "Specialized Design: 1 skill", "count": 1, "from": "list:skills"},
                {"id": "tool", "label": "Specialized Design: 1 tool", "count": 1, "from": "list:allTools"}],
  "human/variant-human": [{"id": "skill", "label": "1 skill of your choice", "count": 1, "from": "list:skills"}],
  "dwarf": [{"id": "tool", "label": "Tool proficiency", "count": 1, "from": ["Smith's tools", "Brewer's supplies", "Mason's tools"]}],
  "otterfolk/builder": [{"id": "tool", "label": "Natural Artisan: 1 artisan's tool", "count": 1, "from": "list:artisanTools"}],
  "nekomimi/domestic": [{"id": "tool", "label": "Domesticated Skills: 1 tool", "count": 1, "from": "list:allTools"}],
  "penguinfolk/sub-arctic": [{"id": "tool", "label": "Tinkerer: 1 artisan's tool", "count": 1, "from": "list:artisanTools"}],
}
EXTRA_LANG = {"elf/high-elf": 1, "penguinfolk/polar": 1}
FEAT_CHOICE = {"human/variant-human"}   # these get a feat slot on the Feats step
REPLACES_BASE = {"goblin/dankwood-goblin", "orc/eberron-orc", "orc/exandria-orc", "orc/ixalan-orc",
                 "dragonborn/chromatic-dragonborn-ua", "dragonborn/metallic-dragonborn-ua", "dragonborn/gem-dragonborn-ua"}
FOLD_INTO_BASE = {"Changeling (Optional Abilities)": "Optional", "Tiefling Variants": "Variant (DM's discretion)"}
TAGGED = {("penguinfolk", "Variant Penguin Traits: Prinny"): "Variant", ("penguinfolk", "Prinny Bomb"): "Variant", ("penguinfolk", "Tiny Wings"): "Variant"}
HALF_ELF_OPTIONS = ["Skill Versatility (General)", "Elf Weapon Training (High or Wood Elf Heritage)", "Cantrip (High Elf Heritage)",
                    "Fleet of Foot (Wood Elf Heritage)", "Mask of the Wild (Wood Elf Heritage)", "Drow Magic (Dark Elf Heritage)", "Swim Speed (Sea Elf Heritage)"]
SIZE_CHOICE = {"nekomimi", "rabbitfolk"}
NOTES = {
  "skeleton": "No traits on the World Anvil page yet.",
  "vampire": "World Anvil page has no Age, Alignment, Size, Speed or Languages; Claws damage is cut off at \"1d\"; refers to Bite and Claws traits it doesn't define.",
  "penguinfolk": "Prinny Bomb wording on the page is garbled (\"On 2-5. On 1 you explode\"); read as exploding on a 1.",
  "half-elf": "Skill Versatility's two skills, and the Cantrip option, are chosen outside the wizard for now.",
}

# ---------------------------------------------------------------- parsing
def read_raw():
    races, cur, sec = {}, None, None
    for f in sorted((WA / "raw").glob("*.txt")):
        for line in f.read_text(encoding="utf-8").splitlines():
            if line.startswith("# race:"):
                cur = {"sections": [], "tables": {}, "notes": []}; races[line.split(":", 1)[1].strip()] = cur; sec = None
            elif line.startswith("## "):
                sec = {"heading": line[3:].strip(), "bullets": []}; cur["sections"].append(sec)
            elif line.startswith("- ") and "::" in line and sec is not None:
                label, text = line[2:].split("::", 1); sec["bullets"].append((label.strip(), text.strip()))
            elif line.startswith("TABLE "):
                name, rest = line[6:].split(":", 1) if ":" in line[6:] else (line[6:], "")
                cur["tables"][name.split()[0]] = {"head": name, "rows": [r.strip() for r in rest.split(";") if r.strip()], "pipe": []}
                cur["_last_table"] = name.split()[0]
            elif line.startswith("| ") and cur.get("_last_table"):
                cur["tables"][cur["_last_table"]]["pipe"].append([c.strip() for c in line.strip("| ").split("|")])
            elif line.startswith("NOTES:"):
                cur["notes"].append(line[6:].strip())
    return races

def get(bullets, *labels):
    for l, t in bullets:
        if l.lower() in labels: return t
    return None

def size_of(text):
    if not text: return None
    m = re.search(r"\b(small or medium|medium or small)\b", text, re.I)
    cat = "Small or Medium" if m else ("Small" if re.search(r"\bsmall\b", text, re.I) else "Medium" if re.search(r"\bmedium\b", text, re.I) else "")
    if m: text = re.sub(r"^\s*(small or medium|medium or small)[,;]?\s*", "", text, flags=re.I)
    clean = re.sub(r"[;.]?\s*(Your size is|Size is|size is|size)\s+(small|medium)(\s+regardless)?\.?", ".", text, flags=re.I)
    clean = re.sub(r"[;,]?\s*Medium( size)?\.?$", ".", clean).strip(" ;,")
    clean = re.sub(r"\.\.+", ".", clean).strip()
    if clean.lower() in ("medium.", "small.", ".", ""): clean = ""
    if clean: clean = clean[0].upper() + clean[1:]
    return {"category": cat, "text": clean}

def speed_of(text):
    if not text: return None
    out = {}
    m = re.search(r"(\d+)\s*f(ee)?t", text)
    if m: out["walk"] = int(m.group(1))
    for kind, key in (("swim", "swim"), ("climb", "climb"), ("fly", "fly")):
        m = re.search(kind + r"\w*\s+speed\s+(?:of\s+|is\s+)?(\d+)", text, re.I)
        if m: out[key] = int(m.group(1))
    return out

def languages_of(text, extra=0):
    if not text and not extra: return None
    known = []
    for name in LANGS:
        if text and re.search(r"\b" + re.escape(name) + r"\b", text) and name not in known: known.append(name)
    choose = extra
    if text:
        m = re.search(r"\b(one|two|three|1|2|3)\s+(?:extra\s+|other\s+|additional\s+)?(?:non-exotic\s+)?languages?\b", text, re.I)
        if m: choose += NUM.get(m.group(1).lower(), int(m.group(1)) if m.group(1).isdigit() else 1)
    lang = {"known": known, "choose": choose}
    if text and re.search(r"only|script|squawk|if it exists|if the campaign|DM agree|DM approves|carry over|dialect", text):
        lang["text"] = text
    return lang

def build_entry(key, heading, bullets, base_slug):
    e = {}
    a = ASI.get(key)
    if a: e["abilityScoreIncrease"] = a
    age, al = get(bullets, "age"), get(bullets, "alignment")
    if age: e["age"] = age
    if al: e["alignment"] = al
    sz = size_of(get(bullets, "size"))
    if sz: e["size"] = sz
    sp = speed_of(get(bullets, "speed")) or {}
    sp.update(SPEED.get(key, {}))
    if sp: e["speed"] = sp
    lg = languages_of(get(bullets, "languages"), EXTRA_LANG.get(key, 0))
    if lg: e["languages"] = lg
    feats = []
    for label, text in bullets:
        if label.lower() in FIELD_LABELS: continue
        if base_slug == "half-elf" and (label in HALF_ELF_OPTIONS or label == "Half-Elf Versatility"): continue
        f = {"name": label, "text": text}
        t = TAGGED.get((base_slug, label))
        if t: f["tag"] = t
        feats.append(f)
    e["features"] = feats
    if key in PROFS: e["proficiencies"] = PROFS[key]
    if key in PCHOICES: e["proficiencyChoices"] = PCHOICES[key]
    return e

def tables_for(slug_, raw):
    T = []
    if slug_ == "dragonborn":
        rows = [{"roll": str(i + 1), "result": r[0], "text": r[1]} for i, r in enumerate(raw["tables"]["draconic"]["pipe"])]
        T.append({"id": "ancestry", "name": "Draconic ancestry", "mode": "choose", "required": True, "rows": rows,
                  "text": "Sets your breath weapon's damage type and area, and your damage resistance."})
    if slug_ == "dhampir":
        T.append({"id": "hunger", "name": "Hunger", "die": "d8", "mode": "either", "required": True,
                  "rows": [{"roll": str(i + 1), "result": r} for i, r in enumerate(raw["tables"]["hunger"]["rows"])]})
    if slug_ in SIZE_CHOICE:
        T.append({"id": "size", "name": "Size", "mode": "choose", "required": True, "rows": [{"result": "Small"}, {"result": "Medium"}]})
    if slug_ == "half-elf":
        sec = raw["sections"][0]["bullets"]
        T.append({"id": "versatility", "name": "Half-Elf Versatility", "mode": "choose", "required": True, "text": "Choose one of these traits.",
                  "rows": [{"result": l, "text": t} for l, t in sec if l in HALF_ELF_OPTIONS]})
    return T

def sub_tables(base, sub_slug, raw):
    m = {"chromatic-dragonborn-ua": ("chromatic", "Chromatic ancestry"), "metallic-dragonborn-ua": ("metallic", "Metallic ancestry"),
         "gem-dragonborn-ua": ("gem", "Gem ancestry")}
    if base != "dragonborn" or sub_slug not in m: return []
    key, name = m[sub_slug]
    rows = []
    for r in raw["tables"][key]["rows"]:
        parts = r.split(" ", 1); dmg = re.sub(r"\s*\(.*\)", "", parts[1])
        rows.append({"result": parts[0], "text": dmg})
    return [{"id": "ancestry", "name": name, "mode": "choose", "required": True, "rows": rows, "text": "Sets the damage type for your other traits."}]

def main():
    raw = read_raw()
    groups, races, report = [], [], []
    for line in (WA / "index.txt").read_text().splitlines():
        if not line.strip(): continue
        gid, gname, slugs = line.split("|")
        groups.append({"id": gid, "name": gname})
        for s in slugs.split(","):
            r = raw.get(s)
            if r is None: report.append(f"MISSING raw for {s}"); continue
            secs = r["sections"]
            name = re.sub(r"\s*Features.*$", "", secs[0]["heading"]).strip() if secs else s.replace("-", " ").title()
            race = {"id": s, "name": name, "group": gid, "blurb": "", "images": []}
            base_bullets = list(secs[0]["bullets"]) if secs else []
            subs = []
            for sec in secs[1:]:
                tag = FOLD_INTO_BASE.get(sec["heading"])
                if tag:
                    for l, t in sec["bullets"]:
                        base_bullets.append((l, t)); TAGGED[(s, l)] = tag
                    continue
                subs.append(sec)
            race.update(build_entry(s, secs[0]["heading"] if secs else name, base_bullets, s))
            race["tables"] = tables_for(s, r)
            if subs:
                race["subraceRequired"] = True
                race["subraces"] = []
                for sec in subs:
                    sid = slug(sec["heading"])
                    sub = {"id": sid, "name": sec["heading"], "blurb": ""}
                    if f"{s}/{sid}" in REPLACES_BASE: sub["replacesBase"] = True
                    if f"{s}/{sid}" in FEAT_CHOICE: sub["featChoice"] = True
                    sub.update(build_entry(f"{s}/{sid}", sec["heading"], sec["bullets"], s))
                    st = sub_tables(s, sid, r)
                    if st: sub["tables"] = st
                    race["subraces"].append(sub)
                    if f"{s}/{sid}" not in ASI: report.append(f"no ASI override for {s}/{sid}")
            if s not in ASI and not subs: report.append(f"no ASI override for {s}")
            if s in NOTES: race["notes"] = NOTES[s]
            races.append(race)
    doc = {"intro": "Choose your race. Selecting one shows its full details.", "groups": groups, "races": races}
    OUT.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    nsub = sum(len(x.get("subraces", [])) for x in races)
    print(f"{len(races)} races, {nsub} subraces -> {OUT}")
    for x in report: print("NOTE", x)

if __name__ == "__main__":
    main()
