"""Build data/backgrounds.json and data/feats.json from the official D&D 5e (2014) options.

Mechanics only: skills, tools, languages, equipment, feature/feat names, prerequisites and ability bonuses.
The books' personality tables and feat rules text aren't copied in; each entry links to its page instead.
Rerunning this overwrites both files (the custom-background settings are kept from the existing file).

Run: python3 tools/build_feats_backgrounds.py
"""
import json, pathlib, re

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
WIKI = "https://dnd5e.wikidot.com/"
def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")

SOURCES = {"PHB": "Player's Handbook", "SCAG": "Sword Coast Adventurer's Guide", "CoS": "Curse of Strahd", "VRGR": "Van Richten's Guide to Ravenloft",
           "ToA": "Tomb of Annihilation", "GoS": "Ghosts of Saltmarsh", "EGW": "Explorer's Guide to Wildemount", "ERLW": "Eberron: Rising from the Last War",
           "MOT": "Mythic Odysseys of Theros", "GGR": "Guildmasters' Guide to Ravnica", "AI": "Acquisitions Incorporated", "SCC": "Strixhaven: A Curriculum of Chaos",
           "WBtW": "The Wild Beyond the Witchlight", "SJ": "Spelljammer: Adventures in Space", "DSotDQ": "Dragonlance: Shadow of the Dragon Queen",
           "BGG": "Bigby Presents: Glory of the Giants", "BGDIA": "Baldur's Gate: Descent into Avernus", "PS": "Planescape: Adventures in the Multiverse",
           "XGE": "Xanathar's Guide to Everything", "TCE": "Tasha's Cauldron of Everything", "FTD": "Fizban's Treasury of Dragons",
           "EE": "Elemental Evil Player's Companion", "MToF": "Mordenkainen's Tome of Foes", "BMT": "The Book of Many Things"}

