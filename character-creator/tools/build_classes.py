"""Build data/classes.json: the 12 PHB classes plus Artificer (D&D 5e, 2014 rules) and their official subclasses.

Feature lists are names only, keyed by the level they arrive. Edit this file and rerun, or edit
data/classes.json directly once you're happy with it (this script will overwrite it).

Run: python3 tools/build_classes.py
"""
import json, pathlib, re

OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "classes.json"

def feats(spec):
    """'1 Rage; 1 Unarmored Defense; 2 Reckless Attack' -> [{level, name}]"""
    out = []
    for part in [p.strip() for p in spec.split(";") if p.strip()]:
        lvl, name = part.split(" ", 1)
        out.append({"level": int(lvl), "name": name.strip()})
    return out

def asi(*levels): return "; ".join(f"{l} Ability Score Improvement" for l in levels)
STD_ASI = asi(4, 8, 12, 16, 19)

def opts(spec):
    """'Name|level|requires|note' lines -> option objects (plain strings when there's nothing extra)."""
    out = []
    for line in [l.strip() for l in spec.strip().splitlines() if l.strip()]:
        p = [x.strip() for x in line.split("|")] + ["", "", ""]
        name, lvl, req, note = p[0], p[1], p[2], p[3]
        if not (lvl or req or note): out.append(name); continue
        o = {"name": name}
        if lvl: o["level"] = int(lvl)
        if req: o["requires"] = req
        if note: o["note"] = note
        out.append(o)
    return out

def sub(id, name, source, blurb, spec, choices=None):
    s = {"id": id, "name": name, "source": source, "blurb": blurb, "images": [], "features": feats(spec)}
    if choices: s["choices"] = choices
    return s

def eq(fixed, choices, gold):
    return {"fixed": fixed, "choices": [{"id": f"c{i + 1}", "label": lbl, "options": o} for i, (lbl, o) in enumerate(choices)], "goldAlternative": gold}

ANY = lambda label, q: {"label": label, "specify": q}

# ------------------------------------------------------------------ shared option lists
FS_FIGHTER = ["Archery", "Blind Fighting", "Defense", "Dueling", "Great Weapon Fighting", "Interception", "Protection",
              "Superior Technique", "Thrown Weapon Fighting", "Two-Weapon Fighting", "Unarmed Fighting"]
FS_PALADIN = ["Blessed Warrior", "Blind Fighting", "Defense", "Dueling", "Great Weapon Fighting", "Interception", "Protection"]
FS_RANGER = ["Archery", "Blind Fighting", "Defense", "Druidic Warrior", "Dueling", "Thrown Weapon Fighting", "Two-Weapon Fighting"]
METAMAGIC = ["Careful Spell", "Distant Spell", "Empowered Spell", "Extended Spell", "Heightened Spell", "Quickened Spell",
             "Seeking Spell", "Subtle Spell", "Transmuted Spell", "Twinned Spell"]
PACTS = ["Pact of the Chain", "Pact of the Blade", "Pact of the Tome", "Pact of the Talisman"]
INVOCATIONS = opts("""
Agonizing Blast|||Needs the eldritch blast cantrip
Armor of Shadows
Ascendant Step|9
Aspect of the Moon||Pact of the Tome
Beast Speech
Beguiling Influence
Bewitching Whispers|7
Bond of the Talisman|12|Pact of the Talisman
Book of Ancient Secrets||Pact of the Tome
Chains of Carceri|15|Pact of the Chain
Cloak of Flies|5
Devil's Sight
Dreadful Word|7
Eldritch Mind
Eldritch Sight
Eldritch Smite|5|Pact of the Blade
Eldritch Spear|||Needs the eldritch blast cantrip
Eyes of the Rune Keeper
Far Scribe|5|Pact of the Tome
Fiendish Vigor
Gaze of Two Minds
Ghostly Gaze|7
Gift of the Depths|5
Gift of the Ever-Living Ones||Pact of the Chain
Gift of the Protectors|9|Pact of the Tome
Grasp of Hadar|||Needs the eldritch blast cantrip
Improved Pact Weapon||Pact of the Blade
Investment of the Chain Master||Pact of the Chain
Lance of Lethargy|||Needs the eldritch blast cantrip
Lifedrinker|12|Pact of the Blade
Maddening Hex|5||Needs the hex spell or a warlock feature that curses
Mask of Many Faces
Master of Myriad Forms|15
Minions of Chaos|9
Mire the Mind|5
Misty Visions
One with Shadows|5
Otherworldly Leap|9
Protection of the Talisman|7|Pact of the Talisman
Rebuke of the Talisman||Pact of the Talisman
Relentless Hex|7||Needs the hex spell or a warlock feature that curses
Repelling Blast|||Needs the eldritch blast cantrip
Sculptor of Flesh|7
Shroud of Shadow|15
Sign of Ill Omen|5
Thief of Five Fates
Thirsting Blade|5|Pact of the Blade
Tomb of Levistus|5
Trickster's Escape|7
Undying Servitude|5
Visions of Distant Realms|15
Voice of the Chain Master||Pact of the Chain
Whispers of the Grave|9
Witch Sight|15
""")
INFUSIONS = opts("""
Arcane Propulsion Armor|14
Armor of Magical Strength
Boots of the Winding Path|6
Enhanced Arcane Focus
Enhanced Defense
Enhanced Weapon
Helm of Awareness|10
Homunculus Servant
Mind Sharpener
Radiant Weapon|6
Repeating Shot
Replicate Magic Item
Repulsion Shield|6
Resistant Armor|6
Returning Weapon
Spell-Refueling Ring|6
""")
MANEUVERS = ["Ambush", "Bait and Switch", "Brace", "Commander's Strike", "Commanding Presence", "Disarming Attack", "Distracting Strike",
             "Evasive Footwork", "Feinting Attack", "Goading Attack", "Grappling Strike", "Lunging Attack", "Maneuvering Attack",
             "Menacing Attack", "Parry", "Precision Attack", "Pushing Attack", "Quick Toss", "Rally", "Riposte", "Sweeping Attack",
             "Tactical Assessment", "Trip Attack"]
ARCANE_SHOTS = ["Banishing Arrow", "Beguiling Arrow", "Bursting Arrow", "Enfeebling Arrow", "Grasping Arrow", "Piercing Arrow", "Seeking Arrow", "Shadow Arrow"]
RUNES = opts("""
Cloud Rune
Fire Rune
Frost Rune
Stone Rune
Hill Rune|7
Storm Rune|7
""")
TOTEMS = ["Bear", "Eagle", "Elk", "Tiger", "Wolf"]
TERRAINS = ["Arctic", "Coast", "Desert", "Forest", "Grassland", "Mountain", "Swamp", "Underdark"]
FAVORED_ENEMIES = ["Aberrations", "Beasts", "Celestials", "Constructs", "Dragons", "Elementals", "Fey", "Fiends", "Giants",
                   "Monstrosities", "Oozes", "Plants", "Undead", "Two kinds of humanoid"]
DRAGONS = ["Black (acid)", "Blue (lightning)", "Brass (fire)", "Bronze (lightning)", "Copper (acid)", "Gold (fire)",
           "Green (poison)", "Red (fire)", "Silver (cold)", "White (cold)"]

def pick(id, label, level, count, options, **kw):
    c = {"id": id, "label": label, "level": level, "type": "pick", "count": count, "options": options}
    c.update(kw); return c
def expertise(level, count, extra=None):
    c = {"id": "expertise", "label": "Expertise", "level": level, "type": "expertise", "count": count,
         "hint": "Double your proficiency bonus for these. Pick from skills you're proficient in."}
    if extra: c["extra"] = extra
    return c
FAMILIAR = {"id": "familiar", "label": "Familiar", "level": 1, "type": "text", "optional": True, "hint": "Optional. The creature and its name."}

# ------------------------------------------------------------------ classes
CLASSES = []

