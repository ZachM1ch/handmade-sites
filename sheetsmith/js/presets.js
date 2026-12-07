/* Page sizes, game-inspired element presets, document factory and starter templates. */
(function () {
  'use strict';
  const SS = window.SS;

  SS.PAGE_SIZES = [
    { id: 'letter', name: 'US Letter', w: 612, h: 792 },
    { id: 'a4', name: 'A4', w: 595.28, h: 841.89 },
    { id: 'half-letter', name: 'Half Letter / Digest (5.5×8.5in)', w: 396, h: 612 },
    { id: 'a5', name: 'A5', w: 419.53, h: 595.28 },
    { id: 'trade', name: 'US Trade (6×9in)', w: 432, h: 648 },
    { id: 'b5', name: 'B5 (ISO)', w: 498.9, h: 708.66 },
    { id: 'pocket', name: 'Pocket (4.25×6.875in)', w: 306, h: 495 },
    { id: 'a6', name: 'A6', w: 297.64, h: 419.53 },
    { id: 'legal', name: 'US Legal', w: 612, h: 1008 },
    { id: 'tabloid', name: 'Tabloid (11×17in)', w: 792, h: 1224 },
    { id: 'a3', name: 'A3', w: 841.89, h: 1190.55 },
    { id: 'index5x8', name: 'Index Card 5×8in', w: 360, h: 576 },
    { id: 'index4x6', name: 'Index Card 4×6in', w: 288, h: 432 },
    { id: 'index3x5', name: 'Index Card 3×5in', w: 216, h: 360 },
    { id: 'tarot', name: 'Tarot Card (2.75×4.75in)', w: 198, h: 342 },
    { id: 'poker', name: 'Poker Card (2.5×3.5in)', w: 180, h: 252 },
    { id: 'square8', name: 'Square 8×8in', w: 576, h: 576 },
    { id: 'custom', name: 'Custom…', w: 0, h: 0 },
  ];

  /* Presets: real-world element patterns found across games. "games" is shown as a hint. */
  SS.PRESETS = [
    // d20 / fantasy
    { name: 'Character Header', type: 'fieldGrid', w: 552, h: 58, games: 'Most games', props: {} },
    { name: 'Ability Score (d20)', type: 'abilityScore', w: 62, h: 74, games: 'D&D 5e, Pathfinder, OSR clones', props: { label: 'Strength' } },
    { name: 'Armor Class Shield', type: 'statBox', w: 62, h: 72, games: 'd20 games', props: { label: 'Armor Class', shape: 'shield', labelPos: 'top' } },
    { name: 'Hit Points (heart)', type: 'resource', w: 110, h: 90, games: 'd20 games, many OSR', props: { label: 'Hit Points', shape: 'heart', fields: 'Current, Max' } },
    { name: 'Death Saves', type: 'multiTrack', w: 150, h: 36, games: 'D&D 5e', props: { rows: 'Successes | 3\nFailures | 3' } },
    { name: 'Spell Slots', type: 'multiTrack', w: 180, h: 150, games: 'D&D 5e, Pathfinder', props: { rows: '1st | 4\n2nd | 3\n3rd | 3\n4th | 3\n5th | 3\n6th | 2\n7th | 2\n8th | 1\n9th | 1', pre: true, preLabel: 'Total', shape: 'circle' } },
    { name: 'Skills + Proficiency', type: 'skillList', w: 160, h: 230, games: 'D&D 5e', props: {} },
    { name: 'Proficiency Ranks (TEML)', type: 'skillList', w: 200, h: 120, games: 'Pathfinder 2e', props: { items: 'Acrobatics (Dex)\nArcana (Int)\nAthletics (Str)\nCrafting (Int)\nDeception (Cha)\nDiplomacy (Cha)\nIntimidation (Cha)\nMedicine (Wis)', bubbles: 4, letters: 'T, E, M, L', shape: 'square', modPos: 'right' } },
    { name: 'Currency', type: 'fieldGroup', w: 230, h: 40, games: 'd20 games', props: { items: 'CP, SP, EP, GP, PP', shape: 'circle' } },
    { name: 'Weapons & Attacks', type: 'table', w: 320, h: 110, games: 'Most games', props: {} },
    { name: 'Spell List (prepared)', type: 'table', w: 340, h: 200, games: 'd20 games', props: { columns: 'Spell*4, Lvl, Time, Range, Notes*3', rows: 10, checkCol: true, checkLabel: 'Prep', rowStyle: 'zebra' } },
    { name: 'Conditions', type: 'checklist', w: 200, h: 90, games: 'D&D 5e, Pathfinder', props: {} },
    // Forged in the Dark
    { name: 'Stress (9 boxes)', type: 'track', w: 230, h: 24, games: 'Blades in the Dark & Forged in the Dark games', props: { label: 'Stress', count: 9, shape: 'square', mark: 'fill' } },
    { name: 'Trauma Conditions', type: 'checklist', w: 260, h: 34, games: 'Blades in the Dark', props: { items: 'Cold\nHaunted\nObsessed\nParanoid\nReckless\nSoft\nUnstable\nVicious', cols: 4, mark: 'fill', fontSize: 7 } },
    { name: 'Harm Levels', type: 'tiered', w: 260, h: 66, games: 'Blades in the Dark', props: {} },
    { name: 'Armor Uses', type: 'multiTrack', w: 110, h: 42, games: 'Blades in the Dark', props: { rows: 'Armor | 1\nHeavy | 1\nSpecial | 1', shape: 'square', mark: 'fill' } },
    { name: 'Action Ratings', type: 'dotRating', w: 130, h: 56, games: 'Blades in the Dark (with attribute XP)', props: { items: 'Hunt\nStudy\nSurvey\nTinker', dots: 4, split: 1, dotsLeft: true, mark: 'fill' } },
    { name: 'Progress Clocks ×3', type: 'clock', w: 210, h: 84, games: 'Forged in the Dark, PbtA fronts', props: { count: 3, segments: 4, label: 'Clock' } },
    { name: 'Load / Gear', type: 'checklist', w: 240, h: 130, games: 'Blades in the Dark', props: { items: 'Blade or Two\nThrowing Knives\nPistol\nA 2nd Pistol\nLarge Weapon [2]\nUnusual Weapon\nArmor [2]\n+Heavy [3]\nBurglary Gear\nClimbing Gear\nArcane Implements\nDocuments\nSubterfuge Supplies\nDemolition Tools [2]\nTinkering Tools\nLantern', cols: 2, shape: 'square', mark: 'fill' } },
    { name: 'Load Level', type: 'choice', w: 200, h: 30, games: 'Blades in the Dark', props: { title: 'Load', options: 'Light (3)\nNormal (5)\nHeavy (6)', cols: 3, shape: 'circle', mark: 'dot' } },
    // Fate
    { name: 'Aspects', type: 'fieldGrid', w: 300, h: 150, games: 'Fate Core / Condensed', props: { rows: 'High Concept\nTrouble\nAspect\nAspect\nAspect', labelPos: 'inside', line: 'box', gapY: 5 } },
    { name: 'Numbered Stress Track', type: 'track', w: 200, h: 34, games: 'Fate Core', props: { label: 'Physical', count: 4, numbers: 'custom', custom: '1, 2, 3, 4', numberPos: 'above', shape: 'square', mark: 'cross' } },
    { name: 'Consequences', type: 'tiered', w: 280, h: 76, games: 'Fate Core', props: { title: 'Consequences', tiers: '2 | Mild | 1\n4 | Moderate | 1\n6 | Severe | 1', noteW: 0, levelW: 18 } },
    { name: 'Skill Pyramid', type: 'tiered', w: 320, h: 90, games: 'Fate Core', props: { title: 'Skills', tiers: '+4 | Great | 1\n+3 | Good | 2\n+2 | Fair | 3\n+1 | Average | 4', levelW: 22, noteW: 0, rowLines: true } },
    { name: 'Refresh / Fate Points', type: 'statBox', w: 60, h: 64, games: 'Fate Core', props: { label: 'Refresh', shape: 'circle', labelPos: 'below' } },
    // d100
    { name: 'Characteristic ½ / ⅕', type: 'percentile', w: 96, h: 40, games: 'Call of Cthulhu 7e, BRP games', props: { label: 'STR' } },
    { name: 'Sanity 0–99', type: 'numberGrid', w: 320, h: 64, games: 'Call of Cthulhu', props: {} },
    { name: 'Status Flags', type: 'checklist', w: 300, h: 26, games: 'Call of Cthulhu', props: { items: 'Temp. Insane\nIndef. Insane\nMajor Wound\nUnconscious\nDying', cols: 5, shape: 'circle', mark: 'fill', fontSize: 6.5 } },
    { name: 'Hit Locations', type: 'hitLocations', w: 190, h: 230, games: 'RuneQuest / BRP, mech & vehicle games', props: {} },
    // OSR / slots
    { name: 'Paw / Body / Pack Slots', type: 'inventory', w: 300, h: 130, games: 'Mausritter', props: {} },
    { name: 'Numbered Item Slots', type: 'inventory', w: 220, h: 200, games: 'Knave, Cairn, slot-inventory OSR', props: { rows: 5, cols: 2, labels: '', gapAfter: '', usage: 0, numbered: true, shape: 'square' } },
    { name: 'Attributes (Max / Current)', type: 'statList', w: 160, h: 70, games: 'Mausritter, Cairn, Into the Odd', props: { items: 'STR\nDEX\nWIL', headers: 'Max, Current', boxShape: 'rounded' } },
    { name: 'Usage / Ammo Dots', type: 'track', w: 120, h: 20, games: 'Mausritter, OSR', props: { label: 'Uses', count: 3, shape: 'circle', mark: 'fill' } },
    // Storyteller / dots
    { name: 'Attribute Dots (9)', type: 'dotRating', w: 420, h: 50, games: 'World/Chronicles of Darkness', props: { items: 'Strength\nDexterity\nStamina\nCharisma\nManipulation\nComposure\nIntelligence\nWits\nResolve', cols: 3, dots: 5 } },
    { name: 'Health / Willpower Boxes', type: 'track', w: 200, h: 34, games: 'World of Darkness', props: { label: 'Health', labelPos: 'above', count: 10, shape: 'square', mark: 'slash' } },
    // Savage Worlds / dice traits
    { name: 'Die-Type Attributes', type: 'dieTrait', w: 260, h: 64, games: 'Savage Worlds, Cortex Prime', props: {} },
    { name: 'Wounds & Fatigue', type: 'multiTrack', w: 150, h: 36, games: 'Savage Worlds', props: { rows: 'Wounds | 3\nFatigue | 2', shape: 'circle', mark: 'cross' } },
    // PbtA
    { name: 'Moves with Descriptions', type: 'moves', w: 260, h: 200, games: 'Powered by the Apocalypse', props: {} },
    { name: 'Stat Line (row)', type: 'fieldGroup', w: 300, h: 46, games: 'PbtA, Mothership, Into the Odd', props: { items: 'Bold, Clever, Steady, Strange, Strong', shape: 'hexagon', labelPos: 'below' } },
    { name: 'XP Bubbles', type: 'track', w: 150, h: 20, games: 'PbtA, Forged in the Dark', props: { label: 'XP', count: 5, shape: 'circle', mark: 'fill' } },
    // Sci-fi / other
    { name: 'Stats & Saves (circles)', type: 'statList', w: 170, h: 80, games: 'Mothership', props: { items: 'Strength\nSpeed\nIntellect\nCombat', headers: 'Value', showHeaders: false, boxShape: 'circle', boxW: 26 } },
    { name: 'Condition Monitor', type: 'track', w: 120, h: 110, games: 'Shadowrun', props: { label: 'Physical', labelPos: 'above', count: 12, perRow: 3, group: 3, groupLabels: '-1, -2, -3, -4', shape: 'square', mark: 'cross' } },
    { name: 'Portrait', type: 'image', w: 140, h: 170, games: 'Most games', props: {} },
    { name: 'Hex Map Area', type: 'grid', w: 240, h: 180, games: 'Hexcrawls, starship & vehicle sheets', props: { pattern: 'hex', cell: 10 } },
  ];

  SS.newElement = function (type, x, y, props, size) {
    const def = SS.TYPES[type];
    const el = {
      id: SS.uid(), type, x: x || 0, y: y || 0, w: (size && size.w) || def.w, h: (size && size.h) || def.h,
      props: Object.assign({ name: '', tone: 'ink', lw: 0 }, SS.clone(def.d), props || {}), values: {},
    };
    return el;
  };
  SS.newPage = function (sizeId = 'letter', landscape = false) {
    const s = SS.PAGE_SIZES.find((p) => p.id === sizeId) || SS.PAGE_SIZES[0];
    return { id: SS.uid(), name: '', sizeId: s.id, w: landscape ? s.h : s.w, h: landscape ? s.w : s.h, elements: [] };
  };
  SS.newDoc = function (name = 'Untitled Sheet', sizeId = 'letter') {
    return { format: 'sheetsmith', version: 1, name, theme: SS.clone(SS.DEFAULT_THEME),
      settings: { grid: 6, snap: true, showGrid: true, margin: 30, guides: true, highlightFields: true }, pages: [SS.newPage(sizeId)] };
  };

  /* ---------------- templates ---------------- */
  const E = (type, x, y, w, h, props) => SS.newElement(type, x, y, props, { w, h });

  function showcase() {
    const doc = SS.newDoc('Element Showcase');
    const M = 30, gut = 16, cap = 22;
    let page = doc.pages[0], x = M, y = M, rowH = 0;
    const items = SS.PRESETS.map((p) => ({ name: p.name, games: p.games, type: p.type, w: p.w, h: p.h, props: p.props }));
    ['heading', 'text', 'frame', 'divider', 'textline', 'notes', 'dropdown', 'choice'].forEach((t) => {
      const d = SS.TYPES[t]; items.push({ name: d.name, games: 'Generic', type: t, w: d.w, h: d.h, props: {} });
    });
    page.elements.push(E('heading', M, M, 552, 30, { text: 'Element Showcase', style: 'bar', size: 15 }));
    y = M + 42;
    for (const it of items) {
      const w = Math.min(it.w, 552), h = it.h;
      if (x + Math.max(w, 110) > 612 - M + 0.1) { x = M; y += rowH + gut + cap; rowH = 0; }
      if (y + h + cap > 792 - M) {
        page = SS.newPage('letter'); doc.pages.push(page); x = M; y = M; rowH = 0;
      }
      page.elements.push(E(it.type, x, y, w, h, it.props));
      page.elements.push(E('text', x, y + h + 3, Math.max(w, 110), cap - 4, { text: it.name + ' — ' + it.games, size: 5.5, tone: 'muted' }));
      x += Math.max(w, 110) + gut; rowH = Math.max(rowH, h);
    }
    return doc;
  }

  function d20() {
    const doc = SS.newDoc('d20 Fantasy Hero');
    const p = doc.pages[0].elements;
    p.push(E('fieldGrid', 30, 28, 552, 58, {}));
    const ab = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
    ab.forEach((a, i) => p.push(E('abilityScore', 30, 100 + i * 82, 66, 76, { label: a, name: a.slice(0, 3).toLowerCase() })));
    p.push(E('statList', 108, 100, 150, 38, { items: 'Inspiration\nProficiency Bonus', headers: '', showHeaders: false, boxShape: 'rounded', boxW: 30 }));
    p.push(E('frame', 108, 146, 150, 104, { title: 'Saving Throws', titleStyle: 'bar' }));
    p.push(E('skillList', 114, 168, 138, 78, { items: 'Strength\nDexterity\nConstitution\nIntelligence\nWisdom\nCharisma' }));
    p.push(E('frame', 108, 258, 150, 326, { title: 'Skills', titleStyle: 'bar' }));
    p.push(E('skillList', 114, 280, 138, 298, {}));
    [['Armor Class', 'shield'], ['Initiative', 'rounded'], ['Speed', 'rounded'], ['Passive Perc.', 'rounded']].forEach(([l, s], i) =>
      p.push(E('statBox', 270 + i * 80, 100, 66, 72, { label: l, shape: s })));
    p.push(E('resource', 270, 182, 158, 82, { label: 'Hit Points', fields: 'Current, Max', shape: 'rounded' }));
    p.push(E('statBox', 436, 182, 66, 82, { label: 'Temp HP', shape: 'rounded' }));
    p.push(E('statBox', 512, 182, 70, 82, { label: 'Hit Dice', shape: 'rounded' }));
    p.push(E('multiTrack', 270, 274, 158, 38, { rows: 'Successes | 3\nFailures | 3' }));
    p.push(E('track', 436, 272, 146, 40, { label: 'Exhaustion', labelPos: 'above', count: 6, shape: 'circle', mark: 'fill', numbers: 'index', numberPos: 'inside' }));
    p.push(E('table', 270, 322, 312, 118, {}));
    p.push(E('notes', 270, 450, 312, 134, { title: 'Features & Traits', titlePos: 'bar', border: 'rounded', spacing: 13 }));
    p.push(E('fieldGroup', 30, 596, 228, 38, { items: 'CP, SP, EP, GP, PP', shape: 'circle' }));
    p.push(E('notes', 30, 640, 228, 124, { title: 'Equipment', spacing: 12 }));
    p.push(E('checklist', 270, 596, 142, 168, { cols: 1, fontSize: 7.5 }));
    p.push(E('fieldGrid', 422, 596, 160, 168, { rows: 'Personality Traits\nIdeals\nBonds\nFlaws', labelPos: 'inside', line: 'rounded', gapY: 4 }));
    const pg2 = SS.newPage('letter'); doc.pages.push(pg2);
    const q = pg2.elements;
    q.push(E('heading', 30, 28, 552, 28, { text: 'Spellcasting', style: 'bar', size: 14 }));
    q.push(E('fieldGroup', 30, 66, 360, 42, { items: 'Casting Class, Ability, Save DC, Attack Bonus', shape: 'rounded', labelPos: 'below' }));
    q.push(E('image', 440, 66, 142, 170, {}));
    q.push(E('multiTrack', 30, 118, 190, 140, { rows: '1st | 4\n2nd | 3\n3rd | 3\n4th | 3\n5th | 3\n6th | 2\n7th | 2\n8th | 1\n9th | 1', pre: true, preLabel: 'Total' }));
    q.push(E('notes', 232, 118, 196, 140, { title: 'Cantrips', spacing: 13 }));
    q.push(E('table', 30, 270, 552, 300, { columns: 'Spell*4, Lvl, Time, Range, Conc., Notes*4', rows: 16, checkCol: true, checkLabel: 'Prep', rowStyle: 'zebra' }));
    q.push(E('notes', 30, 582, 552, 180, { title: 'Backstory & Notes', titlePos: 'bar', border: 'rounded', spacing: 14 }));
    return doc;
  }

  function scoundrel() {
    const doc = SS.newDoc('Scoundrel (Stress & Clocks)');
    doc.theme.accent = '#3b4a2f'; doc.theme.font = 'serif'; doc.theme.labelTone = 'ink';
    const p = doc.pages[0].elements;
    p.push(E('heading', 30, 26, 552, 30, { text: 'Scoundrel', style: 'banner', size: 16, family: 'serif' }));
    p.push(E('fieldGrid', 30, 64, 552, 56, { rows: 'Name*2, Alias*2, Look*3\nHeritage, Background, Vice / Purveyor*2, Playbook' }));
    p.push(E('track', 30, 132, 262, 22, { label: 'Stress', count: 9, mark: 'fill' }));
    p.push(E('checklist', 30, 160, 262, 30, { items: 'Cold\nHaunted\nObsessed\nParanoid\nReckless\nSoft\nUnstable\nVicious', cols: 4, mark: 'fill', fontSize: 7 }));
    p.push(E('tiered', 30, 200, 262, 70, { title: 'Harm' }));
    p.push(E('multiTrack', 30, 280, 110, 44, { rows: 'Armor | 1\nHeavy | 1\nSpecial | 1', shape: 'square', mark: 'fill' }));
    p.push(E('clock', 150, 278, 60, 70, { label: 'Healing', segments: 4, nameField: false }));
    p.push(E('multiTrack', 218, 280, 74, 44, { rows: 'Coin | 4\nStash | 0', shape: 'square', mark: 'fill' }));
    p.push(E('moves', 30, 360, 262, 300, { cols: 1 }));
    p.push(E('track', 30, 670, 262, 20, { label: 'Playbook XP', count: 8, shape: 'diamond', mark: 'fill' }));
    p.push(E('notes', 30, 698, 262, 66, { title: 'Friends & Rivals', spacing: 12 }));
    const groups = [['Insight', 'Hunt\nStudy\nSurvey\nTinker'], ['Prowess', 'Finesse\nProwl\nSkirmish\nWreck'], ['Resolve', 'Attune\nCommand\nConsort\nSway']];
    groups.forEach(([g, items], i) => {
      const y = 132 + i * 86;
      p.push(E('track', 310, y, 130, 18, { label: g, count: 6, shape: 'square', mark: 'fill', size: 9 }));
      p.push(E('dotRating', 310, y + 22, 130, 56, { items, dots: 4, split: 1, dotsLeft: true }));
    });
    p.push(E('frame', 452, 132, 130, 250, { title: 'Bonus Die', titleStyle: 'inside', fill: 'tint', corner: 'rounded' }));
    p.push(E('text', 460, 160, 114, 110, { text: 'Push yourself (take 2 stress) or accept a bargain for +1d.\n\nTeamwork: assist, lead a group action, set up, or protect.', size: 7.5, family: 'serif' }));
    p.push(E('choice', 310, 396, 272, 30, { title: 'Load', options: 'Light (3)\nNormal (5)\nHeavy (6)', cols: 3 }));
    p.push(E('checklist', 310, 432, 272, 136, { items: SS.PRESETS.find((x) => x.name === 'Load / Gear').props.items, cols: 2, mark: 'fill' }));
    p.push(E('clock', 310, 578, 272, 92, { count: 4, segments: 6, label: 'Project' }));
    p.push(E('notes', 310, 682, 272, 82, { title: 'Notes', spacing: 12 }));
    return doc;
  }

  function pocketOSR() {
    const doc = SS.newDoc('Pocket OSR', 'half-letter');
    doc.settings.margin = 20;
    const p = doc.pages[0].elements;
    p.push(E('fieldGrid', 20, 20, 356, 52, { rows: 'Name*3, Level\nBackground*2, Birthsign, Coat' }));
    p.push(E('statList', 20, 82, 150, 66, { items: 'STR\nDEX\nWIL', headers: 'Max, Current', boxShape: 'rounded' }));
    p.push(E('resource', 182, 84, 90, 64, { label: 'HP', shape: 'heart', fields: 'Current, Max' }));
    p.push(E('fieldGroup', 284, 84, 92, 64, { items: 'Pips, XP', orient: 'column', labelPos: 'left', shape: 'underline', gap: 6 }));
    p.push(E('heading', 20, 158, 356, 18, { text: 'Inventory', style: 'underline', size: 10, align: 'left' }));
    p.push(E('inventory', 20, 182, 356, 150, {}));
    p.push(E('track', 20, 340, 200, 18, { label: 'Grit', count: 3, shape: 'circle', mark: 'fill' }));
    p.push(E('notes', 20, 366, 230, 226, { title: 'Notes', spacing: 13 }));
    p.push(E('image', 262, 366, 114, 120, { placeholder: 'Sketch' }));
    p.push(E('table', 262, 496, 114, 96, { columns: 'Hireling*3, HP', rows: 5, header: 'underline' }));
    return doc;
  }

  SS.TEMPLATES = [
    { id: 'blank-letter', name: 'Blank — US Letter', make: () => SS.newDoc('Untitled Sheet', 'letter') },
    { id: 'blank-a4', name: 'Blank — A4', make: () => SS.newDoc('Untitled Sheet', 'a4') },
    { id: 'blank-hl', name: 'Blank — Half Letter', make: () => SS.newDoc('Untitled Sheet', 'half-letter') },
    { id: 'showcase', name: 'Element Showcase (every element)', make: showcase },
    { id: 'd20', name: 'd20 Fantasy Hero (2 pages, Letter)', make: d20 },
    { id: 'scoundrel', name: 'Scoundrel — stress, harm & clocks (Letter)', make: scoundrel },
    { id: 'pocket', name: 'Pocket OSR — slot inventory (Half Letter)', make: pocketOSR },
  ];
})();
