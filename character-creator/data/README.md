# Data files

All options come from the JSON files in this folder. Edit them and reload; no code changes needed.
The page must run on a web server (opening `index.html` straight from disk can't read this folder).

A broken file shows an error naming the file. Other problems (unknown ability, a table missing a roll, duplicate ids) are listed under **Data file warnings** on the Welcome step and in the browser console.

Every entry can carry `"sample": true` (shows a small badge) and `"notes"` (your own comments; ignored by the page).

---

## settings.json

| Field | Type | Notes |
|---|---|---|
| `title` | string | Header title and browser tab |
| `subtitle` | string | Line under the title |
| `welcome` | string | Intro text on the Welcome step |
| `startingLevel.min` / `.max` | number | Range of level buttons (default 1–20) |
| `startingLevel.options` | array or null | Use instead of min/max to offer specific levels, e.g. `[1, 3, 5]`. A levelled-up character keeps any level from 1 to 20. |
| `startingLevel.default` | number or null | Pre-selected level |
| `startingLevel.note` | string | Hint under the heading |
| `abilities` | array | `{ "id": "STR", "name": "Strength" }` — ids used everywhere else |
| `lists` | object | Named option lists other files can point to with `"from": "list:skills"`. Starts with `skills`, `musicalInstruments`, `artisanTools`, `commonLanguages`; add your own. Language boxes suggest from `commonLanguages`. |
| `pointBuy` | object | `{ "base": 8, "min": 8, "max": 15, "points": 27, "costs": { "8": 0, … "15": 9 }, "note": "…" }` — every score from `min` to `max` needs a cost. Race and origin bonuses are added on top. |
| `proficiencyLabels` | object | Display names for proficiency categories, e.g. `"armor": "Armor & equipment"` |

---

## races.json

```
{
  "intro": "Text at the top of the Race step",
  "groups": [ { "id": "common", "name": "Common races" } ],
  "races":  [ race, race, … ]
}
```

### Race

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique, lowercase-with-hyphens. Saved progress uses it, so don't rename once players use it. |
| `name` | string | |
| `group` | string | A group `id` |
| `blurb` | string | Short flavor text |
| `images` | array, up to 2 | `{ "src", "alt", "caption", "credit" }`. `src` is relative to `index.html`, e.g. `images/races/elf-1.jpg`. The first is also the card picture. A missing file shows a placeholder with its path. |
| `abilityScoreIncrease` | object | See below |
| `age` | string | |
| `alignment` | string | |
| `size` | object | `{ "category": "Medium", "text": "4 to 5 feet tall" }` |
| `speed` | object | `{ "walk": 30, "climb": 0, "swim": 0, "fly": 0, "burrow": 0, "text": "note" }` — leave out any you don't need |
| `languages` | object | `{ "known": ["Common"], "choose": 1, "text": "note" }` — `choose` adds text boxes for extra languages |
| `features` | array | Any number of `{ "name", "text" }` |
| `proficiencies` | object | Fixed proficiencies the race grants, e.g. `{ "skills": ["Perception"], "tools": [] }`. Used so class picks don't double up. |
| `proficiencyChoices` | array | Skill or tool picks, e.g. `{ "id": "skills", "label": "Kenku Training: 2 skills", "count": 2, "from": [...] }` (or `"list:skills"`) |
| `tables` | array | Roll tables — see below |
| `subraces` | array | See below |
| `subraceRequired` | bool | Default `true` when there are subraces |
| `notes` | string | Shown at the bottom of the preview (e.g. "No traits on the World Anvil page yet") |
| `featChoice` | bool | On a race or subrace: gives a feat slot on the Feats step that must be a feat (Variant Human) |

Features can carry `"tag": "Variant"` (or any word) to show a small label next to them, e.g. optional or DM's-discretion traits.

### abilityScoreIncrease

```json
{
  "fixed":   { "CON": 2, "WIS": 1 },
  "choices": [
    { "id": "major", "label": "+2 to one ability", "count": 1, "amount": 2, "from": "any" },
    { "id": "minor", "label": "+1 to Dexterity or Wisdom", "count": 1, "amount": 1, "from": ["DEX", "WIS"] }
  ],
  "text": "Optional extra note"
}
```

`count` is how many abilities the player picks for that choice. One ability can't be used by two different choices, unless the choice has `"stack": true` (e.g. Dhampir's Physical Enhancement, which can land on an ability that already got +2).