CLASSES.append({
 "id": "artificer", "name": "Artificer", "hitDie": 8, "blurb": "Inventors who channel magic through tools, gadgets and infused gear.",
 "abilityProficiencies": ["CON", "INT"],
 "proficiencies": {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons"], "tools": ["Thieves' tools", "Tinker's tools"], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Arcana", "History", "Investigation", "Medicine", "Nature", "Perception", "Sleight of Hand"]},
                        {"id": "tool", "label": "Artisan's tools", "count": 1, "from": "list:artisanTools"}],
 "startingEquipment": eq(["A light crossbow and 20 bolts", "Thieves' tools", "A dungeoneer's pack"],
   [("Weapons", [ANY("Any two simple weapons", "Which two?")]), ("Armor", ["Studded leather armor", "Scale mail"])], "5d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Artificer Specialist",
 "features": feats("1 Magical Tinkering; 1 Spellcasting; 2 Infuse Item; 3 Artificer Specialist; 3 The Right Tool for the Job; 4 Ability Score Improvement; "
                   "6 Tool Expertise; 7 Flash of Genius; 8 Ability Score Improvement; 10 Magic Item Adept; 11 Spell-Storing Item; 12 Ability Score Improvement; "
                   "14 Magic Item Savant; 16 Ability Score Improvement; 18 Magic Item Master; 19 Ability Score Improvement; 20 Soul of Artifice"),
 "choices": [pick("infusions", "Infusions known", 2, {"2": 4, "6": 6, "10": 8, "14": 10, "18": 12}, INFUSIONS)],
 "subclasses": [
  sub("alchemist", "Alchemist", "TCE", "Experts at brewing elixirs that heal, harm and transform.",
      "3 Tool Proficiency; 3 Alchemist Spells; 3 Experimental Elixir; 5 Alchemical Savant; 9 Restorative Reagents; 15 Chemical Mastery"),
  sub("armorer", "Armorer", "TCE", "Artificers who rebuild their armor into a second skin of arcane machinery.",
      "3 Tools of the Trade; 3 Armorer Spells; 3 Arcane Armor; 3 Armor Model; 5 Extra Attack; 9 Armor Modifications; 15 Perfected Armor",
      [pick("model", "Armor model", 3, 1, ["Guardian", "Infiltrator"])]),
  sub("artillerist", "Artillerist", "TCE", "Specialists in explosive magic and conjured cannons.",
      "3 Tool Proficiency; 3 Artillerist Spells; 3 Eldritch Cannon; 5 Arcane Firearm; 9 Explosive Cannon; 15 Fortified Position"),
  sub("battle-smith", "Battle Smith", "TCE", "Protectors and medics who fight beside a loyal steel defender.",
      "3 Tool Proficiency; 3 Battle Smith Spells; 3 Battle Ready; 3 Steel Defender; 5 Extra Attack; 9 Arcane Jolt; 15 Improved Defender"),
 ]})

