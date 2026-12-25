"""Writes data/spellcasting.json: class spell tables (5e 2014) and the spells that subclasses, class options and feats grant."""
import json
FULL = [1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,9,9]
HALF = [0,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5]
ARTI = [1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5]
THIRD = [0,0,1,1,1,1,2,2,2,2,2,2,3,3,3,3,3,3,4,4]
PACT = [1,1,2,2,3,3,4,4,5,5,5,5,5,5,5,5,5,5,5,5]
def steps(start, at):  # cantrip table: value from level -> on
    out = []; cur = 0
    for L in range(1, 21):
        if L in at: cur = at[L]
        out.append(cur)
    return out
TQ = [0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13]
def lv(levels, lists_):   # paired lists of spells by character level
    return [{"level": L, "spells": s} for L, s in zip(levels, lists_)]
C5 = [1,3,5,7,9]; P5 = [3,5,9,13,17]; R5 = [3,5,9,13,17]; D4 = [3,5,7,9]
def pairs(s): return [p.split(", ") for p in s.split(" | ")]

classes = {
 "artificer": {"ability":"INT","type":"prepared","levelFactor":0.5,"start":1,"cantrips":steps(1,{1:2,10:3,14:4}),"maxSpellLevel":ARTI},
 "bard": {"ability":"CHA","type":"known","cantrips":steps(1,{1:2,4:3,10:4}),"known":[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],"maxSpellLevel":FULL,
          "offListAt":{"10":2,"14":2,"18":2},"offListNote":"Magical Secrets lets you take spells from any class list."},
 "cleric": {"ability":"WIS","type":"prepared","levelFactor":1,"start":1,"cantrips":steps(1,{1:3,4:4,10:5}),"maxSpellLevel":FULL},
 "druid": {"ability":"WIS","type":"prepared","levelFactor":1,"start":1,"cantrips":steps(1,{1:2,4:3,10:4}),"maxSpellLevel":FULL},
 "paladin": {"ability":"CHA","type":"prepared","levelFactor":0.5,"start":2,"maxSpellLevel":HALF,
             "grants":[{"ifChoice":"c-fighting-style=Blessed Warrior","choose":2,"spellLevel":0,"lists":["cleric"],"label":"Blessed Warrior cantrips"}]},
 "ranger": {"ability":"WIS","type":"known","known":[0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11],"maxSpellLevel":HALF,
            "grants":[{"ifChoice":"c-fighting-style=Druidic Warrior","choose":2,"spellLevel":0,"lists":["druid"],"label":"Druidic Warrior cantrips"}]},
 "sorcerer": {"ability":"CHA","type":"known","cantrips":steps(1,{1:4,4:5,10:6}),"known":[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15],"maxSpellLevel":FULL},
 "warlock": {"ability":"CHA","type":"known","cantrips":steps(1,{1:2,4:3,10:4}),"known":[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15],"maxSpellLevel":PACT,
   "maxNote":"Pact Magic: your slots are all the same level.",
   "grants":[
     {"ifChoice":"c-pact=Pact of the Tome","level":3,"choose":3,"spellLevel":0,"label":"Book of Shadows cantrips (any class)"},
     {"ifChoice":"c-invocations=Book of Ancient Secrets","choose":2,"spellLevel":1,"ritual":True,"label":"Book of Ancient Secrets rituals (any class)"},
     {"level":11,"choose":1,"spellLevel":6,"lists":["warlock"],"label":"Mystic Arcanum (6th level)"},
     {"level":13,"choose":1,"spellLevel":7,"lists":["warlock"],"label":"Mystic Arcanum (7th level)"},
     {"level":15,"choose":1,"spellLevel":8,"lists":["warlock"],"label":"Mystic Arcanum (8th level)"},
     {"level":17,"choose":1,"spellLevel":9,"lists":["warlock"],"label":"Mystic Arcanum (9th level)"}]},
 "wizard": {"ability":"INT","type":"spellbook","spellbook":{"base":6,"perLevel":2},"cantrips":steps(1,{1:3,4:4,10:5}),"maxSpellLevel":FULL},
 "fighter/eldritch-knight": {"ability":"INT","type":"known","list":"wizard","cantrips":steps(3,{3:2,10:3}),"known":TQ,"maxSpellLevel":THIRD,
   "schools":["Abjuration","Evocation"],"anySchoolAt":[3,8,14,20]},
 "rogue/arcane-trickster": {"ability":"INT","type":"known","list":"wizard","cantrips":steps(3,{3:3,10:4}),"known":TQ,"maxSpellLevel":THIRD,
   "schools":["Enchantment","Illusion"],"anySchoolAt":[3,8,14,20]}
}
# How each class adds to spell slots when multiclassed (PHB chapter 6): full level, half (round down),
# halfUp (artificer, round up), third (round down), or pact (Pact Magic slots, kept separate)
CASTER = {"artificer":"halfUp","bard":"full","cleric":"full","druid":"full","paladin":"half","ranger":"half","sorcerer":"full",
          "warlock":"pact","wizard":"full","fighter/eldritch-knight":"third","rogue/arcane-trickster":"third"}