# ---------------------------------------------------------------- backgrounds
# name | source | fixed skills | skill choice ("2 of A/B/C") | fixed tools | tool choice ("1 of list:x" or "1 of A/B") | languages (n, or "n exotic") | equipment ; separated | feature | feat granted | note
BG = """
Acolyte|PHB|Insight, Religion||||2|A holy symbol;A prayer book or prayer wheel;5 sticks of incense;Vestments;A set of common clothes;A belt pouch with 15 gp|Shelter of the Faithful||
Charlatan|PHB|Deception, Sleight of Hand||Disguise kit, Forgery kit|||A set of fine clothes;A disguise kit;Tools of the con of your choice (colored-liquid bottles, weighted dice, marked cards or a fake signet ring);A belt pouch with 15 gp|False Identity||
Criminal|PHB|Deception, Stealth||Thieves' tools|1 of list:gamingSets||A crowbar;A set of dark common clothes with a hood;A belt pouch with 15 gp|Criminal Contact||
Spy|PHB|Deception, Stealth||Thieves' tools|1 of list:gamingSets||A crowbar;A set of dark common clothes with a hood;A belt pouch with 15 gp|Criminal Contact||Variant of Criminal.
Entertainer|PHB|Acrobatics, Performance||Disguise kit|1 of list:musicalInstruments||A musical instrument of your choice;The favor of an admirer;A costume;A belt pouch with 15 gp|By Popular Demand||
Gladiator|PHB|Acrobatics, Performance||Disguise kit|1 of list:musicalInstruments||An inexpensive but unusual weapon (trident or net, for example);The favor of an admirer;A costume;A belt pouch with 15 gp|By Popular Demand||Variant of Entertainer.
Folk Hero|PHB|Animal Handling, Survival||Vehicles (land)|1 of list:artisanTools||A set of artisan's tools (your choice);A shovel;An iron pot;A set of common clothes;A belt pouch with 10 gp|Rustic Hospitality||
Guild Artisan|PHB|Insight, Persuasion|||1 of list:artisanTools|1|A set of artisan's tools (your choice);A letter of introduction from your guild;A set of traveler's clothes;A belt pouch with 15 gp|Guild Membership||
Guild Merchant|PHB|Insight, Persuasion|||1 of list:artisanOrNavigator|1|A mule and cart;A letter of introduction from your guild;A set of traveler's clothes;A belt pouch with 15 gp|Guild Membership||Variant of Guild Artisan; may take a second language instead of the tool.
Hermit|PHB|Medicine, Religion||Herbalism kit||1|A scroll case stuffed with notes from your studies or prayers;A winter blanket;A set of common clothes;An herbalism kit;5 gp|Discovery||
Noble|PHB|History, Persuasion|||1 of list:gamingSets|1|A set of fine clothes;A signet ring;A scroll of pedigree;A purse with 25 gp|Position of Privilege||
Knight|PHB|History, Persuasion|||1 of list:gamingSets|1|A set of fine clothes;A signet ring;A scroll of pedigree;A purse with 25 gp|Retainers||Variant of Noble.
Outlander|PHB|Athletics, Survival|||1 of list:musicalInstruments|1|A staff;A hunting trap;A trophy from an animal you killed;A set of traveler's clothes;A belt pouch with 10 gp|Wanderer||
Sage|PHB|Arcana, History||||2|A bottle of black ink;A quill;A small knife;A letter from a dead colleague with an unanswered question;A set of common clothes;A belt pouch with 10 gp|Researcher||
Sailor|PHB|Athletics, Perception||Navigator's tools, Vehicles (water)|||A belaying pin (club);50 feet of silk rope;A lucky charm;A set of common clothes;A belt pouch with 10 gp|Ship's Passage||
Pirate|PHB|Athletics, Perception||Navigator's tools, Vehicles (water)|||A belaying pin (club);50 feet of silk rope;A lucky charm;A set of common clothes;A belt pouch with 10 gp|Bad Reputation||Variant of Sailor.
Soldier|PHB|Athletics, Intimidation||Vehicles (land)|1 of list:gamingSets||An insignia of rank;A trophy taken from a fallen enemy;A set of bone dice or a deck of cards;A set of common clothes;A belt pouch with 10 gp|Military Rank||
Urchin|PHB|Sleight of Hand, Stealth||Disguise kit, Thieves' tools|||A small knife;A map of the city you grew up in;A pet mouse;A token to remember your parents by;A set of common clothes;A belt pouch with 10 gp|City Secrets||
City Watch|SCAG|Athletics, Insight||||2|A uniform showing your unit and rank;A horn to summon help;A set of manacles;A belt pouch with 10 gp|Watcher's Eye||
Investigator (City Watch)|SCAG|Insight, Investigation||||2|A uniform showing your unit and rank;A horn to summon help;A set of manacles;A belt pouch with 10 gp|Watcher's Eye||Variant of City Watch.
Clan Crafter|SCAG|History, Insight|||1 of list:artisanTools|1|A set of artisan's tools you're proficient with;A maker's mark chisel;A set of traveler's clothes;A belt pouch with 5 gp and a gem worth 10 gp|Respect of the Stout Folk||Language is usually Dwarvish.
Cloistered Scholar|SCAG|History|1 of Arcana/Nature/Religion|||2|Scholar's robes;A writing kit (quill, ink, parchment, penknife);A borrowed book on your current study;A belt pouch with 10 gp|Library Access||
Courtier|SCAG|Insight, Persuasion||||2|A set of fine clothes;A belt pouch with 5 gp|Court Functionary||
Faction Agent|SCAG|Insight|1 of Arcana/Animal Handling/Deception/History/Insight/Intimidation/Investigation/Medicine/Nature/Perception/Performance/Persuasion/Religion/Survival|||2|A badge or emblem of your faction;A copy of a seminal faction text (or a code-book);A set of common clothes;A belt pouch with 15 gp|Safe Haven||The second skill should suit your faction (Int, Wis or Cha based).
Far Traveler|SCAG|Insight, Perception|||1 of list:gamingOrInstrument|1|A set of traveler's clothes;A musical instrument or gaming set you're proficient with;Poorly wrought maps from your homeland;A small piece of jewelry worth 10 gp;A belt pouch with 5 gp|All Eyes on You||
Inheritor|SCAG|Survival|1 of Arcana/History/Religion||1 of list:gamingOrInstrument|1|Your inheritance;A set of traveler's clothes;The tool you chose;A belt pouch with 15 gp|Inheritance||
Knight of the Order|SCAG|Persuasion|1 of Arcana/History/Nature/Religion||1 of list:gamingOrInstrument|1|A set of traveler's clothes;A signet, banner or seal of your order;A belt pouch with 10 gp|Knightly Regard||
Mercenary Veteran|SCAG|Athletics, Persuasion||Vehicles (land)|1 of list:gamingSets||A uniform of your company;An insignia of your rank;A gaming set of your choice;A belt pouch with 10 gp|Mercenary Life||
Urban Bounty Hunter|SCAG||2 of Deception/Insight/Persuasion/Stealth||2 of list:bountyHunterTools||A set of clothes suited to your duties;A belt pouch with 20 gp|Ear to the Ground||
Uthgardt Tribe Member|SCAG|Athletics, Survival|||1 of list:instrumentOrArtisan|1|A hunting trap;A totemic token or tribal tattoos;A set of traveler's clothes;A belt pouch with 10 gp|Uthgardt Heritage||
Waterdhavian Noble|SCAG|History, Persuasion|||1 of list:gamingOrInstrument|1|A set of fine clothes;A signet ring or brooch;A scroll of pedigree;A skin of fine zzar or wine;A purse with 20 gp|Kept in Style||
Haunted One|CoS||2 of Arcana/Investigation/Religion/Survival|||2 exotic|A monster hunter's pack (chest, crowbar, hammer, 3 wooden stakes, holy symbol, holy water, manacles, steel mirror, flask of oil, tinderbox, 3 torches);One trinket of special significance;A set of common clothes;1 sp|Heart of Darkness||Also reprinted in Van Richten's Guide.
Investigator|VRGR||2 of Insight/Investigation/Perception|Disguise kit, Thieves' tools|||A magnifying glass;Evidence from a past case;A set of common clothes;10 gp|Official Inquiry||
Anthropologist|ToA|Insight, Religion||||2|A leather-bound diary;A bottle of ink;An ink pen;A set of traveler's clothes;One trinket of special significance;A belt pouch with 10 gp|Adept Linguist||
Archaeologist|ToA|History, Survival|||1 of Cartographer's tools/Navigator's tools|1|A wooden case with a map to a ruin or dungeon;A bullseye lantern;A miner's pick;A set of traveler's clothes;A shovel;A two-person tent;A trinket from a dig site;A belt pouch with 25 gp|Historical Knowledge||
Fisher|GoS|History, Survival||||1|Fishing tackle;A net;A favorite fishing lure or oiled leather wading boots;A set of traveler's clothes;A belt pouch with 10 gp|Harvest the Water||
Marine|GoS|Athletics, Survival||Vehicles (water), Vehicles (land)|||A dagger that belonged to a fallen comrade;A folded flag of your ship or company;A set of traveler's clothes;A belt pouch with 10 gp|Steady||
Shipwright|GoS|History, Perception||Carpenter's tools, Vehicles (water)|||A set of well-loved carpenter's tools;A blank book;1 ounce of ink;An ink pen;A set of traveler's clothes;A leather pouch with 10 gp|I'll Patch It!||
Smuggler|GoS|Athletics, Deception||Vehicles (water)|||A fancy leather vest or pair of leather boots;A set of common clothes;A leather pouch with 15 gp|Down Low||
Grinner|EGW|Deception, Performance||Thieves' tools|1 of list:musicalInstruments||A set of fine clothes;A disguise kit;A musical instrument of your choice;A gold-plated ring with a grinning face;A belt pouch with 10 gp|Ballad of the Grinning Fool||
Volstrucker Agent|EGW|Deception, Stealth||Poisoner's kit||1|A set of common clothes;A black cloak with a hood;A poisoner's kit;A belt pouch with 10 gp|Shadow Network||
House Agent|ERLW|Investigation, Persuasion|||2 of list:allTools||A set of fine clothes;A house signet ring;Identification papers;A purse with 20 gp|House Connections||Tools depend on your house.
Athlete|MOT|Acrobatics, Athletics||Vehicles (land)||1|A bronze discus or leather ball;A lucky charm or past trophy;A set of traveler's clothes;A belt pouch with 10 gp|Echoes of Victory||
Azorius Functionary|GGR|Insight, Intimidation||||2|An Azorius insignia;A scroll with the text of a law you have memorized;A bottle of blue ink;A pen;A set of fine clothes;A belt pouch with 10 gp|Legal Authority||
Boros Legionnaire|GGR|Athletics, Intimidation|||1 of list:gamingSets|1|A Boros insignia;A feather from an angel's wing;A tattered piece of a Boros banner;A set of common clothes;A belt pouch with 2 gp|Legion Station||
Dimir Operative|GGR|Deception, Stealth||Disguise kit||1|A Dimir insignia;Three small knives;A set of dark common clothes;A belt pouch with 1 gp|False Identity||
Golgari Agent|GGR|Nature, Survival||Poisoner's kit||1|A Golgari insignia;A pet beetle or spider;A set of common clothes;A belt pouch with 10 gp|Undercity Paths||
Gruul Anarch|GGR|Animal Handling, Athletics||Herbalism kit||1|A Gruul insignia;A hunting trap;An herbalism kit;A set of traveler's clothes;A belt pouch with 10 gp|Rubblebelt Refuge||
Izzet Engineer|GGR|Arcana, Investigation|||1 of list:artisanTools|1|An Izzet insignia;A set of artisan's tools;A tome of notes;A set of common clothes;A belt pouch with 5 gp|Urban Infrastructure||
Orzhov Representative|GGR|Intimidation, Religion||||2|An Orzhov insignia;A foot-long chain of ten gold coins;A set of fine clothes;A belt pouch with 1 platinum piece|Leverage||
Rakdos Cultist|GGR|Acrobatics, Performance|||1 of list:musicalInstruments|1|A Rakdos insignia;A musical instrument;A costume;A set of common clothes;A belt pouch with 10 gp|Fearsome Reputation||
Selesnya Initiate|GGR|Nature, Persuasion|||1 of list:instrumentOrArtisan|2|A Selesnya insignia;A healer's kit;The tool you chose;A set of traveler's clothes;A belt pouch with 5 gp|Conclave's Shelter||
Simic Scientist|GGR|Arcana, Medicine||||2|A Simic insignia;A set of common clothes;A book of research notes;An ink pen;A bottle of squid ink;A belt pouch with 10 gp|Researcher||
Celebrity Adventurer's Scion|AI|Perception, Performance||Disguise kit|1 of list:musicalInstruments|1|A set of fine clothes;A disguise kit;A musical instrument;A trinket from your famous parent;A purse with 25 gp|Name Dropping||
Failed Merchant|AI|Investigation, Persuasion|||1 of list:artisanTools|1|A set of artisan's tools;A set of fine clothes;A belt pouch with 10 gp|Supply Chain||
Gambler|AI|Deception, Insight|||1 of list:gamingSets|1|A gaming set;A lucky charm;A set of fine clothes;A belt pouch with 15 gp|Never Tell Me the Odds||
Plaintiff|AI|Medicine, Persuasion||||1|A set of fine clothes;A copy of your legal claim;A belt pouch with 20 gp|Legalese||
Rival Intern|AI|History, Investigation|||1 of list:artisanTools|1|A ledger with your former employer's secrets;A set of fine clothes;A belt pouch with 10 gp|Inside Informant||
Lorehold Student|SCC|History, Religion||||2|A bottle of black ink;An ink pen;A hammer;A lamp;10 pages of notes;School uniform;A belt pouch with 15 gp|Strixhaven Initiate (feat)|strixhaven-initiate|
Prismari Student|SCC|Acrobatics, Performance|||1 of list:instrumentOrArtisan|1|A bottle of black ink;An ink pen;The tool you chose;School uniform;A belt pouch with 15 gp|Strixhaven Initiate (feat)|strixhaven-initiate|
Quandrix Student|SCC|Arcana, Nature|||1 of list:artisanTools|1|A bottle of black ink;An ink pen;An abacus;A book on numerical theory;School uniform;A belt pouch with 15 gp|Strixhaven Initiate (feat)|strixhaven-initiate|
Silverquill Student|SCC|Intimidation, Persuasion||||2|A bottle of black ink;An ink pen;A book of poetry;School uniform;A belt pouch with 15 gp|Strixhaven Initiate (feat)|strixhaven-initiate|
Witherbloom Student|SCC|Nature, Survival||Herbalism kit||1|A bottle of black ink;An ink pen;A plant identification book;An iron pot;An herbalism kit;School uniform;A belt pouch with 15 gp|Strixhaven Initiate (feat)|strixhaven-initiate|
Feylost|WBtW|Deception, Survival|||1 of list:musicalInstruments|1|A musical instrument;A set of traveler's clothes;Three trinkets from the Feywild;A belt pouch with 8 gp|Feywild Connection||Language is one of Elvish, Gnomish, Goblin or Sylvan.
Witchlight Hand|WBtW|Performance, Sleight of Hand|||1 of list:disguiseOrInstrument|1|The tool you chose;A carnival uniform;A small brass whistle;A belt pouch with 8 gp|Carnival Companion||
Astral Drifter|SJ|Insight, Religion||||2|A set of traveler's clothes;A diary;An ink pen;A bottle of ink;A belt pouch with 10 gp|Divine Contact (Magic Initiate: Cleric)|magic-initiate|
Wildspacer|SJ|Athletics, Survival||Navigator's tools, Vehicles (space)|||A belaying pin (club);A set of traveler's clothes;A grappling hook;50 feet of hempen rope;A belt pouch with 10 gp|Wildspace Adaptation (Tough)|tough|
Knight of Solamnia|DSotDQ|Athletics, Survival|||1 of list:gamingSets|1|An insignia of rank;A deck of cards;A set of common clothes;A belt pouch with 10 gp|Squire of Solamnia (feat)|squire-of-solamnia|
Mage of High Sorcery|DSotDQ|Arcana, History||||2|A bottle of ink;An ink pen;50 sheets of parchment;Robes in the color of your order;A belt pouch with 10 gp|Initiate of High Sorcery (feat)|initiate-of-high-sorcery|
Giant Foundling|BGG|Intimidation, Survival||||1|A traveler's outfit;A small stone or sprig of a giant's homeland;A pouch with 10 gp|Strike of the Giants (feat)|strike-of-the-giants|Language is Giant.
Rune Carver|BGG|History, Perception|||1 of list:artisanTools|1|A set of artisan's tools;A small knife;A whetstone;A set of common clothes;A pouch with 10 gp|Rune Shaper (feat)|rune-shaper|Language is Giant.
Faceless|BGDIA|Deception, Intimidation||Disguise kit||1|A disguise kit;A costume;A set of common clothes;A belt pouch with 10 gp|Faceless Persona||
Gate Warden|PS|Persuasion, Survival||||2|A set of keys;A set of traveler's clothes;A belt pouch with 10 gp|Scion of the Outer Planes (feat)|scion-of-the-outer-planes|Equipment and languages from memory; check the book.
Planar Philosopher|PS|Arcana, Persuasion||||2|A philosophical treatise;A set of traveler's clothes;A belt pouch with 10 gp|Scion of the Outer Planes (feat)|scion-of-the-outer-planes|Equipment and languages from memory; check the book.
"""