### Roll tables

```json
{
  "id": "hunger",
  "name": "Hunger",
  "die": "d8",
  "required": true,
  "mode": "either",
  "text": "Shown above the table",
  "rows": [
    { "roll": "1",   "result": "Blood" },
    { "roll": "2-3", "result": "Warmth", "text": "Optional detail" }
  ]
}
```

- `mode`: `"either"` (roll or pick freely), `"roll"` (must roll; one roll, then locked), `"choose"` (pick only — no die shown, so it also works for plain pick-one lists like Draconic Ancestry or Half-Elf Versatility).
- `roll` can be one number or a range like `"2-3"`. Every number on the die needs a row — the warnings list says if one is missing.
- `required`: default `true`.

### Subraces

A subrace takes the same fields as a race. What it does with each:

| Field | Effect |
|---|---|
| `blurb` | Shown under the race's blurb |
| `abilityScoreIncrease`, `features`, `tables` | **Added** to the race's |
| `languages.known`, `languages.choose` | **Added** to the race's |
| `age`, `alignment`, `size.text`, `speed.text`, `languages.text` | **Added** as an extra line, tagged with the subrace name |
| `size.category`, each speed (`walk`, `climb`…) | **Replace** the race's value when given |
| `images` | **Replace** the race's images when given |
| `proficiencies`, `proficiencyChoices` | **Added** to the race's |

A subrace with `"replacesBase": true` ignores the base race entirely and uses only its own fields. Use it when a page lists a full alternate trait set under the subrace heading (Dankwood Goblin, the Orc variants, the UA Dragonborn).

### Rebuilding from World Anvil

`tools/races_from_worldanvil.py` rebuilds this file from the trait lists saved in `tools/wa/raw/`. Ability score increases, speeds hidden in feature text, skill/tool picks and pick-one tables are set in the OVERRIDES section at the top of the script.

---

## classes.json

```
{
  "intro": "Text at the top of the Class step",
  "classes": [ class, class, … ]
}
```

### Class

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique, lowercase-with-hyphens. Don't rename once players use it. |
| `name` | string | |
| `hitDie` | number | e.g. `10` for d10 |
| `blurb` | string | Short flavor text |
| `images` | array, up to 2 | Optional, same shape as race images |
| `abilityProficiencies` | array | Ability ids, e.g. `["STR", "CON"]` (the saving throws) |
| `proficiencies` | object | Fixed proficiencies by category: `{ "armor": [], "weapons": [], "tools": [], "skills": [] }` |
| `proficiencyChoices` | array | See below |
| `startingEquipment` | object | See below |
| `subclassLevel` | number | Level the subclass is chosen. Below it, the Subclass step is optional. |
| `subclassLabel` | string | What the class calls its subclass, e.g. "Primal Path" |
| `features` | array | Names only: `{ "level": 2, "name": "Reckless Attack" }`. Only those at or below the starting level are shown. |
| `choices` | array | Picks made on the Class features step — see below |
| `subclasses` | array | See below |
| `multiclass` | object | Rules for taking this class as a second (or third…) class — see below |

Top-level `sources` maps book codes (PHB, XGE, TCE…) to full names for the subclass panel.

### Subclass

`{ "id", "name", "source", "blurb", "images", "features", "choices" }` — `features` and `choices` work exactly like the class's.

### choices (Class features step)