for k, v in CASTER.items(): classes[k]["caster"] = v

cleric = {
 "arcana":"Detect Magic, Magic Missile | Magic Weapon, Nystul's Magic Aura | Dispel Magic, Magic Circle | Arcane Eye, Leomund's Secret Chest | Planar Binding, Teleportation Circle",
 "death":"False Life, Ray of Sickness | Blindness/Deafness, Ray of Enfeeblement | Animate Dead, Vampiric Touch | Blight, Death Ward | Antilife Shell, Cloudkill",
 "forge":"Identify, Searing Smite | Heat Metal, Magic Weapon | Elemental Weapon, Protection from Energy | Fabricate, Wall of Fire | Animate Objects, Creation",
 "grave":"Bane, False Life | Gentle Repose, Ray of Enfeeblement | Revivify, Vampiric Touch | Blight, Death Ward | Antilife Shell, Raise Dead",
 "knowledge":"Command, Identify | Augury, Suggestion | Nondetection, Speak with Dead | Arcane Eye, Confusion | Legend Lore, Scrying",
 "life":"Bless, Cure Wounds | Lesser Restoration, Spiritual Weapon | Beacon of Hope, Revivify | Death Ward, Guardian of Faith | Mass Cure Wounds, Raise Dead",
 "light":"Burning Hands, Faerie Fire | Flaming Sphere, Scorching Ray | Daylight, Fireball | Guardian of Faith, Wall of Fire | Flame Strike, Scrying",
 "nature":"Animal Friendship, Speak with Animals | Barkskin, Spike Growth | Plant Growth, Wind Wall | Dominate Beast, Grasping Vine | Insect Plague, Tree Stride",
 "order":"Command, Heroism | Hold Person, Zone of Truth | Mass Healing Word, Slow | Compulsion, Locate Creature | Commune, Dominate Person",
 "peace":"Heroism, Sanctuary | Aid, Warding Bond | Beacon of Hope, Sending | Aura of Purity, Otiluke's Resilient Sphere | Greater Restoration, Rary's Telepathic Bond",
 "tempest":"Fog Cloud, Thunderwave | Gust of Wind, Shatter | Call Lightning, Sleet Storm | Control Water, Ice Storm | Destructive Wave, Insect Plague",
 "trickery":"Charm Person, Disguise Self | Mirror Image, Pass without Trace | Blink, Dispel Magic | Dimension Door, Polymorph | Dominate Person, Modify Memory",
 "twilight":"Faerie Fire, Sleep | Moonbeam, See Invisibility | Aura of Vitality, Leomund's Tiny Hut | Aura of Life, Greater Invisibility | Circle of Power, Mislead",
 "war":"Divine Favor, Shield of Faith | Magic Weapon, Spiritual Weapon | Crusader's Mantle, Spirit Guardians | Freedom of Movement, Stoneskin | Flame Strike, Hold Monster"}