TABLES = {
 "criminal": ("Criminal specialty", "d8", ["Blackmailer", "Burglar", "Enforcer", "Fence", "Highway robber", "Hired killer", "Pickpocket", "Smuggler"]),
 "spy": ("Criminal specialty", "d8", ["Blackmailer", "Burglar", "Enforcer", "Fence", "Highway robber", "Hired killer", "Pickpocket", "Smuggler"]),
 "entertainer": ("Entertainer routine", "d10", ["Actor", "Dancer", "Fire-eater", "Jester", "Juggler", "Instrumentalist", "Poet", "Singer", "Storyteller", "Tumbler"]),
 "gladiator": ("Entertainer routine", "d10", ["Actor", "Dancer", "Fire-eater", "Jester", "Juggler", "Instrumentalist", "Poet", "Singer", "Storyteller", "Tumbler"]),
 "guild-artisan": ("Guild business", "d20", ["Alchemists and apothecaries", "Armorers, locksmiths and finesmiths", "Brewers, distillers and vintners",
   "Calligraphers, scribes and scriveners", "Carpenters, roofers and plasterers", "Cartographers, surveyors and chart-makers", "Cobblers and shoemakers",
   "Cooks and bakers", "Glassblowers and glaziers", "Jewelers and gemcutters", "Leatherworkers, skinners and tanners", "Masons and stonecutters",
   "Painters, limners and sign-makers", "Potters and tile-makers", "Shipwrights and sailmakers", "Smiths and metal-forgers", "Tinkers, pewterers and casters",
   "Wagon-makers and wheelwrights", "Weavers and dyers", "Woodcarvers, coopers and bowyers"]),
 "outlander": ("Origin", "d10", ["Forester", "Trapper", "Homesteader", "Guide", "Exile or outcast", "Bounty hunter", "Pilgrim", "Tribal nomad", "Hunter-gatherer", "Tribal marauder"]),
 "sage": ("Specialty", "d8", ["Alchemist", "Astronomer", "Discredited academic", "Librarian", "Professor", "Researcher", "Wizard's apprentice", "Scribe"]),
 "soldier": ("Specialty", "d8", ["Officer", "Scout", "Infantry", "Cavalry", "Healer", "Quartermaster", "Standard bearer", "Support staff (cook, blacksmith or the like)"]),
}