```json
{ "id": "fighting-style", "label": "Fighting Style", "level": 1, "type": "pick", "count": 1, "options": ["Archery", "Defense"] }
{ "id": "invocations", "label": "Eldritch Invocations", "level": 2, "type": "pick",
  "count": { "2": 2, "5": 3, "7": 4 },
  "options": ["Armor of Shadows", { "name": "Thirsting Blade", "level": 5, "requires": "Pact of the Blade" }] }
{ "id": "expertise", "label": "Expertise", "level": 1, "type": "expertise", "count": { "1": 2, "6": 4 }, "extra": ["Thieves' tools"] }
{ "id": "familiar", "label": "Familiar", "level": 1, "type": "text", "optional": true, "hint": "The creature and its name" }
```

- `level`: the choice only appears at or above this starting level.
- `count`: a number, or `{ "level": count }` — the highest level at or below the starting level wins.
- Options can be plain names or `{ "name", "level", "requires", "note" }`. `level` and `requires` (another option's name, from any choice) grey the option out until met; `note` shows on hover.
- `type: "expertise"` offers the skills the character is proficient in (from class, race and origin), plus anything in `extra` they're proficient with.
- `notSameAs`: a choice key (`"c-<id>"` for class choices, `"s-<id>"` for subclass ones) whose picks can't be repeated here — used so Champion's second Fighting Style can't match the first.

### proficiencyChoices

```json
{ "id": "skills", "label": "Skills", "count": 2, "from": ["Athletics", "Perception", "Survival"] }
{ "id": "instrument", "label": "Musical instrument", "count": 1, "from": "list:musicalInstruments" }
```

Options the class already grants, or that the race or origin already gives, are greyed out.

### startingEquipment

```json
{
  "fixed": ["An explorer's pack", "Four javelins"],
  "choices": [
    { "id": "c1", "label": "Armor", "options": ["Chain mail", "Leather armor, a longbow and 20 arrows"] },
    { "id": "c2", "label": "Weapons", "options": [{ "label": "A martial weapon and a shield", "specify": "Which weapon?" }, "Two handaxes"] }
  ],
  "goldAlternative": "5d4 × 10 gp"
}
```

A choice with only one option is picked automatically. `goldAlternative` adds a "take gold instead" switch.

### multiclass

```json
"multiclass": {
  "requires": { "STR": 13, "DEX": 13 },
  "requiresAny": true,
  "proficiencies": { "armor": ["Light armor", "Medium armor", "Shields"], "weapons": ["Simple weapons", "Martial weapons"] },
  "proficiencyChoices": [{ "id": "skills", "label": "Skill", "count": 1, "from": ["Acrobatics", "Athletics"] }]
}
```

- `requires`: ability scores needed to multiclass into the class (and out of it, when it's the first class). All of them, or any one with `"requiresAny": true`. Unmet prerequisites are only flagged ("Check with your DM"); they never block a choice.
- `proficiencies` / `proficiencyChoices`: what the class gives when it **isn't** the character's first class. These replace the class's normal `proficiencies` and `proficiencyChoices`, which only the first class gets. Same formats as above.
- A class without `multiclass` can still be taken, with no prerequisites and no proficiencies (the data checks warn about it).

**How multiclassing works in the app:** the character level (Welcome step) is shared between classes. On the Class step, "Add another class" takes levels from the first class, which always keeps at least 1. The first class alone sets saving throws, starting equipment and full hit points at level 1. Every class has its own subclass, Class features choices and spell picks, each at that class's own level. Ability Score Improvements come from each class's features (labelled e.g. "Fighter 4"). Hit points add the average for every other level of every class.

### Rebuilding

`tools/build_classes.py` generated this file from the 2014 rules (PHB classes, Artificer, and official subclasses through Dragonlance). Rerunning it overwrites `classes.json`, so either keep editing the script, or edit the JSON directly and stop using the script.

---

## origins.json

Nations, each with the origins that belong to it. The player picks a nation, then one of its origins.

```
{
  "intro": "Text at the top of the Origin step",
  "nations": [ nation, nation, … ]
}
```

### Nation

| Field | Type | Notes |
|---|---|---|
| `id`, `name` | string | |
| `blurb` | string | Optional flavor text |
| `images` | array, up to 2 | Optional (a flag or map, say) |
| `abilityScoreIncrease` | array | `[{ "ability": "CON", "amount": 1 }]`. Use `"ability": "ANY"` to make the player choose; add `"label"` to change the prompt. (The race-style `{ "fixed", "choices" }` form works here too.) |
| `proficiencies` | object | `{ "skills": [], "tools": [], "other": [] }` — any category name works |
| `proficiencyChoices` | array | Optional, same shape as class choices: `{ "id", "label", "count", "from": [...] }` |
| `origins` | array | See below |

### Origin

| Field | Type | Notes |
|---|---|---|
| `id`, `name` | string | `id` only has to be unique within its nation |
| `region` | string | |
| `blurb` | string | Optional |
| `proficiencies` | object | Same shape as the nation's |
| `proficiencyChoices` | array | Optional. Used for "Navigator's Tools or Cartographer's Tools". |
| `boon` | object or string | `{ "name": "Storm Eyes", "text": "…" }`, or just the text |

Top-level `boonLabel` sets what the boon is called in the preview (currently "Bonuses and burdens").

---

## backgrounds.json

```
{
  "intro": "Text at the top of the Background step",
  "custom": { … },
  "backgrounds": [ background, … ]
}
```

### Background

| Field | Type | Notes |
|---|---|---|
| `id`, `name`, `blurb` | string | |
| `source` | string | Book code; cards are grouped by it, and top-level `sources` gives the full names |
| `images` | array, up to 2 | Optional |
| `proficiencies` | object | `{ "skills": [], "tools": [] }`. Skills here are greyed out in class picks (and vice versa). |
| `proficiencyChoices` | array | e.g. `{ "id": "tools", "label": "Tool", "count": 1, "from": "list:gamingSets" }` |
| `languages` | object | `{ "known": [], "choose": 1, "from": "list:commonLanguages", "text": "note" }`. `from` only sets suggestions. |
| `equipment` | array | Plain list of items |
| `feature` | string | The background feature's name |
| `grantsFeat` | string | A feat id; it appears as a fixed slot on the Feats step |
| `tables` | array | Extra roll tables (same format as race tables); the official ones are optional |
| `traits`, `ideals`, `bonds`, `flaws` | array | Each becomes a d6 (or dN) table the player can roll on, pick from, or replace with their own text. **Leave empty for free entry only** — the official backgrounds ship empty because the book tables aren't copied in. |
| `url` | string | "Read on Wikidot" link in the preview |
| `notes` | string | Shown in the preview |

`tools/build_feats_backgrounds.py` generated the official list (PHB, SCAG, Curse of Strahd, Van Richten's, Tomb of Annihilation, Ghosts of Saltmarsh, Wildemount, Eberron, Theros, Ravnica, Acquisitions Inc., Strixhaven, Witchlight, Spelljammer, Dragonlance, Bigby, Baldur's Gate, Planescape). Rerunning it overwrites this file but keeps your `custom` settings.

### custom

The "write your own" background.

| Field | Notes |
|---|---|
| `enabled` | `false` hides it |
| `name`, `blurb` | Card name and preview text |
| `languages` | How many new languages it grants (default 1) |
| `languageList` | Suggestions, e.g. `"list:commonLanguages"` |
| `languageText` | Hint above the language box |

A custom background asks for an optional name, the language(s), an equipment list, and a written trait, ideal, bond and flaw.

---

## feats.json

```
{
  "intro": "Text at the top of the Feats step",
  "asiLabel": "Ability Score Improvement",
  "asiMax": 20,
  "sources": { "PHB": "Player's Handbook", … },
  "feats": [ feat, … ]
}
```

### Feat

| Field | Type | Notes |
|---|---|---|
| `id`, `name`, `source` | string | |
| `prerequisite` | string | Shown to the player as written |
| `requires` | object | What the wizard enforces: `"race": ["elf", "elf/high-elf", "size:Small"]` (any one), `"ability": { "any": ["INT", "WIS"], "min": 13 }`, `"level": 4` (the slot's level), `"feat": "squire-of-solamnia"` (chosen in another slot or granted by the background). Spellcasting and proficiency prerequisites are text only for now. |
| `abilityIncrease` | object | Half-feats: `{ "amount": 1, "from": ["STR", "DEX"] }` or `"from": "any"`. The player picks where it goes if there's more than one option. |
| `repeatable` | bool | Can be taken in more than one slot (Elemental Adept) |
| `url` | string | "Read the rules" link |

### How the Feats step builds its slots

- A race or subrace with `featChoice: true` → one slot locked to "feat".
- A background with `grantsFeat` → one fixed slot showing that feat.
- Each class feature named "Ability Score Improvement" at or below the starting level → one slot where the player picks an ASI (two +1s, same ability twice for +2, capped at `asiMax`) or a feat.

Increases from ASIs and half-feats are added to the totals on the Ability scores step.

---

## alignments.json

```
{
  "intro": "Text at the top of the step",
  "footnote": "Text under the grid",
  "axes": {
    "order":    { "label", "question", "text", "ends": [ {id:"lawful",name,text}, {id:"neutral",…}, {id:"chaotic",…} ] },
    "morality": { "label", "question", "text", "ends": [ {id:"good",…}, {id:"neutral",…}, {id:"evil",…} ] }
  },
  "alignments": [ alignment, … ]
}
```

The `ends` lists set the grid's columns (order) and rows (morality), in that order.

### Alignment

| Field | Type | Notes |
|---|---|---|
| `id`, `abbr`, `name` | string | `abbr` is the big letters in the grid and shows in the header |
| `order`, `morality` | string | Which column and row it sits in (an `ends` id) |
| `blurb` | string | Shown in the preview, and under the grid on phones and tablets |
| `question` | string | Optional one-line motto shown in italics |
| `allowed` | bool | Set to `false` to grey it out for your campaign |
| `note` | string | Optional; shown on the greyed-out card (e.g. "Ask the DM first") and in the preview |

If the chosen race has alignment text, the step shows it above the grid as a reminder.

---

## Personal details (in settings.json)

```
"details": {
  "intro": "Text at the top of the step",
  "fields": [ { "id": "age", "label": "Age", "placeholder": "e.g. 27", "race": "age" }, … ]
}
```

| Field | Notes |
|---|---|
| `id`, `label` | Saved as `details.<id>` |
| `placeholder`, `hint` | Optional |
| `race` | `"age"` or `"size"`: shows the chosen race's age or size text under the field |
| `wide` | Spans the full width |
| `required` | Defaults to true; set `false` to make it optional |

---

## faith.json

```
{
  "intro": "…",
  "domainClass": "cleric",          // whose subclasses are divine domains
  "clericNeedsGod": true,           // false lets clerics pick "No patron god"
  "domainNote": "…",
  "noGod": { "enabled": true, "name", "blurb", "beliefLabel", "beliefHint" },
  "holySymbol": { "label", "text", "forms": [ {id, name, hint?, other?} ], "otherLabel", "describeLabel", "describeHint", "requiredWithoutGod": false },
  "pantheons": [ { "id", "name", "blurb" } ],
  "gods": [ god, … ]
}
```

### God

| Field | Type | Notes |
|---|---|---|
| `id`, `name` | string | |
| `titles` | array | Nicknames and titles; the first shows on the card |
| `parents` | array, 0–3 | God ids from this file, or plain text for parents who aren't gods here ("The Nameless Dark"). A god's children are listed in its preview automatically. |
| `pantheon` | string | A `pantheons` id; cards are grouped by it |
| `alignment` | string | An id from alignments.json (`lg`, `n`, `ce`…) |
| `domains` | array | Cleric subclass ids from classes.json: arcana, death, forge, grave, knowledge, life, light, nature, order, peace, tempest, trickery, twilight, war |
| `blurb` | string | |
| `images` | array | One image: `[{ "src": "images/gods/maresh.jpg", "alt": "…", "credit": "…" }]` |

**Clerics:** once a god is chosen, the Subclass step greys out the domains that god doesn't offer, and the Faith step marks the gods that offer the cleric's chosen domain with ✓. If the two disagree (say the player changes god after picking a domain), both steps show it as still needed.

**Holy symbol forms:** a form with `"other": true` asks the player to type what it is. Every form also gets an optional "Describe it" box.

The five gods and two pantheons that ship in this file are samples (`"sample": true` shows a badge). Replace them with your own.

---

## patrons.json

```
{
  "intro": "…",
  "patronClass": "warlock",
  "notWarlockText": "Shown to everyone else; the step counts as complete for them",
  "noPatronsText": "Shown if a subclass has no patrons listed yet (not blocking)",
  "spellsLabel": "Extra spells",
  "subclassRules": {
    "hexblade": { "kind": "weapon", "alignmentMustShareAxis": true, "alignmentText": "…" }
  },
  "patrons": [ patron, … ]
}
```

### Patron

| Field | Type | Notes |
|---|---|---|
| `id`, `name` | string | |
| `title` | string | Nickname or title |
| `subclass` | string | The warlock subclass id it belongs to: archfey, celestial, fathomless, fiend, genie, great-old-one, hexblade, undead, undying. Only patrons for the chosen subclass are shown. |
| `alignment` | string | An id from alignments.json |
| `spells` | array, up to 3 | Extra spell names granted to the character (not used for weapon patrons) |
| `statBlock` | object | Weapon patrons only: `{ "subtitle": "Weapon (rapier), legendary (requires attunement)", "stats": [ {label, value} ], "traits": [ {name, text} ] }` |
| `blurb`, `images` | | One image, same format as gods |

**Subclass rules:** a subclass listed in `subclassRules` with `"kind": "weapon"` shows a stat block instead of spells. With `"alignmentMustShareAxis": true`, the character's alignment must match the weapon on at least one scale (Lawful/Neutral/Chaotic or Good/Neutral/Evil). A Lawful Good character can take a Lawful Evil or Chaotic Good weapon, but not a Chaotic Neutral one. Weapons that don't match are greyed out on the Patron step; once a weapon is chosen, alignments that don't match are greyed out on the Alignment step. If they disagree anyway, both steps flag it.

Changing class or subclass clears the chosen patron. The data check warns about any warlock subclass with no patrons listed. The patrons that ship in this file are samples.

---

## factions.json

```
{
  "intro": "…",
  "rankText": "Explains raising rank on the Feats step",
  "rankChoiceLabel": "Faction rank",
  "noFaction": { "enabled": true, "name": "No faction", "blurb": "…" },
  "factions": [ faction, … ]
}
```

### Faction

| Field | Type | Notes |
|---|---|---|
| `id`, `name`, `blurb` | string | |
| `beliefs` | string or array | An array shows as a bulleted list |
| `leader`, `homeBase` | string | |
| `images` | array | Optional, up to 2 |
| `starterBonuses` | object | Ability increases for joining, same format as a race's `abilityScoreIncrease`: `{ "fixed": { "WIS": 1 }, "choices": [ { "id", "count", "amount", "from": ["STR","CON"] or "any", "label" } ] }` |
| `ranks` | array, 2–4 | `{ "name": "Wick", "benefits": [ … ] }`. Rank 1 is granted on joining. |

### Rank benefits

| `type` | Fields | Example |
|---|---|---|
| `proficiency` | `category` (skills, tools, armor, weapons, languages…), `items` | `{ "type": "proficiency", "category": "armor", "items": ["Medium armor"] }` |
| `proficiencyChoice` | `category`, `count`, `from` (array or `"list:skills"`), `label` | The player picks on the Faction step |
| `asi` | `fixed`, `choices` (as `starterBonuses`), `label` | `{ "type": "asi", "fixed": { "CHA": 1 } }` |
| `item` | `kind` (label, e.g. "Weapon", "Equipment", "Items"), `items` | `{ "type": "item", "kind": "Weapon", "items": ["Boarding cutlass"] }` |
| `spells` | a spell grant (see spellcasting.json below) | `{ "type": "spells", "spells": ["Misty Step"] }` or `{ "type": "spells", "choose": 1, "spellLevel": 0, "lists": ["druid"], "label": "…" }` |
| `action` | `name`, `timing`, `text` | `{ "type": "action", "name": "Vanish", "timing": "Reaction", "text": "…" }` |
| `feature` | `name`, `text` | Any other passive benefit |

**Raising rank:** every Ability Score Improvement slot on the Feats step gets a third option, "Faction rank", when the character is in a faction. Each slot spent that way raises the rank by one, up to the faction's last rank. The reached ranks' choices appear on the Faction step. Proficiencies from the faction grey out matching picks elsewhere, and ability increases show on the Ability scores step as "Faction". Switching to a faction with fewer ranks flags the extra slots; choosing "No faction" clears them.

**No faction:** `noFaction` can have its own `benefits` list in the same format as a rank (it ships with +1 to any ability, one skill and one martial weapon proficiency). Those apply when the player picks "No faction"; there are no ranks to raise.

The three factions that ship in this file are samples.

---

## spells.json

```
{
  "intro": "…",
  "levels": ["Cantrip", "1st", …, "9th"],
  "classLists": { "wizard": { "name": "Wizard", "class": "wizard" }, "eldritch-knight": { "name": "Eldritch Knight", "class": "fighter", "subclass": "eldritch-knight" }, … },
  "tags": { "UA": "Unearthed Arcana (playtest)" },
  "spells": [ spell, … ]
}
```

`classLists` decides the Class filter on the Spellcasting step and which list a character sees by default (matched on class, and subclass for Eldritch Knight and Arcane Trickster).

### Spell

| Field | Type | Notes |
|---|---|---|
| `id`, `name` | string | |
| `level` | number | 0 for cantrips |
| `school`, `castingTime`, `range`, `duration`, `components` | string | |
| `ritual`, `concentration` | bool | |
| `classes` | array | `classLists` ids |
| `description` | string | Effect text; blank lines split paragraphs. **Empty for now**; the preview links to Wikidot instead. |
| `higherLevels` | string | "At higher levels" text. Empty for now. |
| `source` | string | `"UA"` for playtest spells |
| `tag` | string | e.g. "Dunamancy", "Technomagic" |
| `url` | string | Wikidot page |

Custom spells: add an entry with any `id` and fill in what you like.

**Rebuilding:** `python3 -I tools/spells_from_wikidot.py <saved spells page.html> tools/spell_classes.txt > data/spells.json`. It reads a saved copy of dnd5e.wikidot.com/spells, takes the class lists from `tools/spell_classes.txt`, and keeps any `description` / `higherLevels` you've already filled in.

Lists used by factions and choices also include `martialWeapons` in settings.json.

---

## spellcasting.json

Built by `tools/build_spellcasting.py` (5e 2014 rules). Edit the JSON directly or the script and rerun it.

### classes

Keyed by class id, or `class/subclass` for subclass casters (`fighter/eldritch-knight`, `rogue/arcane-trickster`).

| Field | Notes |
|---|---|
| `ability` | Spellcasting ability |
| `type` | `known` (uses `known`), `prepared` (ability modifier + level × `levelFactor`, min 1, from level `start`), or `spellbook` (`spellbook.base` + `spellbook.perLevel` per level after 1st; also shows how many to prepare) |
| `cantrips`, `known`, `maxSpellLevel` | 20 numbers, one per class level |
| `caster` | How the class counts toward spell slots: `full`, `half` (Paladin, Ranger), `halfUp` (Artificer, rounds up), `third` (Eldritch Knight, Arcane Trickster) or `pact` (Warlock Pact Magic, kept separate). One spellcasting class uses its own slot table; two or more combine with the multiclass rules. |
| `list` | Which spell list to use, if not the class's own (Eldritch Knight uses `wizard`) |
| `schools`, `anySchoolAt` | Eldritch Knight / Arcane Trickster: leveled spells should be from these schools, except one more "any school" spell at each listed level |
| `offListAt` | Bard Magical Secrets: `{ "10": 2 }` = 2 spells from any class list from level 10 |
| `grants` | Spells this class gets regardless of subclass (Mystic Arcanum, Pact of the Tome, Blessed Warrior…) |

### Spell grants

The same format is used in `spellcasting.json` (`classes.*.grants`, `subclasses.*.grants`, `feats.*`), as `spellGrants` on any race, subrace, nation, origin or background, and as a faction benefit with `"type": "spells"`.

```
{ "spells": ["Light"], "level": 1 }                      ← added automatically
{ "choose": 2, "spellLevel": 0, "lists": ["wizard"], "label": "Arcane Initiate cantrips" }   ← extra picks
```

| Field | Notes |
|---|---|
| `level` | Level it's gained at (default 1): the class level for class and subclass grants, the character level for everything else |
| `ifChoice` | Only applies if a Class features choice was made: `"s-land=Forest"`, `"c-pact=Pact of the Tome"` (`c-` class choice id, `s-` subclass choice id) |
| `spells` | Granted spell names. They don't count against limits unless `"counts": true` (Arcane Trickster's Mage Hand) |
| `choose` | Number of extra picks; these get their own entry under "Choosing for" and don't count against class limits |
| `spellLevel` | `0` for cantrips, a number for an exact level, or `"max"` for any level the character can cast |
| `lists`, `schools`, `ritual`, `names` | Restrictions on the extra pick (any of the lists, any of the schools, rituals only, one of these names) |
| `label`, `note` | Shown to the player |

### How limits work on the Spellcasting step

- Each "Choosing for" entry shows how many are chosen against the limit. Fewer than the limit shows as still needed.
- Going over the limit, picking a spell above the castable level, or picking off-list is **allowed** but flagged in amber, so the DM can grant extras.
- Granted spells are added automatically, marked ★, and can't be picked again.
- Changing class clears the class's picks; changing subclass clears subclass picks.

---

## Equipment and Review steps

**Equipment** has no data file of its own. It gathers items from: the class's starting equipment (or the gold alternative), the background's `equipment` (or the custom background's list), faction `item` benefits for ranks reached, the holy symbol from the Faith step, and a Hexblade weapon patron. Players can add extra items (DM gifts, things bought with gold) in a free-text box.

**Review** summarizes everything and offers:

- **Level up:** adds one character level to one of the character's classes, or a first level in a new class (multiclassing). It's meant for a character loaded from a file: load it, level up, finish anything listed under "Still to finish", then save again. The note after levelling lists the new features and has a one-step **Undo**.
- **Save character (.erie):** a JSON file `{ "app": "erie-character-creator", "format": 1, "exported": "…", "setting": "…", "character": { …the saved state… } }`. Extra classes are saved in `character.multi`; files saved before multiclassing existed load as single-class characters. In the Claude preview the file is named `.erie.json`, because artifact downloads only allow common extensions; on your own server it's `.erie`. **Load character** (at the top of the page) accepts either, and asks before replacing the current character.
- **Character sheet (PDF):** built in the browser by a small PDF writer in `js/app.js` (no libraries, standard Helvetica).
- **Character sheet (text)** and **Copy sheet text**.

The sheet is built in one place (`buildSheet()` in js/app.js), so Review, the text file and the PDF always match. Derived numbers on it: proficiency bonus, ability modifiers, saving throws, skill bonuses (with expertise), average hit points, initiative, passive Perception, spell save DC and spell attack (one row per class when multiclassed), and spell slots.