paladin = {
 "ancients":"Ensnaring Strike, Speak with Animals | Moonbeam, Misty Step | Plant Growth, Protection from Energy | Ice Storm, Stoneskin | Commune with Nature, Tree Stride",
 "conquest":"Armor of Agathys, Command | Hold Person, Spiritual Weapon | Bestow Curse, Fear | Dominate Beast, Stoneskin | Cloudkill, Dominate Person",
 "crown":"Command, Compelled Duel | Warding Bond, Zone of Truth | Aura of Vitality, Spirit Guardians | Banishment, Guardian of Faith | Circle of Power, Geas",
 "devotion":"Protection from Evil and Good, Sanctuary | Lesser Restoration, Zone of Truth | Beacon of Hope, Dispel Magic | Freedom of Movement, Guardian of Faith | Commune, Flame Strike",
 "glory":"Guiding Bolt, Heroism | Enhance Ability, Magic Weapon | Haste, Protection from Energy | Compulsion, Freedom of Movement | Commune, Flame Strike",
 "oathbreaker":"Hellish Rebuke, Inflict Wounds | Crown of Madness, Darkness | Animate Dead, Bestow Curse | Blight, Confusion | Contagion, Dominate Person",
 "redemption":"Sanctuary, Sleep | Calm Emotions, Hold Person | Counterspell, Hypnotic Pattern | Otiluke's Resilient Sphere, Stoneskin | Hold Monster, Wall of Force",
 "vengeance":"Bane, Hunter's Mark | Hold Person, Misty Step | Haste, Protection from Energy | Banishment, Dimension Door | Hold Monster, Scrying",
 "watchers":"Alarm, Detect Magic | Moonbeam, See Invisibility | Counterspell, Nondetection | Aura of Purity, Banishment | Hold Monster, Scrying"}
artificer = {
 "alchemist":"Healing Word, Ray of Sickness | Flaming Sphere, Melf's Acid Arrow | Gaseous Form, Mass Healing Word | Blight, Death Ward | Cloudkill, Raise Dead",
 "armorer":"Magic Missile, Thunderwave | Mirror Image, Shatter | Hypnotic Pattern, Lightning Bolt | Fire Shield, Greater Invisibility | Passwall, Wall of Force",
 "artillerist":"Shield, Thunderwave | Scorching Ray, Shatter | Fireball, Wind Wall | Ice Storm, Wall of Fire | Cone of Cold, Wall of Force",
 "battle-smith":"Heroism, Shield | Branding Smite, Warding Bond | Aura of Vitality, Conjure Barrage | Aura of Purity, Fire Shield | Banishing Smite, Mass Cure Wounds"}
ranger = {
 "fey-wanderer":"Charm Person | Misty Step | Dispel Magic | Dimension Door | Mislead",
 "gloom-stalker":"Disguise Self | Rope Trick | Fear | Greater Invisibility | Seeming",
 "horizon-walker":"Protection from Evil and Good | Misty Step | Haste | Banishment | Teleportation Circle",
 "monster-slayer":"Protection from Evil and Good | Zone of Truth | Magic Circle | Banishment | Hold Monster",
 "swarmkeeper":"Faerie Fire | Web | Gaseous Form | Arcane Eye | Insect Plague"}
land = {
 "Arctic":"Hold Person, Spike Growth | Sleet Storm, Slow | Freedom of Movement, Ice Storm | Commune with Nature, Cone of Cold",
 "Coast":"Mirror Image, Misty Step | Water Breathing, Water Walk | Control Water, Freedom of Movement | Conjure Elemental, Scrying",
 "Desert":"Blur, Silence | Create Food and Water, Protection from Energy | Blight, Hallucinatory Terrain | Insect Plague, Wall of Stone",
 "Forest":"Barkskin, Spider Climb | Call Lightning, Plant Growth | Divination, Freedom of Movement | Commune with Nature, Tree Stride",
 "Grassland":"Invisibility, Pass without Trace | Daylight, Haste | Divination, Freedom of Movement | Dream, Insect Plague",
 "Mountain":"Spider Climb, Spike Growth | Lightning Bolt, Meld into Stone | Stone Shape, Stoneskin | Passwall, Wall of Stone",
 "Swamp":"Darkness, Melf's Acid Arrow | Water Walk, Stinking Cloud | Freedom of Movement, Locate Creature | Insect Plague, Scrying",
 "Underdark":"Spider Climb, Web | Gaseous Form, Stinking Cloud | Greater Invisibility, Stone Shape | Cloudkill, Insect Plague"}
sorc = {
 "aberrant-mind":"Arms of Hadar, Dissonant Whispers, Mind Sliver | Calm Emotions, Detect Thoughts | Hunger of Hadar, Sending | Evard's Black Tentacles, Summon Aberration | Rary's Telepathic Bond, Telekinesis",
 "clockwork-soul":"Alarm, Protection from Evil and Good | Aid, Lesser Restoration | Dispel Magic, Protection from Energy | Freedom of Movement, Summon Construct | Greater Restoration, Wall of Force"}