def parse_choice(spec, kind):
    if not spec: return None
    n, rest = spec.split(" of ", 1)
    frm = rest if rest.startswith("list:") else [x.strip() for x in rest.split("/")]
    label = {"skills": "Skill", "tools": "Tool"}[kind] + ("s" if int(n) > 1 else "")
    return {"id": kind, "label": label, "count": int(n), "from": frm}

backgrounds = []
for line in [l for l in BG.strip().splitlines() if l.strip()]:
    name, src, skills, skillch, tools, toolch, langs, equip, feature, feat, note = [x.strip() for x in (line.split("|") + [""] * 11)[:11]]
    b = {"id": slug(name), "name": name, "source": src, "blurb": "", "images": [],
         "proficiencies": {"skills": [s.strip() for s in skills.split(",") if s.strip()], "tools": [t.strip() for t in tools.split(",") if t.strip()]}}
    ch = [c for c in (parse_choice(skillch, "skills"), parse_choice(toolch, "tools")) if c]
    if ch: b["proficiencyChoices"] = ch
    if langs:
        n = int(langs.split()[0]); exotic = "exotic" in langs
        b["languages"] = {"known": [], "choose": n, "from": "list:exoticLanguages" if exotic else "list:commonLanguages"}
        if exotic: b["languages"]["text"] = "Exotic languages."
    b["equipment"] = [e.strip() for e in equip.split(";") if e.strip()]
    b["feature"] = feature
    if feat: b["grantsFeat"] = feat
    t = TABLES.get(b["id"])
    b["tables"] = [{"id": "t1", "name": t[0], "die": t[1], "required": False, "mode": "either", "rows": [{"roll": str(i + 1), "result": r} for i, r in enumerate(t[2])]}] if t else []
    b["traits"] = []; b["ideals"] = []; b["bonds"] = []; b["flaws"] = []
    b["url"] = WIKI + "background:" + slug(re.sub(r"\s*\(.*\)", "", name))
    if note: b["notes"] = note
    backgrounds.append(b)

