"""Convert the Erie Origins spreadsheet rows (rows.json from pdfplumber) into data/origins.json."""
import json, re, sys

SKILLS = {"Acrobatics","Animal Handling","Arcana","Athletics","Deception","History","Insight","Intimidation","Investigation",
          "Medicine","Nature","Perception","Performance","Persuasion","Religion","Sleight of Hand","Stealth","Survival"}
TYPOS = {"diffucult terrrain": "difficult terrain", "difucult": "difficult", "recieves": "receives", "arial maneuvers": "aerial maneuvers",
         "Your gain": "You gain", "you an find": "you can find"}
NAME_FIXES = {"Nothern Flame": "Northern Flame"}
fixed_log = []

def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")
def fix(text):
    for a, b in TYPOS.items():
        if a in text: fixed_log.append(f"{a} → {b}"); text = text.replace(a, b)
    return text
def category(p):
    if p in SKILLS: return "skills"
    if re.search(r"tools|supplies|vehicle", p, re.I): return "tools"
    return "other"
def profs(cell, owner):
    out, choices = {"skills": [], "tools": [], "other": []}, []
    for part in [x.strip() for x in cell.split(",") if x.strip()]:
        if " or " in part:
            opts = [x.strip() for x in part.split(" or ")]
            choices.append({"id": "choice%d" % (len(choices) + 1), "label": " or ".join(opts), "count": 1, "from": opts})
        else:
            out[category(part)].append(part)
    out = {k: v for k, v in out.items() if v}
    return out, choices

rows = json.load(open(sys.argv[1]))
nations, cur = [], None
for name, prof, other, _link in rows[1:]:
    name, prof, other = (name or "").strip(), (prof or "").strip(), (other or "").strip()
    if not name: continue
    m = re.fullmatch(r"(STR|DEX|CON|INT|WIS|CHA|ANY)\s*\+\s*(\d+)", other, re.I)
    if m:
        p, ch = profs(prof, name)
        cur = {"id": slug(name), "name": name, "blurb": "", "images": [],
               "abilityScoreIncrease": [{"ability": m.group(1).upper(), "amount": int(m.group(2))}],
               "proficiencies": p, "origins": []}
        if ch: cur["proficiencyChoices"] = ch
        nations.append(cur); continue
    mo = re.fullmatch(r"(.+?)\s*\((.+)\)", name)
    oname, region = (mo.group(1), mo.group(2)) if mo else (name, "")
    if oname in NAME_FIXES: fixed_log.append(f"{oname} → {NAME_FIXES[oname]}"); oname = NAME_FIXES[oname]
    p, ch = profs(prof, oname)
    o = {"id": slug(oname), "name": oname, "region": region, "blurb": "", "proficiencies": p}
    if ch: o["proficiencyChoices"] = ch
    o["boon"] = fix(other)
    cur["origins"].append(o)

doc = {"intro": "Choose the nation your character comes from, then your origin within it.",
       "boonLabel": "Bonuses and burdens", "nations": nations}
json.dump(doc, open(sys.argv[2], "w"), indent=2, ensure_ascii=False)
open(sys.argv[2], "a").write("\n")
print(len(nations), "nations,", sum(len(n["origins"]) for n in nations), "origins")
for n in nations: print(f"  {n['name']}: {len(n['origins'])} origins, ASI {n['abilityScoreIncrease'][0]['ability']}+{n['abilityScoreIncrease'][0]['amount']}, profs {n['proficiencies']}")
print("fixes:", fixed_log)
others = [(n['name'], o['name'], o['proficiencies'].get('other')) for n in nations for o in n['origins'] if o['proficiencies'].get('other')]
print("other-category:", others, [(n['name'], n['proficiencies'].get('other')) for n in nations if n['proficiencies'].get('other')])
print("choices:", [(o['name'], o['proficiencyChoices']) for n in nations for o in n['origins'] if 'proficiencyChoices' in o])
ids = [(n['id'], o['id']) for n in nations for o in n['origins']]; print("dup ids:", len(ids) - len(set(ids)))