sub = {}
for k, s in cleric.items(): sub[f"cleric/{k}"] = {"grants": lv(C5, pairs(s)), "note": "Domain spells are always prepared and don't count against your prepared spells."}
sub["cleric/arcana"]["grants"].append({"level":1,"choose":2,"spellLevel":0,"lists":["wizard"],"label":"Arcane Initiate cantrips"})
sub["cleric/death"]["grants"].append({"level":1,"choose":1,"spellLevel":0,"schools":["Necromancy"],"label":"Reaper cantrip (necromancy, any class)"})
sub["cleric/grave"]["grants"].append({"level":1,"spells":["Spare the Dying"]})
sub["cleric/light"]["grants"].append({"level":1,"spells":["Light"]})
sub["cleric/nature"]["grants"].append({"level":1,"choose":1,"spellLevel":0,"lists":["druid"],"label":"Acolyte of Nature cantrip"})
for k, s in paladin.items(): sub[f"paladin/{k}"] = {"grants": lv(P5, pairs(s)), "note": "Oath spells are always prepared and don't count against your prepared spells."}
for k, s in artificer.items(): sub[f"artificer/{k}"] = {"grants": lv(R5, pairs(s)), "note": "Subclass spells are always prepared and don't count against your prepared spells."}
for k, s in ranger.items(): sub[f"ranger/{k}"] = {"grants": lv(R5, pairs(s)), "note": "These spells don't count against your spells known."}
sub["ranger/swarmkeeper"]["grants"].append({"level":3,"spells":["Mage Hand"]})
sub["druid/land"] = {"grants": [{"level":2,"choose":1,"spellLevel":0,"lists":["druid"],"label":"Bonus cantrip (Circle of the Land)"}]
    + [dict(g, ifChoice=f"s-land={t}") for t, s in land.items() for g in lv(D4, pairs(s))], "note": "Circle spells depend on your chosen land and are always prepared."}
sub["druid/spores"] = {"grants": [{"level":2,"spells":["Chill Touch"]}] + lv([2,3,5,7], pairs("Blindness/Deafness, Gentle Repose | Animate Dead, Gaseous Form | Blight, Confusion | Cloudkill, Contagion"))}
# Circle of Spores spell levels are 3/5/7/9 in the book; the cantrip comes at 2
sub["druid/spores"]["grants"] = [{"level":2,"spells":["Chill Touch"]}] + lv(D4, pairs("Blindness/Deafness, Gentle Repose | Animate Dead, Gaseous Form | Blight, Confusion | Cloudkill, Contagion"))
sub["druid/stars"] = {"grants": [{"level":2,"spells":["Guidance","Guiding Bolt"]}]}
sub["druid/wildfire"] = {"grants": lv([2,3,5,7,9], pairs("Burning Hands, Cure Wounds | Flaming Sphere, Scorching Ray | Plant Growth, Revivify | Aura of Life, Fire Shield | Flame Strike, Mass Cure Wounds"))}
for k, s in sorc.items(): sub[f"sorcerer/{k}"] = {"grants": lv(C5, pairs(s)), "note": "These spells don't count against your spells known."}
sub["sorcerer/divine-soul"] = {"extraLists": ["cleric"], "grants": [
  {"level":1,"ifChoice":"s-affinity=Good","spells":["Cure Wounds"]},{"level":1,"ifChoice":"s-affinity=Evil","spells":["Inflict Wounds"]},
  {"level":1,"ifChoice":"s-affinity=Law","spells":["Bless"]},{"level":1,"ifChoice":"s-affinity=Chaos","spells":["Bane"]},
  {"level":1,"ifChoice":"s-affinity=Neutrality","spells":["Protection from Evil and Good"]}], "note": "Divine Soul sorcerers can also learn cleric spells."}
sub["sorcerer/shadow-magic"] = {"grants": [{"level":3,"spells":["Darkness"]}]}
sub["warlock/celestial"] = {"grants": [{"level":1,"spells":["Light","Sacred Flame"]}]}
sub["warlock/undying"] = {"grants": [{"level":1,"spells":["Spare the Dying"]}]}
sub["rogue/arcane-trickster"] = {"grants": [{"level":3,"spells":["Mage Hand"],"counts":True,"note":"Counts as one of your cantrips."}]}
sub["fighter/arcane-archer"] = {"grants": [{"level":3,"choose":1,"spellLevel":0,"names":["Prestidigitation","Druidcraft"],"label":"Arcane Archer Lore cantrip"}]}
sub["bard/lore"] = {"grants": [{"level":6,"choose":2,"spellLevel":"max","label":"Additional Magical Secrets (any class)"}]}
sub["bard/spirits"] = {"grants": [{"level":3,"spells":["Guidance"]}]}
sub["monk/shadow"] = {"grants": [{"level":3,"spells":["Minor Illusion"]}]}
sub["barbarian/totem-warrior"] = {"grants": [{"level":3,"spells":["Beast Sense","Speak with Animals"],"note":"Rituals only."}]}