CLASSES.append({
 "id": "barbarian", "name": "Barbarian", "hitDie": 12, "blurb": "Fierce warriors who draw strength from a primal rage.",
 "abilityProficiencies": ["STR", "CON"],
 "proficiencies": {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Animal Handling", "Athletics", "Intimidation", "Nature", "Perception", "Survival"]}],
 "startingEquipment": eq(["An explorer's pack", "Four javelins"],
   [("Main weapon", ["A greataxe", ANY("Any martial melee weapon", "Which weapon?")]), ("Second weapon", ["Two handaxes", ANY("Any simple weapon", "Which weapon?")])], "2d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Primal Path",
 "features": feats("1 Rage; 1 Unarmored Defense; 2 Reckless Attack; 2 Danger Sense; 3 Primal Path; 4 Ability Score Improvement; 5 Extra Attack; 5 Fast Movement; "
                   "7 Feral Instinct; 8 Ability Score Improvement; 9 Brutal Critical (1 die); 11 Relentless Rage; 12 Ability Score Improvement; "
                   "13 Brutal Critical (2 dice); 15 Persistent Rage; 16 Ability Score Improvement; 17 Brutal Critical (3 dice); 18 Indomitable Might; "
                   "19 Ability Score Improvement; 20 Primal Champion"),
 "subclasses": [
  sub("ancestral-guardian", "Path of the Ancestral Guardian", "XGE", "Your rage calls the spirits of your ancestors to shield your allies.",
      "3 Ancestral Protectors; 6 Spirit Shield; 10 Consult the Spirits; 14 Vengeful Ancestors"),
  sub("battlerager", "Path of the Battlerager", "SCAG", "Spiked-armor brawlers who turn their whole body into a weapon.",
      "3 Battlerager Armor; 6 Reckless Abandon; 10 Battlerager Charge; 14 Spiked Retribution"),
  sub("beast", "Path of the Beast", "TCE", "A beast within reshapes your body when you rage.",
      "3 Form of the Beast; 6 Bestial Soul; 10 Infectious Fury; 14 Call the Hunt"),
  sub("berserker", "Path of the Berserker", "PHB", "Rage for its own sake, pushed into a frenzy that ignores pain.",
      "3 Frenzy; 6 Mindless Rage; 10 Intimidating Presence; 14 Retaliation"),
  sub("storm-herald", "Path of the Storm Herald", "XGE", "Your rage takes the shape of a storm that surrounds you.",
      "3 Storm Aura; 6 Storm Soul; 10 Shielding Storm; 14 Raging Storm",
      [pick("environment", "Storm environment", 3, 1, ["Desert", "Sea", "Tundra"])]),
  sub("totem-warrior", "Path of the Totem Warrior", "PHB", "A spirit animal guides and empowers your rage.",
      "3 Spirit Seeker; 3 Totem Spirit; 6 Aspect of the Beast; 10 Spirit Walker; 14 Totemic Attunement",
      [pick("totem", "Totem Spirit", 3, 1, TOTEMS), pick("aspect", "Aspect of the Beast", 6, 1, TOTEMS), pick("attunement", "Totemic Attunement", 14, 1, TOTEMS)]),
  sub("wild-magic", "Path of Wild Magic", "TCE", "Raw magic surges out of you whenever you rage.",
      "3 Magic Awareness; 3 Wild Surge; 6 Bolstering Magic; 10 Unstable Backlash; 14 Controlled Surge"),
  sub("zealot", "Path of the Zealot", "XGE", "A god's fury fuels your rage, and death itself waits on your work.",
      "3 Divine Fury; 3 Warrior of the Gods; 6 Fanatical Focus; 10 Zealous Presence; 14 Rage beyond Death"),
 ]})

CLASSES.append({
 "id": "bard", "name": "Bard", "hitDie": 8, "blurb": "Performers whose words and music carry real magic.",
 "abilityProficiencies": ["DEX", "CHA"],
 "proficiencies": {"armor": ["Light armor"], "weapons": ["Simple weapons", "Hand crossbows", "Longswords", "Rapiers", "Shortswords"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 3, "from": "list:skills"},
                        {"id": "instruments", "label": "Musical instruments", "count": 3, "from": "list:musicalInstruments"}],
 "startingEquipment": eq(["Leather armor", "A dagger"],
   [("Weapon", ["A rapier", "A longsword", ANY("Any simple weapon", "Which weapon?")]), ("Pack", ["A diplomat's pack", "An entertainer's pack"]),
    ("Instrument", ["A lute", ANY("Any other musical instrument", "Which instrument?")])], "5d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Bard College",
 "features": feats("1 Spellcasting; 1 Bardic Inspiration (d6); 2 Jack of All Trades; 2 Song of Rest (d6); 3 Bard College; 3 Expertise; 4 Ability Score Improvement; "
                   "5 Bardic Inspiration (d8); 5 Font of Inspiration; 6 Countercharm; 8 Ability Score Improvement; 9 Song of Rest (d8); "
                   "10 Bardic Inspiration (d10); 10 Expertise; 10 Magical Secrets; 12 Ability Score Improvement; 13 Song of Rest (d10); 14 Magical Secrets; "
                   "15 Bardic Inspiration (d12); 16 Ability Score Improvement; 17 Song of Rest (d12); 18 Magical Secrets; 19 Ability Score Improvement; 20 Superior Inspiration"),
 "choices": [expertise(3, {"3": 2, "10": 4})],
 "subclasses": [
  sub("creation", "College of Creation", "TCE", "Bards who sing the song that made the world, and make small pieces of it.",
      "3 Mote of Potential; 3 Performance of Creation; 6 Animating Performance; 14 Creative Crescendo"),
  sub("eloquence", "College of Eloquence", "MOT", "Masters of oratory whose words can't be ignored.",
      "3 Silver Tongue; 3 Unsettling Words; 6 Unfailing Inspiration; 6 Universal Speech; 14 Infectious Inspiration"),
  sub("glamour", "College of Glamour", "XGE", "Fey-touched performers who enthrall every audience.",
      "3 Mantle of Inspiration; 3 Enthralling Performance; 6 Mantle of Majesty; 14 Unbreakable Majesty"),
  sub("lore", "College of Lore", "PHB", "Collectors of knowledge who cut down foes with a well-placed word.",
      "3 Bonus Proficiencies; 3 Cutting Words; 6 Additional Magical Secrets; 14 Peerless Skill"),
  sub("spirits", "College of Spirits", "VRGR", "Storytellers who channel the tales of the dead.",
      "3 Guiding Whispers; 3 Spiritual Focus; 3 Tales from Beyond; 6 Spirit Session; 14 Mystical Connection"),
  sub("swords", "College of Swords", "XGE", "Blade-jugglers and duelists who make combat a show.",
      "3 Bonus Proficiencies; 3 Fighting Style; 3 Blade Flourish; 6 Extra Attack; 14 Master's Flourish",
      [pick("fighting-style", "Fighting Style", 3, 1, ["Dueling", "Two-Weapon Fighting"])]),
  sub("valor", "College of Valor", "PHB", "Skalds who inspire heroes and fight beside them.",
      "3 Bonus Proficiencies; 3 Combat Inspiration; 6 Extra Attack; 14 Battle Magic"),
  sub("whispers", "College of Whispers", "XGE", "Spies who trade in secrets and fear.",
      "3 Psychic Blades; 3 Words of Terror; 6 Mantle of Whispers; 14 Shadow Lore"),
 ]})

CLASSES.append({
 "id": "cleric", "name": "Cleric", "hitDie": 8, "blurb": "Priests who wield the power of their god.",
 "abilityProficiencies": ["WIS", "CHA"],
 "proficiencies": {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["History", "Insight", "Medicine", "Persuasion", "Religion"]}],
 "startingEquipment": eq(["A shield", "A holy symbol"],
   [("Weapon", ["A mace", "A warhammer (if proficient)"]), ("Armor", ["Scale mail", "Leather armor", "Chain mail (if proficient)"]),
    ("Ranged", ["A light crossbow and 20 bolts", ANY("Any simple weapon", "Which weapon?")]), ("Pack", ["A priest's pack", "An explorer's pack"])], "5d4 × 10 gp"),
 "subclassLevel": 1, "subclassLabel": "Divine Domain",
 "features": feats("1 Spellcasting; 1 Divine Domain; 2 Channel Divinity (1/rest); 2 Channel Divinity: Turn Undead; 4 Ability Score Improvement; "
                   "5 Destroy Undead (CR 1/2); 6 Channel Divinity (2/rest); 8 Ability Score Improvement; 8 Destroy Undead (CR 1); 10 Divine Intervention; "
                   "11 Destroy Undead (CR 2); 12 Ability Score Improvement; 14 Destroy Undead (CR 3); 16 Ability Score Improvement; 17 Destroy Undead (CR 4); "
                   "18 Channel Divinity (3/rest); 19 Ability Score Improvement; 20 Divine Intervention Improvement"),
 "subclasses": [
  sub("arcana", "Arcana Domain", "SCAG", "Priests of magic itself, who see the divine in the arcane.",
      "1 Domain Spells; 1 Arcane Initiate; 2 Channel Divinity: Arcane Abjuration; 6 Spell Breaker; 8 Potent Spellcasting; 17 Arcane Mastery"),
  sub("death", "Death Domain", "DMG", "Servants of the forces that end life.",
      "1 Domain Spells; 1 Bonus Proficiency; 1 Reaper; 2 Channel Divinity: Touch of Death; 6 Inescapable Destruction; 8 Divine Strike; 17 Improved Reaper"),
  sub("forge", "Forge Domain", "XGE", "Smith-priests of gods of craft and fire.",
      "1 Domain Spells; 1 Bonus Proficiencies; 1 Blessing of the Forge; 2 Channel Divinity: Artisan's Blessing; 6 Soul of the Forge; 8 Divine Strike; 17 Saint of Forge and Fire"),
  sub("grave", "Grave Domain", "XGE", "Keepers of the line between life and death.",
      "1 Domain Spells; 1 Circle of Mortality; 1 Eyes of the Grave; 2 Channel Divinity: Path to the Grave; 6 Sentinel at Death's Door; 8 Potent Spellcasting; 17 Keeper of Souls"),
  sub("knowledge", "Knowledge Domain", "PHB", "Seekers of learning and secrets.",
      "1 Domain Spells; 1 Blessings of Knowledge; 2 Channel Divinity: Knowledge of the Ages; 6 Channel Divinity: Read Thoughts; 8 Potent Spellcasting; 17 Visions of the Past"),
  sub("life", "Life Domain", "PHB", "Healers devoted to life in all its forms.",
      "1 Domain Spells; 1 Bonus Proficiency; 1 Disciple of Life; 2 Channel Divinity: Preserve Life; 6 Blessed Healer; 8 Divine Strike; 17 Supreme Healing"),
  sub("light", "Light Domain", "PHB", "Bearers of radiant fire against the dark.",
      "1 Domain Spells; 1 Bonus Cantrip; 1 Warding Flare; 2 Channel Divinity: Radiance of the Dawn; 6 Improved Flare; 8 Potent Spellcasting; 17 Corona of Light"),
  sub("nature", "Nature Domain", "PHB", "Priests of the wild places and the beasts in them.",
      "1 Domain Spells; 1 Acolyte of Nature; 1 Bonus Proficiency; 2 Channel Divinity: Charm Animals and Plants; 6 Dampen Elements; 8 Divine Strike; 17 Master of Nature"),
  sub("order", "Order Domain", "GGR", "Enforcers of law and rightful authority.",
      "1 Domain Spells; 1 Bonus Proficiencies; 1 Voice of Authority; 2 Channel Divinity: Order's Demand; 6 Embodiment of the Law; 8 Divine Strike; 17 Order's Wrath"),
  sub("peace", "Peace Domain", "TCE", "Peacemakers who bind allies together.",
      "1 Domain Spells; 1 Implement of Peace; 1 Emboldening Bond; 2 Channel Divinity: Balm of Peace; 6 Protective Bond; 8 Potent Spellcasting; 17 Expansive Bond"),
  sub("tempest", "Tempest Domain", "PHB", "Priests of storm, sea and sky.",
      "1 Domain Spells; 1 Bonus Proficiencies; 1 Wrath of the Storm; 2 Channel Divinity: Destructive Wrath; 6 Thunderbolt Strike; 8 Divine Strike; 17 Stormborn"),
  sub("trickery", "Trickery Domain", "PHB", "Servants of mischief and deception.",
      "1 Domain Spells; 1 Blessing of the Trickster; 2 Channel Divinity: Invoke Duplicity; 6 Channel Divinity: Cloak of Shadows; 8 Divine Strike; 17 Improved Duplicity"),
  sub("twilight", "Twilight Domain", "TCE", "Guardians of the boundary between light and dark.",
      "1 Domain Spells; 1 Bonus Proficiencies; 1 Eyes of Night; 1 Vigilant Blessing; 2 Channel Divinity: Twilight Sanctuary; 6 Steps of Night; 8 Divine Strike; 17 Twilight Shroud"),
  sub("war", "War Domain", "PHB", "Champions of gods of battle.",
      "1 Domain Spells; 1 Bonus Proficiencies; 1 War Priest; 2 Channel Divinity: Guided Strike; 6 Channel Divinity: War God's Blessing; 8 Divine Strike; 17 Avatar of Battle"),
 ]})

CLASSES.append({
 "id": "druid", "name": "Druid", "hitDie": 8, "blurb": "Keepers of the old faith who wield the power of nature and take the shapes of beasts.",
 "abilityProficiencies": ["INT", "WIS"],
 "proficiencies": {"armor": ["Light armor", "Medium armor", "Shields (non-metal)"],
                   "weapons": ["Clubs", "Daggers", "Darts", "Javelins", "Maces", "Quarterstaffs", "Scimitars", "Sickles", "Slings", "Spears"],
                   "tools": ["Herbalism kit"], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Arcana", "Animal Handling", "Insight", "Medicine", "Nature", "Perception", "Religion", "Survival"]}],
 "startingEquipment": eq(["Leather armor", "An explorer's pack", "A druidic focus"],
   [("Shield or weapon", ["A wooden shield", ANY("Any simple weapon", "Which weapon?")]), ("Melee weapon", ["A scimitar", ANY("Any simple melee weapon", "Which weapon?")])], "2d4 × 10 gp"),
 "subclassLevel": 2, "subclassLabel": "Druid Circle",
 "features": feats("1 Druidic; 1 Spellcasting; 2 Wild Shape; 2 Druid Circle; 4 Wild Shape Improvement; 4 Ability Score Improvement; 8 Wild Shape Improvement; "
                   "8 Ability Score Improvement; 12 Ability Score Improvement; 16 Ability Score Improvement; 18 Timeless Body; 18 Beast Spells; "
                   "19 Ability Score Improvement; 20 Archdruid"),
 "choices": [FAMILIAR],
 "subclasses": [
  sub("dreams", "Circle of Dreams", "XGE", "Druids tied to the Feywild who heal and guide.",
      "2 Balm of the Summer Court; 6 Hearth of Moonlight and Shadow; 10 Hidden Paths; 14 Walker in Dreams"),
  sub("land", "Circle of the Land", "PHB", "Mystics who draw magic from the land they were initiated in.",
      "2 Bonus Cantrip; 2 Natural Recovery; 3 Circle Spells; 6 Land's Stride; 10 Nature's Ward; 14 Nature's Sanctuary",
      [pick("land", "Circle land", 2, 1, TERRAINS)]),
  sub("moon", "Circle of the Moon", "PHB", "Shapeshifters who take on ever more dangerous forms.",
      "2 Combat Wild Shape; 2 Circle Forms; 6 Primal Strike; 10 Elemental Wild Shape; 14 Thousand Forms"),
  sub("shepherd", "Circle of the Shepherd", "XGE", "Protectors of beasts and fey who call on spirits for aid.",
      "2 Speech of the Woods; 2 Spirit Totem; 6 Mighty Summoner; 10 Guardian Spirit; 14 Faithful Summons"),
  sub("spores", "Circle of Spores", "GGR", "Druids who find beauty in decay and command fungal growth.",
      "2 Circle Spells; 2 Halo of Spores; 2 Symbiotic Entity; 6 Fungal Infestation; 10 Spreading Spores; 14 Fungal Body"),
  sub("stars", "Circle of Stars", "TCE", "Star-readers who draw power from the constellations.",
      "2 Star Map; 2 Starry Form; 6 Cosmic Omen; 10 Twinkling Constellations; 14 Full of Stars"),
  sub("wildfire", "Circle of Wildfire", "TCE", "Druids of fire's destruction and renewal, bonded to a wildfire spirit.",
      "2 Circle Spells; 2 Summon Wildfire Spirit; 6 Enhanced Bond; 10 Cauterizing Flames; 14 Blazing Revival"),
 ]})

CLASSES.append({
 "id": "fighter", "name": "Fighter", "hitDie": 10, "blurb": "Masters of weapons and armor, trained for every kind of fight.",
 "abilityProficiencies": ["STR", "CON"],
 "proficiencies": {"armor": ["All armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Acrobatics", "Animal Handling", "Athletics", "History", "Insight", "Intimidation", "Perception", "Survival"]}],
 "startingEquipment": eq([],
   [("Armor", ["Chain mail", "Leather armor, a longbow and 20 arrows"]),
    ("Weapons", [ANY("A martial weapon and a shield", "Which weapon?"), ANY("Two martial weapons", "Which two?")]),
    ("Ranged", ["A light crossbow and 20 bolts", "Two handaxes"]), ("Pack", ["A dungeoneer's pack", "An explorer's pack"])], "5d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Martial Archetype",
 "features": feats("1 Fighting Style; 1 Second Wind; 2 Action Surge (one use); 3 Martial Archetype; 4 Ability Score Improvement; 5 Extra Attack; "
                   "6 Ability Score Improvement; 8 Ability Score Improvement; 9 Indomitable (one use); 11 Extra Attack (2); 12 Ability Score Improvement; "
                   "13 Indomitable (two uses); 14 Ability Score Improvement; 16 Ability Score Improvement; 17 Action Surge (two uses); "
                   "17 Indomitable (three uses); 19 Ability Score Improvement; 20 Extra Attack (3)"),
 "choices": [pick("fighting-style", "Fighting Style", 1, 1, FS_FIGHTER)],
 "subclasses": [
  sub("arcane-archer", "Arcane Archer", "XGE", "Archers who weave magic into every arrow.",
      "3 Arcane Archer Lore; 3 Arcane Shot; 7 Magic Arrow; 7 Curving Shot; 15 Ever-Ready Shot",
      [pick("arcane-shots", "Arcane Shot options", 3, {"3": 2, "7": 3, "10": 4, "15": 5, "18": 6}, ARCANE_SHOTS)]),
  sub("banneret", "Banneret (Purple Dragon Knight)", "SCAG", "Knights who lead from the front and rally their allies.",
      "3 Rallying Cry; 7 Royal Envoy; 10 Inspiring Surge; 15 Bulwark"),
  sub("battle-master", "Battle Master", "PHB", "Tacticians who turn combat into an art of maneuvers.",
      "3 Combat Superiority; 3 Student of War; 7 Know Your Enemy; 10 Improved Combat Superiority; 15 Relentless; 18 Improved Combat Superiority (d12)",
      [pick("maneuvers", "Maneuvers", 3, {"3": 3, "7": 5, "10": 7, "15": 9}, MANEUVERS)]),
  sub("cavalier", "Cavalier", "XGE", "Mounted warriors who protect their allies and lock down foes.",
      "3 Bonus Proficiency; 3 Born to the Saddle; 3 Unwavering Mark; 7 Warding Maneuver; 10 Hold the Line; 15 Ferocious Charger; 18 Vigilant Defender"),
  sub("champion", "Champion", "PHB", "Raw physical excellence honed to deadly precision.",
      "3 Improved Critical; 7 Remarkable Athlete; 10 Additional Fighting Style; 15 Superior Critical; 18 Survivor",
      [pick("fighting-style-2", "Additional Fighting Style", 10, 1, FS_FIGHTER, notSameAs="c-fighting-style")]),
  sub("echo-knight", "Echo Knight", "EGW", "Fighters who summon echoes of themselves from other timelines.",
      "3 Manifest Echo; 3 Unleash Incarnation; 7 Echo Avatar; 10 Shadow Martyr; 15 Reclaim Potential; 18 Legion of One"),
  sub("eldritch-knight", "Eldritch Knight", "PHB", "Warriors who blend martial skill with wizard magic.",
      "3 Spellcasting; 3 Weapon Bond; 7 War Magic; 10 Eldritch Strike; 15 Arcane Charge; 18 Improved War Magic"),
  sub("psi-warrior", "Psi Warrior", "TCE", "Fighters who back every blow with psionic force.",
      "3 Psionic Power; 7 Telekinetic Adept; 10 Guarded Mind; 15 Bulwark of Force; 18 Telekinetic Master"),
  sub("rune-knight", "Rune Knight", "TCE", "Warriors who wield the rune magic of giants.",
      "3 Bonus Proficiencies; 3 Rune Carver; 3 Giant's Might; 7 Runic Shield; 10 Great Stature; 15 Master of Runes; 18 Runic Juggernaut",
      [pick("runes", "Runes", 3, {"3": 2, "7": 3, "10": 4, "15": 5}, RUNES)]),
  sub("samurai", "Samurai", "XGE", "Indomitable fighters driven by an unbreakable spirit.",
      "3 Bonus Proficiency; 3 Fighting Spirit; 7 Elegant Courtier; 10 Tireless Spirit; 15 Rapid Strike; 18 Strength before Death"),
 ]})

CLASSES.append({
 "id": "monk", "name": "Monk", "hitDie": 8, "blurb": "Martial artists who channel ki through disciplined body and mind.",
 "abilityProficiencies": ["STR", "DEX"],
 "proficiencies": {"armor": [], "weapons": ["Simple weapons", "Shortswords"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Acrobatics", "Athletics", "History", "Insight", "Religion", "Stealth"]},
                        {"id": "tool", "label": "Artisan's tool or musical instrument", "count": 1, "from": "list:artisanOrInstrument"}],
 "startingEquipment": eq(["10 darts"],
   [("Weapon", ["A shortsword", ANY("Any simple weapon", "Which weapon?")]), ("Pack", ["A dungeoneer's pack", "An explorer's pack"])], "5d4 gp"),
 "subclassLevel": 3, "subclassLabel": "Monastic Tradition",
 "features": feats("1 Unarmored Defense; 1 Martial Arts; 2 Ki; 2 Unarmored Movement; 3 Monastic Tradition; 3 Deflect Missiles; 4 Ability Score Improvement; "
                   "4 Slow Fall; 5 Extra Attack; 5 Stunning Strike; 6 Ki-Empowered Strikes; 7 Evasion; 7 Stillness of Mind; 8 Ability Score Improvement; "
                   "9 Unarmored Movement Improvement; 10 Purity of Body; 12 Ability Score Improvement; 13 Tongue of the Sun and Moon; 14 Diamond Soul; "
                   "15 Timeless Body; 16 Ability Score Improvement; 18 Empty Body; 19 Ability Score Improvement; 20 Perfect Self"),
 "subclasses": [
  sub("ascendant-dragon", "Way of the Ascendant Dragon", "FTD", "Monks who emulate the might of dragons.",
      "3 Draconic Disciple; 3 Breath of the Dragon; 6 Wings Unfurled; 11 Aspect of the Wyrm; 17 Ascendant Aspect"),
  sub("astral-self", "Way of the Astral Self", "TCE", "Monks who manifest their true astral form.",
      "3 Arms of the Astral Self; 6 Visage of the Astral Self; 11 Body of the Astral Self; 17 Awakened Astral Self"),
  sub("drunken-master", "Way of the Drunken Master", "XGE", "Unpredictable fighters who sway like a drunk.",
      "3 Bonus Proficiencies; 3 Drunken Technique; 6 Tipsy Sway; 11 Drunkard's Luck; 17 Intoxicated Frenzy"),
  sub("four-elements", "Way of the Four Elements", "PHB", "Monks who bend the elements with ki.",
      "3 Disciple of the Elements; 6 Elemental Discipline; 11 Elemental Discipline; 17 Elemental Discipline"),
  sub("kensei", "Way of the Kensei", "XGE", "Monks who make chosen weapons extensions of themselves.",
      "3 Path of the Kensei; 6 One with the Blade; 11 Sharpen the Blade; 17 Unerring Accuracy"),
  sub("long-death", "Way of the Long Death", "SCAG", "Monks obsessed with the meaning and mechanics of dying.",
      "3 Touch of Death; 6 Hour of Reaping; 11 Mastery of Death; 17 Touch of the Long Death"),
  sub("mercy", "Way of Mercy", "TCE", "Masked healers who can also end a life with a touch.",
      "3 Implements of Mercy; 3 Hand of Healing; 3 Hand of Harm; 6 Physician's Touch; 11 Flurry of Healing and Harm; 17 Hand of Ultimate Mercy"),
  sub("open-hand", "Way of the Open Hand", "PHB", "Masters of unarmed combat.",
      "3 Open Hand Technique; 6 Wholeness of Body; 11 Tranquility; 17 Quivering Palm"),
  sub("shadow", "Way of Shadow", "PHB", "Ninja-like monks of stealth and darkness.",
      "3 Shadow Arts; 6 Shadow Step; 11 Cloak of Shadows; 17 Opportunist"),
  sub("sun-soul", "Way of the Sun Soul", "XGE", "Monks who hurl bolts of radiant life force.",
      "3 Radiant Sun Bolt; 6 Searing Arc Strike; 11 Searing Sunburst; 17 Sun Shield"),
 ]})

CLASSES.append({
 "id": "paladin", "name": "Paladin", "hitDie": 10, "blurb": "Holy warriors bound by a sacred oath.",
 "abilityProficiencies": ["WIS", "CHA"],
 "proficiencies": {"armor": ["All armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Athletics", "Insight", "Intimidation", "Medicine", "Persuasion", "Religion"]}],
 "startingEquipment": eq(["Chain mail", "A holy symbol"],
   [("Weapons", [ANY("A martial weapon and a shield", "Which weapon?"), ANY("Two martial weapons", "Which two?")]),
    ("Second weapon", ["Five javelins", ANY("Any simple melee weapon", "Which weapon?")]), ("Pack", ["A priest's pack", "An explorer's pack"])], "5d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Sacred Oath",
 "features": feats("1 Divine Sense; 1 Lay on Hands; 2 Fighting Style; 2 Spellcasting; 2 Divine Smite; 3 Divine Health; 3 Sacred Oath; 4 Ability Score Improvement; "
                   "5 Extra Attack; 6 Aura of Protection; 8 Ability Score Improvement; 10 Aura of Courage; 11 Improved Divine Smite; 12 Ability Score Improvement; "
                   "14 Cleansing Touch; 16 Ability Score Improvement; 18 Aura Improvements; 19 Ability Score Improvement"),
 "choices": [pick("fighting-style", "Fighting Style", 2, 1, FS_PALADIN)],
 "subclasses": [
  sub("ancients", "Oath of the Ancients", "PHB", "Protectors of light, life and joy against the dark.",
      "3 Oath Spells; 3 Channel Divinity: Nature's Wrath; 3 Channel Divinity: Turn the Faithless; 7 Aura of Warding; 15 Undying Sentinel; 20 Elder Champion"),
  sub("conquest", "Oath of Conquest", "XGE", "Paladins who crush chaos under an iron rule.",
      "3 Oath Spells; 3 Channel Divinity: Conquering Presence; 3 Channel Divinity: Guided Strike; 7 Aura of Conquest; 15 Scornful Rebuke; 20 Invincible Conqueror"),
  sub("crown", "Oath of the Crown", "SCAG", "Sworn servants of civilization and the law.",
      "3 Oath Spells; 3 Channel Divinity: Champion Challenge; 3 Channel Divinity: Turn the Tide; 7 Divine Allegiance; 15 Unyielding Spirit; 20 Exalted Champion"),
  sub("devotion", "Oath of Devotion", "PHB", "The classic knight in shining armor.",
      "3 Oath Spells; 3 Channel Divinity: Sacred Weapon; 3 Channel Divinity: Turn the Unholy; 7 Aura of Devotion; 15 Purity of Spirit; 20 Holy Nimbus"),
  sub("glory", "Oath of Glory", "MOT", "Heroes destined for legendary deeds.",
      "3 Oath Spells; 3 Channel Divinity: Peerless Athlete; 3 Channel Divinity: Inspiring Smite; 7 Aura of Alacrity; 15 Glorious Defense; 20 Living Legend"),
  sub("oathbreaker", "Oathbreaker", "DMG", "Paladins who broke their vows to serve darker ambitions.",
      "3 Oath Spells; 3 Channel Divinity: Control Undead; 3 Channel Divinity: Dreadful Aspect; 7 Aura of Hate; 15 Supernatural Resistance; 20 Dread Lord"),
  sub("redemption", "Oath of Redemption", "XGE", "Paladins who believe anyone can be saved.",
      "3 Oath Spells; 3 Channel Divinity: Emissary of Peace; 3 Channel Divinity: Rebuke the Violent; 7 Aura of the Guardian; 15 Protective Spirit; 20 Emissary of Redemption"),
  sub("vengeance", "Oath of Vengeance", "PHB", "Avengers who punish the wicked at any cost.",
      "3 Oath Spells; 3 Channel Divinity: Abjure Enemy; 3 Channel Divinity: Vow of Enmity; 7 Relentless Avenger; 15 Soul of Vengeance; 20 Avenging Angel"),
  sub("watchers", "Oath of the Watchers", "TCE", "Guardians against threats from beyond the world.",
      "3 Oath Spells; 3 Channel Divinity: Watcher's Will; 3 Channel Divinity: Abjure the Extraplanar; 7 Aura of the Sentinel; 15 Vigilant Rebuke; 20 Mortal Bulwark"),
 ]})

CLASSES.append({
 "id": "ranger", "name": "Ranger", "hitDie": 10, "blurb": "Hunters and trackers of the wild frontier.",
 "abilityProficiencies": ["STR", "DEX"],
 "proficiencies": {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 3, "from": ["Animal Handling", "Athletics", "Insight", "Investigation", "Nature", "Perception", "Stealth", "Survival"]}],
 "startingEquipment": eq(["A longbow and a quiver of 20 arrows"],
   [("Armor", ["Scale mail", "Leather armor"]), ("Weapons", ["Two shortswords", ANY("Two simple melee weapons", "Which two?")]),
    ("Pack", ["A dungeoneer's pack", "An explorer's pack"])], "5d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Ranger Archetype",
 "features": feats("1 Favored Enemy; 1 Natural Explorer; 2 Fighting Style; 2 Spellcasting; 3 Ranger Archetype; 3 Primeval Awareness; 4 Ability Score Improvement; "
                   "5 Extra Attack; 6 Favored Enemy and Natural Explorer improvements; 8 Ability Score Improvement; 8 Land's Stride; "
                   "10 Natural Explorer improvement; 10 Hide in Plain Sight; 12 Ability Score Improvement; 14 Favored Enemy improvement; 14 Vanish; "
                   "16 Ability Score Improvement; 18 Feral Senses; 19 Ability Score Improvement; 20 Foe Slayer"),
 "choices": [pick("favored-enemy", "Favored Enemy", 1, {"1": 1, "6": 2, "14": 3}, FAVORED_ENEMIES),
             pick("natural-explorer", "Favored terrain (Natural Explorer)", 1, {"1": 1, "6": 2, "10": 3}, TERRAINS),
             pick("fighting-style", "Fighting Style", 2, 1, FS_RANGER), FAMILIAR],
 "subclasses": [
  sub("beast-master", "Beast Master", "PHB", "Rangers bonded with an animal companion.",
      "3 Ranger's Companion; 7 Exceptional Training; 11 Bestial Fury; 15 Share Spells"),
  sub("drakewarden", "Drakewarden", "FTD", "Rangers bonded with a growing drake.",
      "3 Draconic Gift; 3 Drake Companion; 7 Bond of Fang and Scale; 11 Drake's Breath; 15 Perfected Bond"),
  sub("fey-wanderer", "Fey Wanderer", "TCE", "Rangers touched by the mirth and menace of the Feywild.",
      "3 Fey Wanderer Magic; 3 Dreadful Strikes; 3 Otherworldly Glamour; 7 Beguiling Twist; 11 Fey Reinforcements; 15 Misty Wanderer"),
  sub("gloom-stalker", "Gloom Stalker", "XGE", "Hunters at home in the deepest dark.",
      "3 Gloom Stalker Magic; 3 Dread Ambusher; 3 Umbral Sight; 7 Iron Mind; 11 Stalker's Flurry; 15 Shadowy Dodge"),
  sub("horizon-walker", "Horizon Walker", "XGE", "Guardians against threats that slip between the planes.",
      "3 Horizon Walker Magic; 3 Detect Portal; 3 Planar Warrior; 7 Ethereal Step; 11 Distant Strike; 15 Spectral Defense"),
  sub("hunter", "Hunter", "PHB", "Rangers who hunt the monsters that threaten civilization.",
      "3 Hunter's Prey; 7 Defensive Tactics; 11 Multiattack; 15 Superior Hunter's Defense",
      [pick("prey", "Hunter's Prey", 3, 1, ["Colossus Slayer", "Giant Killer", "Horde Breaker"]),
       pick("tactics", "Defensive Tactics", 7, 1, ["Escape the Horde", "Multiattack Defense", "Steel Will"]),
       pick("multiattack", "Multiattack", 11, 1, ["Volley", "Whirlwind Attack"]),
       pick("defense", "Superior Hunter's Defense", 15, 1, ["Evasion", "Stand Against the Tide", "Uncanny Dodge"])]),
  sub("monster-slayer", "Monster Slayer", "XGE", "Hunters of vampires, dragons and worse.",
      "3 Monster Slayer Magic; 3 Hunter's Sense; 3 Slayer's Prey; 7 Supernatural Defense; 11 Magic-User's Nemesis; 15 Slayer's Counter"),
  sub("swarmkeeper", "Swarmkeeper", "TCE", "Rangers who travel with a swarm of nature spirits.",
      "3 Gathered Swarm; 3 Swarmkeeper Magic; 7 Writhing Tide; 11 Mighty Swarm; 15 Swarming Dispersal"),
 ]})

CLASSES.append({
 "id": "rogue", "name": "Rogue", "hitDie": 8, "blurb": "Skilled tricksters who rely on stealth, precision and nerve.",
 "abilityProficiencies": ["DEX", "INT"],
 "proficiencies": {"armor": ["Light armor"], "weapons": ["Simple weapons", "Hand crossbows", "Longswords", "Rapiers", "Shortswords"], "tools": ["Thieves' tools"], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 4, "from": ["Acrobatics", "Athletics", "Deception", "Insight", "Intimidation", "Investigation",
                                                                              "Perception", "Performance", "Persuasion", "Sleight of Hand", "Stealth"]}],
 "startingEquipment": eq(["Leather armor", "Two daggers", "Thieves' tools"],
   [("Weapon", ["A rapier", "A shortsword"]), ("Second weapon", ["A shortbow and a quiver of 20 arrows", "A shortsword"]),
    ("Pack", ["A burglar's pack", "A dungeoneer's pack", "An explorer's pack"])], "4d4 × 10 gp"),
 "subclassLevel": 3, "subclassLabel": "Roguish Archetype",
 "features": feats("1 Expertise; 1 Sneak Attack; 1 Thieves' Cant; 2 Cunning Action; 3 Roguish Archetype; 4 Ability Score Improvement; 5 Uncanny Dodge; "
                   "6 Expertise; 7 Evasion; 8 Ability Score Improvement; 10 Ability Score Improvement; 11 Reliable Talent; 12 Ability Score Improvement; "
                   "14 Blindsense; 15 Slippery Mind; 16 Ability Score Improvement; 18 Elusive; 19 Ability Score Improvement; 20 Stroke of Luck"),
 "choices": [expertise(1, {"1": 2, "6": 4}, ["Thieves' tools"])],
 "subclasses": [
  sub("arcane-trickster", "Arcane Trickster", "PHB", "Rogues who add illusion and enchantment to their tricks.",
      "3 Spellcasting; 3 Mage Hand Legerdemain; 9 Magical Ambush; 13 Versatile Trickster; 17 Spell Thief"),
  sub("assassin", "Assassin", "PHB", "Masters of disguise, poison and the killing blow.",
      "3 Bonus Proficiencies; 3 Assassinate; 9 Infiltration Expertise; 13 Impostor; 17 Death Strike"),
  sub("inquisitive", "Inquisitive", "XGE", "Investigators who root out secrets and lies.",
      "3 Ear for Deceit; 3 Eye for Detail; 3 Insightful Fighting; 9 Steady Eye; 13 Unerring Eye; 17 Eye for Weakness"),
  sub("mastermind", "Mastermind", "XGE", "Schemers who pull strings from the shadows.",
      "3 Master of Intrigue; 3 Master of Tactics; 9 Insightful Manipulator; 13 Misdirection; 17 Soul of Deceit"),
  sub("phantom", "Phantom", "TCE", "Rogues who walk the line between life and death.",
      "3 Whispers of the Dead; 3 Wails from the Grave; 9 Tokens of the Departed; 13 Ghost Walk; 17 Death's Friend"),
  sub("scout", "Scout", "XGE", "Skirmishers and wilderness experts.",
      "3 Skirmisher; 3 Survivalist; 9 Superior Mobility; 13 Ambush Master; 17 Sudden Strike"),
  sub("soulknife", "Soulknife", "TCE", "Rogues who strike with blades of psychic energy.",
      "3 Psionic Power; 3 Psychic Blades; 9 Soul Blades; 13 Psychic Veil; 17 Rend Mind"),
  sub("swashbuckler", "Swashbuckler", "XGE", "Charming duelists with fancy footwork.",
      "3 Fancy Footwork; 3 Rakish Audacity; 9 Panache; 13 Elegant Maneuver; 17 Master Duelist"),
  sub("thief", "Thief", "PHB", "Burglars, treasure hunters and second-story experts.",
      "3 Fast Hands; 3 Second-Story Work; 9 Supreme Sneak; 13 Use Magic Device; 17 Thief's Reflexes"),
 ]})

CLASSES.append({
 "id": "sorcerer", "name": "Sorcerer", "hitDie": 6, "blurb": "Spellcasters with magic in their blood.",
 "abilityProficiencies": ["CON", "CHA"],
 "proficiencies": {"armor": [], "weapons": ["Daggers", "Darts", "Slings", "Quarterstaffs", "Light crossbows"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Arcana", "Deception", "Insight", "Intimidation", "Persuasion", "Religion"]}],
 "startingEquipment": eq(["Two daggers"],
   [("Weapon", ["A light crossbow and 20 bolts", ANY("Any simple weapon", "Which weapon?")]), ("Focus", ["A component pouch", "An arcane focus"]),
    ("Pack", ["A dungeoneer's pack", "An explorer's pack"])], "3d4 × 10 gp"),
 "subclassLevel": 1, "subclassLabel": "Sorcerous Origin",
 "features": feats("1 Spellcasting; 1 Sorcerous Origin; 2 Font of Magic; 3 Metamagic; 4 Ability Score Improvement; 8 Ability Score Improvement; 10 Metamagic; "
                   "12 Ability Score Improvement; 16 Ability Score Improvement; 17 Metamagic; 19 Ability Score Improvement; 20 Sorcerous Restoration"),
 "choices": [pick("metamagic", "Metamagic", 3, {"3": 2, "10": 3, "17": 4}, METAMAGIC)],
 "subclasses": [
  sub("aberrant-mind", "Aberrant Mind", "TCE", "Psionic power seeded by something from beyond.",
      "1 Psionic Spells; 1 Telepathic Speech; 6 Psionic Sorcery; 6 Psychic Defenses; 14 Revelation in Flesh; 18 Warping Implosion"),
  sub("clockwork-soul", "Clockwork Soul", "TCE", "Magic of perfect order from the plane of Mechanus.",
      "1 Clockwork Magic; 1 Restore Balance; 6 Bastion of Law; 14 Trance of Order; 18 Clockwork Cavalcade"),
  sub("divine-soul", "Divine Soul", "XGE", "A spark of the divine in your bloodline.",
      "1 Divine Magic; 1 Favored by the Gods; 6 Empowered Healing; 14 Otherworldly Wings; 18 Unearthly Recovery",
      [pick("affinity", "Divine affinity", 1, 1, ["Good", "Evil", "Law", "Chaos", "Neutrality"])]),
  sub("draconic-bloodline", "Draconic Bloodline", "PHB", "Dragon blood runs in your veins.",
      "1 Dragon Ancestor; 1 Draconic Resilience; 6 Elemental Affinity; 14 Dragon Wings; 18 Draconic Presence",
      [pick("ancestor", "Dragon Ancestor", 1, 1, DRAGONS)]),
  sub("lunar-sorcery", "Lunar Sorcery", "DSotDQ", "Magic drawn from the phases of the moons.",
      "1 Lunar Embodiment; 1 Moon Fire; 6 Lunar Boons; 6 Waxing and Waning; 14 Lunar Empowerment; 18 Lunar Phenomenon",
      [pick("phase", "Starting lunar phase", 1, 1, ["Full Moon", "New Moon", "Crescent Moon"])]),
  sub("shadow-magic", "Shadow Magic", "XGE", "Power drawn from the Shadowfell.",
      "1 Eyes of the Dark; 1 Strength of the Grave; 3 Hound of Ill Omen; 14 Shadow Walk; 18 Umbral Form"),
  sub("storm-sorcery", "Storm Sorcery", "XGE", "The fury of the storm lives inside you.",
      "1 Wind Speaker; 1 Tempestuous Magic; 6 Heart of the Storm; 6 Storm Guide; 14 Storm's Fury; 18 Wind Soul"),
  sub("wild-magic", "Wild Magic", "PHB", "Chaotic magic that surges unpredictably.",
      "1 Wild Magic Surge; 1 Tides of Chaos; 6 Bend Luck; 14 Controlled Chaos; 18 Spell Bombardment"),
 ]})

CLASSES.append({
 "id": "warlock", "name": "Warlock", "hitDie": 8, "blurb": "Seekers of forbidden power granted by an otherworldly patron.",
 "abilityProficiencies": ["WIS", "CHA"],
 "proficiencies": {"armor": ["Light armor"], "weapons": ["Simple weapons"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Arcana", "Deception", "History", "Intimidation", "Investigation", "Nature", "Religion"]}],
 "startingEquipment": eq(["Leather armor", "Two daggers"],
   [("Weapon", ["A light crossbow and 20 bolts", ANY("Any simple weapon", "Which weapon?")]), ("Focus", ["A component pouch", "An arcane focus"]),
    ("Pack", ["A scholar's pack", "A dungeoneer's pack"]), ("Extra weapon", [ANY("Any simple weapon", "Which weapon?")])], "4d4 × 10 gp"),
 "subclassLevel": 1, "subclassLabel": "Otherworldly Patron",
 "features": feats("1 Otherworldly Patron; 1 Pact Magic; 2 Eldritch Invocations; 3 Pact Boon; 4 Ability Score Improvement; 8 Ability Score Improvement; "
                   "11 Mystic Arcanum (6th level); 12 Ability Score Improvement; 13 Mystic Arcanum (7th level); 15 Mystic Arcanum (8th level); "
                   "16 Ability Score Improvement; 17 Mystic Arcanum (9th level); 19 Ability Score Improvement; 20 Eldritch Master"),
 "choices": [pick("pact", "Pact Boon", 3, 1, PACTS),
             pick("invocations", "Eldritch Invocations", 2, {"2": 2, "5": 3, "7": 4, "9": 5, "12": 6, "15": 7, "18": 8}, INVOCATIONS)],
 "subclasses": [
  sub("archfey", "The Archfey", "PHB", "A pact with a lord or lady of the fey.",
      "1 Expanded Spell List; 1 Fey Presence; 6 Misty Escape; 10 Beguiling Defenses; 14 Dark Delirium"),
  sub("celestial", "The Celestial", "XGE", "A pact with a being of the Upper Planes.",
      "1 Expanded Spell List; 1 Bonus Cantrips; 1 Healing Light; 6 Radiant Soul; 10 Celestial Resilience; 14 Searing Vengeance"),
  sub("fathomless", "The Fathomless", "TCE", "A pact with an entity of the ocean depths.",
      "1 Expanded Spell List; 1 Tentacle of the Deeps; 1 Gift of the Sea; 6 Oceanic Soul; 6 Guardian Coil; 10 Grasping Tentacles; 14 Fathomless Plunge"),
  sub("fiend", "The Fiend", "PHB", "A pact with a being of the Lower Planes.",
      "1 Expanded Spell List; 1 Dark One's Blessing; 6 Dark One's Own Luck; 10 Fiendish Resilience; 14 Hurl Through Hell"),
  sub("genie", "The Genie", "TCE", "A pact with a noble genie.",
      "1 Expanded Spell List; 1 Genie's Vessel; 6 Elemental Gift; 10 Sanctuary Vessel; 14 Limited Wish",
      [pick("kind", "Genie kind", 1, 1, ["Dao (earth)", "Djinni (air)", "Efreeti (fire)", "Marid (water)"])]),
  sub("great-old-one", "The Great Old One", "PHB", "A pact with an alien entity beyond understanding.",
      "1 Expanded Spell List; 1 Awakened Mind; 6 Entropic Ward; 10 Thought Shield; 14 Create Thrall"),
  sub("hexblade", "The Hexblade", "XGE", "A pact with a sentient weapon from the Shadowfell.",
      "1 Expanded Spell List; 1 Hexblade's Curse; 1 Hex Warrior; 6 Accursed Specter; 10 Armor of Hexes; 14 Master of Hexes"),
  sub("undead", "The Undead", "VRGR", "A pact with a deathless being.",
      "1 Expanded Spell List; 1 Form of Dread; 6 Grave Touched; 10 Necrotic Husk; 14 Spirit Projection"),
  sub("undying", "The Undying", "SCAG", "A pact with a being that has cheated death.",
      "1 Expanded Spell List; 1 Among the Dead; 6 Defy Death; 10 Undying Nature; 14 Indestructible Life"),
 ]})

CLASSES.append({
 "id": "wizard", "name": "Wizard", "hitDie": 6, "blurb": "Scholars of the arcane who learn magic from study and spellbooks.",
 "abilityProficiencies": ["INT", "WIS"],
 "proficiencies": {"armor": [], "weapons": ["Daggers", "Darts", "Slings", "Quarterstaffs", "Light crossbows"], "tools": [], "skills": []},
 "proficiencyChoices": [{"id": "skills", "label": "Skills", "count": 2, "from": ["Arcana", "History", "Insight", "Investigation", "Medicine", "Religion"]}],
 "startingEquipment": eq(["A spellbook"],
   [("Weapon", ["A quarterstaff", "A dagger"]), ("Focus", ["A component pouch", "An arcane focus"]), ("Pack", ["A scholar's pack", "An explorer's pack"])], "4d4 × 10 gp"),
 "subclassLevel": 2, "subclassLabel": "Arcane Tradition",
 "features": feats("1 Spellcasting; 1 Arcane Recovery; 2 Arcane Tradition; 4 Ability Score Improvement; 8 Ability Score Improvement; 12 Ability Score Improvement; "
                   "16 Ability Score Improvement; 18 Spell Mastery; 19 Ability Score Improvement; 20 Signature Spells"),
 "subclasses": [
  sub("abjuration", "School of Abjuration", "PHB", "Masters of protective and banishing magic.",
      "2 Abjuration Savant; 2 Arcane Ward; 6 Projected Ward; 10 Improved Abjuration; 14 Spell Resistance"),
  sub("bladesinging", "Bladesinging", "TCE", "Wizards who fight with sword and spell in a graceful dance.",
      "2 Training in War and Song; 2 Bladesong; 6 Extra Attack; 10 Song of Defense; 14 Song of Victory"),
  sub("chronurgy", "Chronurgy Magic", "EGW", "Wizards who bend the flow of time.",
      "2 Chronal Shift; 2 Temporal Awareness; 6 Momentary Stasis; 10 Arcane Abeyance; 14 Convergent Future"),
  sub("conjuration", "School of Conjuration", "PHB", "Wizards who summon creatures and objects from elsewhere.",
      "2 Conjuration Savant; 2 Minor Conjuration; 6 Benign Transposition; 10 Focused Conjuration; 14 Durable Summons"),
  sub("divination", "School of Divination", "PHB", "Seers who glimpse the future.",
      "2 Divination Savant; 2 Portent; 6 Expert Divination; 10 The Third Eye; 14 Greater Portent"),
  sub("enchantment", "School of Enchantment", "PHB", "Wizards who bend minds and hearts.",
      "2 Enchantment Savant; 2 Hypnotic Gaze; 6 Instinctive Charm; 10 Split Enchantment; 14 Alter Memories"),
  sub("evocation", "School of Evocation", "PHB", "Masters of raw elemental force.",
      "2 Evocation Savant; 2 Sculpt Spells; 6 Potent Cantrip; 10 Empowered Evocation; 14 Overchannel"),
  sub("graviturgy", "Graviturgy Magic", "EGW", "Wizards who manipulate gravity.",
      "2 Adjust Density; 6 Gravity Well; 10 Violent Attraction; 14 Event Horizon"),
  sub("illusion", "School of Illusion", "PHB", "Masters of deception and false images.",
      "2 Illusion Savant; 2 Improved Minor Illusion; 6 Malleable Illusions; 10 Illusory Self; 14 Illusory Reality"),
  sub("necromancy", "School of Necromancy", "PHB", "Students of life, death and undeath.",
      "2 Necromancy Savant; 2 Grim Harvest; 6 Undead Thralls; 10 Inured to Undeath; 14 Command Undead"),
  sub("scribes", "Order of Scribes", "TCE", "Wizards whose spellbook has a mind of its own.",
      "2 Wizardly Quill; 2 Awakened Spellbook; 6 Manifest Mind; 10 Master Scrivener; 14 One with the Word"),
  sub("transmutation", "School of Transmutation", "PHB", "Wizards who change the nature of things.",
      "2 Transmutation Savant; 2 Minor Alchemy; 6 Transmuter's Stone; 10 Shapechanger; 14 Master Transmuter"),
  sub("war-magic", "War Magic", "XGE", "Wizards trained for the battlefield.",
      "2 Arcane Deflection; 2 Tactical Wit; 6 Power Surge; 10 Durable Magic; 14 Deflecting Shroud"),
 ]})

# Multiclassing (PHB chapter 6): the scores needed to take or leave the class, and the
# proficiencies it gives when it isn't the character's first class.
# (requires, any-one-of, proficiencies, choices); "class-skill" = one skill from the class's own list
MULTICLASS = {
 "artificer": ({"INT": 13}, False, {"armor": ["Light armor", "Medium armor", "Shields"], "tools": ["Thieves' tools", "Tinker's tools"]}, []),
 "barbarian": ({"STR": 13}, False, {"armor": ["Shields"], "weapons": ["Simple weapons", "Martial weapons"]}, []),
 "bard":      ({"CHA": 13}, False, {"armor": ["Light armor"]},
               [{"id": "skills", "label": "Skill", "count": 1, "from": "list:skills"},
                {"id": "instruments", "label": "Musical instrument", "count": 1, "from": "list:musicalInstruments"}]),
 "cleric":    ({"WIS": 13}, False, {"armor": ["Light armor", "Medium armor", "Shields"]}, []),
 "druid":     ({"WIS": 13}, False, {"armor": ["Light armor", "Medium armor", "Shields (non-metal)"]}, []),
 "fighter":   ({"STR": 13, "DEX": 13}, True, {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"]}, []),
 "monk":      ({"DEX": 13, "WIS": 13}, False, {"weapons": ["Simple weapons", "Shortswords"]}, []),
 "paladin":   ({"STR": 13, "CHA": 13}, False, {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"]}, []),
 "ranger":    ({"DEX": 13, "WIS": 13}, False, {"armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"]}, ["class-skill"]),
 "rogue":     ({"DEX": 13}, False, {"armor": ["Light armor"], "tools": ["Thieves' tools"]}, ["class-skill"]),
 "sorcerer":  ({"CHA": 13}, False, {}, []),
 "warlock":   ({"CHA": 13}, False, {"armor": ["Light armor"], "weapons": ["Simple weapons"]}, []),
 "wizard":    ({"INT": 13}, False, {}, []),
}

def multiclass(c):
    req, any_one, profs, choices = MULTICLASS[c["id"]]
    skills = next(x["from"] for x in c["proficiencyChoices"] if x["id"] == "skills")
    out = {"requires": req}
    if any_one:
        out["requiresAny"] = True
    out["proficiencies"] = profs
    out["proficiencyChoices"] = [{"id": "skills", "label": "Skill", "count": 1, "from": skills} if ch == "class-skill" else ch for ch in choices]
    return out

for c in CLASSES:
    c["multiclass"] = multiclass(c)

CLASSES.sort(key=lambda c: c["name"])
for c in CLASSES:
    c.setdefault("images", [])
    c.setdefault("choices", [])
    c["subclasses"].sort(key=lambda s: re.sub(r"^(The |Path of (the )?|College of |Circle of (the )?|Way of (the )?|Oath of (the )?|School of )", "", s["name"]))

doc = {
  "intro": "Choose your class. Selecting one shows its full details.",
  "sources": {"PHB": "Player's Handbook", "DMG": "Dungeon Master's Guide", "XGE": "Xanathar's Guide to Everything",
              "TCE": "Tasha's Cauldron of Everything", "SCAG": "Sword Coast Adventurer's Guide", "EGW": "Explorer's Guide to Wildemount",
              "GGR": "Guildmasters' Guide to Ravnica", "MOT": "Mythic Odysseys of Theros", "VRGR": "Van Richten's Guide to Ravenloft",
              "FTD": "Fizban's Treasury of Dragons", "DSotDQ": "Dragonlance: Shadow of the Dragon Queen"},
  "classes": CLASSES
}
OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"{len(CLASSES)} classes, {sum(len(c['subclasses']) for c in CLASSES)} subclasses -> {OUT}")