old = json.loads((DATA / "backgrounds.json").read_text()) if (DATA / "backgrounds.json").exists() else {}
bg_doc = {"intro": "Choose a background, or make your own. Backgrounds shape who your character was before adventuring.",
          "custom": old.get("custom", {"enabled": True, "name": "Custom background", "languages": 1, "languageList": "list:commonLanguages"}),
          "sources": {k: SOURCES[k] for k in dict.fromkeys(b["source"] for b in backgrounds)},
          "backgrounds": backgrounds}
(DATA / "backgrounds.json").write_text(json.dumps(bg_doc, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

# ---------------------------------------------------------------- feats
# name | source | prerequisite text | races (id or id/sub or size:Small, comma) | min ability (STR:13 or INT/WIS:13) | level | needs feat id | +1 from (STR/DEX or ANY) | repeatable
FT = """
Actor|PHB|||||||CHA|
Alert|PHB||||||||
Athlete|PHB|||||||STR/DEX|
Charger|PHB||||||||
Crossbow Expert|PHB||||||||
Defensive Duelist|PHB|Dexterity 13 or higher||DEX:13||||
Dual Wielder|PHB||||||||
Dungeon Delver|PHB||||||||
Durable|PHB|||||||CON|
Elemental Adept|PHB|The ability to cast at least one spell|||||||yes
Grappler|PHB|Strength 13 or higher||STR:13||||
Great Weapon Master|PHB||||||||
Healer|PHB||||||||
Heavily Armored|PHB|Proficiency with medium armor||||||STR|
Heavy Armor Master|PHB|Proficiency with heavy armor||||||STR|
Inspiring Leader|PHB|Charisma 13 or higher||CHA:13||||
Keen Mind|PHB|||||||INT|
Lightly Armored|PHB|||||||STR/DEX|
Linguist|PHB|||||||INT|
Lucky|PHB||||||||
Mage Slayer|PHB||||||||
Magic Initiate|PHB||||||||
Martial Adept|PHB||||||||
Medium Armor Master|PHB|Proficiency with medium armor|||||||
Mobile|PHB||||||||
Moderately Armored|PHB|Proficiency with light armor||||||STR/DEX|
Mounted Combatant|PHB||||||||
Observant|PHB|||||||INT/WIS|
Polearm Master|PHB||||||||
Resilient|PHB|||||||ANY|
Ritual Caster|PHB|Intelligence or Wisdom 13 or higher||INT/WIS:13||||
Savage Attacker|PHB||||||||
Sentinel|PHB||||||||
Sharpshooter|PHB||||||||
Shield Master|PHB||||||||
Skilled|PHB||||||||
Skulker|PHB|Dexterity 13 or higher||DEX:13||||
Spell Sniper|PHB|The ability to cast at least one spell|||||||
Tavern Brawler|PHB|||||||STR/CON|
Tough|PHB||||||||
War Caster|PHB|The ability to cast at least one spell|||||||
Weapon Master|PHB|||||||STR/DEX|
Bountiful Luck|XGE|Halfling|halfling||||||
Dragon Fear|XGE|Dragonborn|dragonborn|||||STR/CON/CHA|
Dragon Hide|XGE|Dragonborn|dragonborn|||||STR/CON/CHA|
Drow High Magic|XGE|Elf (drow)|elf/dark-elf||||||
Dwarven Fortitude|XGE|Dwarf|dwarf|||||CON|
Elven Accuracy|XGE|Elf or half-elf|elf,half-elf|||||DEX/INT/WIS/CHA|
Fade Away|XGE|Gnome|gnome|||||DEX/INT|
Fey Teleportation|XGE|Elf (high elf)|elf/high-elf|||||INT/CHA|
Flames of Phlegethos|XGE|Tiefling|tiefling|||||INT/CHA|
Infernal Constitution|XGE|Tiefling|tiefling|||||CON|
Orcish Fury|XGE|Half-orc|half-orc|||||STR/CON|
Prodigy|XGE|Half-elf, half-orc or human|half-elf,half-orc,human||||||
Second Chance|XGE|Halfling|halfling|||||DEX/CON/CHA|
Squat Nimbleness|XGE|Dwarf or a Small race|dwarf,size:Small|||||STR/DEX|
Wood Elf Magic|XGE|Elf (wood elf)|elf/wood-elf||||||
Svirfneblin Magic|EE|Gnome (deep gnome)|gnome/svirfneblin-deep-gnome||||||
Revenant Blade|ERLW|Elf|elf|||||DEX/STR|
Aberrant Dragonmark|ERLW|No other dragonmark|||||||CON|
Artificer Initiate|TCE||||||||
Chef|TCE|||||||CON/WIS|
Crusher|TCE|||||||STR/CON|
Eldritch Adept|TCE|Spellcasting or Pact Magic feature|||||||
Fey Touched|TCE|||||||INT/WIS/CHA|
Fighting Initiate|TCE|Proficiency with a martial weapon|||||||
Gunner|TCE|||||||DEX|
Metamagic Adept|TCE|Spellcasting or Pact Magic feature|||||||
Piercer|TCE|||||||STR/DEX|
Poisoner|TCE||||||||
Shadow Touched|TCE|||||||INT/WIS/CHA|
Skill Expert|TCE|||||||ANY|
Slasher|TCE|||||||STR/DEX|
Telekinetic|TCE|||||||INT/WIS/CHA|
Telepathic|TCE|||||||INT/WIS/CHA|
Gift of the Chromatic Dragon|FTD||||||||
Gift of the Gem Dragon|FTD|||||||INT/WIS/CHA|
Gift of the Metallic Dragon|FTD||||||||
Strixhaven Initiate|SCC||||||||
Strixhaven Mascot|SCC|4th level, Strixhaven Initiate feat|||4|strixhaven-initiate||
Initiate of High Sorcery|DSotDQ||||||||
Adept of the Black Robes|DSotDQ|4th level, Initiate of High Sorcery feat, Evil alignment|||4|initiate-of-high-sorcery||
Adept of the Red Robes|DSotDQ|4th level, Initiate of High Sorcery feat, Neutral alignment|||4|initiate-of-high-sorcery||
Adept of the White Robes|DSotDQ|4th level, Initiate of High Sorcery feat, Good alignment|||4|initiate-of-high-sorcery||
Squire of Solamnia|DSotDQ||||||||
Knight of the Crown|DSotDQ|4th level, Squire of Solamnia feat|||4|squire-of-solamnia||
Knight of the Rose|DSotDQ|4th level, Squire of Solamnia feat|||4|squire-of-solamnia||
Knight of the Sword|DSotDQ|4th level, Squire of Solamnia feat|||4|squire-of-solamnia||
Divinely Favored|DSotDQ||||||||
Strike of the Giants|BGG|Proficiency with any martial weapon|||||||
Rune Shaper|BGG||||||||
Ember of the Fire Giant|BGG|4th level, Strike of the Giants (Fire Strike)|||4|strike-of-the-giants|STR/CON/WIS|
Fury of the Frost Giant|BGG|4th level, Strike of the Giants (Frost Strike)|||4|strike-of-the-giants|STR/CON/WIS|
Guile of the Cloud Giant|BGG|4th level, Strike of the Giants (Cloud Strike)|||4|strike-of-the-giants|STR/CON/CHA|
Keenness of the Stone Giant|BGG|4th level, Strike of the Giants (Stone Strike)|||4|strike-of-the-giants|STR/CON/WIS|
Soul of the Storm Giant|BGG|4th level, Strike of the Giants (Storm Strike)|||4|strike-of-the-giants|STR/CON/WIS|
Vigor of the Hill Giant|BGG|4th level, Strike of the Giants (Hill Strike)|||4|strike-of-the-giants|STR/CON/WIS|
Scion of the Outer Planes|PS||||||||
Cartomancer|BMT|4th level, Spellcasting feature|||4|||
"""
feats = []
for line in [l for l in FT.strip().splitlines() if l.strip()]:
    p = line.split("|")
    p = [x.strip() for x in p] + [""] * 4
    name, src, prereq, races = p[0], p[1], p[2], p[3]
    ab = lvl = needs = asi = rep = ""
    for tok in p[4:]:   # remaining fields are recognised by shape, so column counts don't matter
        if not tok: continue
        if ":" in tok: ab = tok
        elif tok.isdigit(): lvl = tok
        elif tok == "yes": rep = tok
        elif re.fullmatch(r"ANY|[A-Z]{3}(/[A-Z]{3})*", tok): asi = tok
        elif re.fullmatch(r"[a-z-]+", tok): needs = tok
    f = {"id": slug(name), "name": name, "source": src}
    if prereq: f["prerequisite"] = prereq
    req = {}
    if races: req["race"] = [r.strip() for r in races.split(",")]
    if ab:
        k, v = ab.split(":"); req["ability"] = {"any": k.split("/"), "min": int(v)}
    if lvl: req["level"] = int(lvl)
    if needs: req["feat"] = needs
    if req: f["requires"] = req
    if asi: f["abilityIncrease"] = {"amount": 1, "from": "any" if asi == "ANY" else asi.split("/")}
    if rep: f["repeatable"] = True
    f["url"] = WIKI + "feat:" + slug(name)
    feats.append(f)
feats.sort(key=lambda f: f["name"])
feat_doc = {"intro": "At certain levels you can raise your ability scores or take a feat instead.",
            "asiLabel": "Ability Score Improvement", "asiMax": 20,
            "sources": {k: SOURCES[k] for k in dict.fromkeys(f["source"] for f in feats)}, "feats": feats}
(DATA / "feats.json").write_text(json.dumps(feat_doc, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

ids = {f["id"] for f in feats}
missing = [b["grantsFeat"] for b in backgrounds if b.get("grantsFeat") and b["grantsFeat"] not in ids]
print(f"{len(backgrounds)} backgrounds, {len(feats)} feats; missing granted feats: {missing}")