feats = {
 "magic-initiate": [{"choose":2,"spellLevel":0,"lists":["bard","cleric","druid","sorcerer","warlock","wizard"],"label":"Magic Initiate cantrips (all from one class)"},
                    {"choose":1,"spellLevel":1,"lists":["bard","cleric","druid","sorcerer","warlock","wizard"],"label":"Magic Initiate 1st-level spell (same class)"}],
 "strixhaven-initiate": [{"choose":2,"spellLevel":0,"lists":["bard","cleric","druid","sorcerer","warlock","wizard"],"label":"Strixhaven Initiate cantrips (your college's class)"},
                         {"choose":1,"spellLevel":1,"lists":["bard","cleric","druid","sorcerer","warlock","wizard"],"label":"Strixhaven Initiate 1st-level spell"}],
 "artificer-initiate": [{"choose":1,"spellLevel":0,"lists":["artificer"],"label":"Artificer Initiate cantrip"},{"choose":1,"spellLevel":1,"lists":["artificer"],"label":"Artificer Initiate 1st-level spell"}],
 "aberrant-dragonmark": [{"choose":1,"spellLevel":0,"lists":["sorcerer"],"label":"Aberrant Dragonmark cantrip"},{"choose":1,"spellLevel":1,"lists":["sorcerer"],"label":"Aberrant Dragonmark 1st-level spell"}],
 "ritual-caster": [{"choose":2,"spellLevel":1,"ritual":True,"lists":["bard","cleric","druid","sorcerer","warlock","wizard"],"label":"Ritual Caster rituals (from one class)"}],
 "spell-sniper": [{"choose":1,"spellLevel":0,"lists":["bard","cleric","druid","sorcerer","warlock","wizard"],"label":"Spell Sniper cantrip (needs an attack roll)"}],
 "fey-touched": [{"spells":["Misty Step"]},{"choose":1,"spellLevel":1,"schools":["Divination","Enchantment"],"label":"Fey Touched 1st-level spell (divination or enchantment)"}],
 "shadow-touched": [{"spells":["Invisibility"]},{"choose":1,"spellLevel":1,"schools":["Illusion","Necromancy"],"label":"Shadow Touched 1st-level spell (illusion or necromancy)"}],
 "telepathic": [{"spells":["Detect Thoughts"]}],
 "telekinetic": [{"spells":["Mage Hand"]}],
 "fey-teleportation": [{"spells":["Misty Step"]}],
 "drow-high-magic": [{"spells":["Detect Magic","Levitate","Dispel Magic"]}],
 "wood-elf-magic": [{"choose":1,"spellLevel":0,"lists":["druid"],"label":"Wood Elf Magic cantrip"},{"spells":["Longstrider","Pass without Trace"]}],
 "svirfneblin-magic": [{"spells":["Nondetection","Blindness/Deafness","Blur","Disguise Self"]}],
 "gift-of-the-metallic-dragon": [{"spells":["Cure Wounds"]}],
 "initiate-of-high-sorcery": [{"choose":1,"spellLevel":0,"label":"Initiate of High Sorcery cantrip (your moon's list)"},{"choose":1,"spellLevel":1,"label":"Initiate of High Sorcery 1st-level spell (your moon's list)"}]
}
doc = {
  "note": "Spell rules (5e 2014). 'grants' entries: {level, ifChoice, spells:[names]} are added automatically; {level, ifChoice, choose, spellLevel, lists, schools, ritual, names, label} are extra picks. Neither counts against class limits unless counts:true.",
  "classes": classes, "subclasses": sub, "feats": feats}
json.dump(doc, open("data/spellcasting.json", "w"), indent=1, ensure_ascii=False)
print(len(classes), "casters,", len(sub), "subclasses,", len(feats), "feats")
