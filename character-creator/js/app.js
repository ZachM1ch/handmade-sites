/* Character creation wizard — engine.
   Options come from data/*.json (see data/README.md). Styles live in css/style.css. */
(() => {
"use strict";

const FILES = {
  feats: "data/feats.json",
  settings: "data/settings.json",
  races: "data/races.json",
  classes: "data/classes.json",
  origins: "data/origins.json",
  backgrounds: "data/backgrounds.json",
  alignments: "data/alignments.json",
  faith: "data/faith.json",
  patrons: "data/patrons.json",
  factions: "data/factions.json",
  spells: "data/spells.json",
  spellcasting: "data/spellcasting.json"
};
const KEY = "charwizard-v3";

/* Steps and headings. A step without a view shows the "not built yet" placeholder. */
const STEPS = [
  { id: "welcome",    part: "Getting started",        title: "Welcome" },
  { id: "race",       part: "Part 1 · Core details",  title: "Race" },
  { id: "class",      part: "Part 1 · Core details",  title: "Class" },
  { id: "subclass",   part: "Part 1 · Core details",  title: "Subclass" },
  { id: "features",   part: "Part 1 · Core details",  title: "Class features" },
  { id: "origin",     part: "Part 1 · Core details",  title: "Origin" },
  { id: "background", part: "Part 1 · Core details",  title: "Background" },
  { id: "faction",    part: "Part 1 · Core details",  title: "Faction" },
  { id: "abilities",  part: "Part 1 · Core details",  title: "Ability scores", nav: "Abilities" },
  { id: "feats",      part: "Part 1 · Core details",  title: "Feats" },
  { id: "details",    part: "Part 2 · Flavor",        title: "Personal details", nav: "Details" },
  { id: "alignment",  part: "Part 2 · Flavor",        title: "Alignment" },
  { id: "patron",     part: "Part 2 · Flavor",        title: "Patron" },
  { id: "faith",      part: "Part 2 · Flavor",        title: "Faith" },
  { id: "spells",     part: "Part 3 · Spellcasting",  title: "Spellcasting", nav: "Spells" },
  { id: "equipment",  part: "Part 4 · Equipment",     title: "Equipment" },
  { id: "review",     part: "Finish",                 title: "Review" }
];

/* ---------- state ---------- */
const fresh = () => ({
  v: 3, step: 0, name: "", player: "", level: null, abil: {}, feats: {}, alignment: "", details: {}, patron: "", extraEquipment: "",
  faction: { id: "", asi: {}, prof: {} },
  spellPicks: {}, spellTarget: "", spellUI: { level: "", list: null, view: "", q: "" },
  faith: { god: "", symbol: "", symbolOther: "", symbolDesc: "", belief: "" },
  race: { id: "", sub: "", asi: {}, langs: [], tables: {}, prof: {} },
  cls: { id: "", sub: "", prof: {}, equip: {}, gold: false, feat: {} },
  origin: { nation: "", id: "", asi: {}, prof: {} },
  bg: { id: "", langs: [], tables: {}, persona: {}, prof: {}, custom: { name: "", equipment: "" } },
  multi: []   /* extra classes: { uid, id, sub, level, prof, feat }. The first class (cls) gets the levels these don't use. */
});
const freshMulti = uid => ({ uid, id: "", sub: "", level: 1, prof: {}, feat: {} });
function normalizeState(v) {
  if (!v || typeof v !== "object" || v.v !== 3) return null;
  const f = fresh(), out = Object.assign(f, v);
  ["race", "cls", "origin", "bg", "faith", "faction"].forEach(k => { out[k] = Object.assign(fresh()[k], v[k] || {}); });
  out.bg.custom = Object.assign(fresh().bg.custom, out.bg.custom || {});
  out.multi = (Array.isArray(v.multi) ? v.multi : []).filter(m => m && typeof m === "object")
    .map(m => Object.assign(freshMulti(""), m, { level: Math.max(1, Math.floor(+m.level) || 1) }));
  return out;
}
function load() { try { return normalizeState(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } }
let S = load() || fresh();
let D = null, WARN = [], sheetOpen = false;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } }

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const byId = (list, id) => (list || []).find(x => x.id === id);
const arr = v => (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]);
const wide = matchMedia("(min-width:1180px)");
const abilities = () => D.settings.abilities || [];
const abilityName = id => (byId(abilities(), id) || { name: id }).name;
const lists = () => D.settings.lists || {};
const resolveList = from => Array.isArray(from) ? from
  : typeof from === "string" && from.startsWith("list:") ? (lists()[from.slice(5)] || []) : [];
const profLabel = k => (D.settings.proficiencyLabels || {})[k] || k.charAt(0).toUpperCase() + k.slice(1);
const allProfs = p => Object.values(p || {}).flat();

function getPath(p) { return p.split(".").reduce((o, k) => (o == null ? undefined : o[k]), S); }
function setPath(p, v) {
  const ks = p.split("."); let o = S;
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
  o[ks[ks.length - 1]] = v;
}
function sized(list, n) { list.length = n; for (let i = 0; i < n; i++) if (list[i] == null) list[i] = ""; return list; }

function img(im, label) {
  if (!im || !im.src) return `<div class="ph"><span>${esc((label || "?")[0])}</span><small>No image yet</small></div>`;
  return `<img src="${esc(im.src)}" alt="${esc(im.alt || label)}" loading="lazy" data-ph="${esc(label)}">`;
}
function figs(images, label, placeholder) {
  const ims = (images || []).slice(0, 2);
  if (!ims.length && !placeholder) return "";
  return `<div class="figs${ims.length < 2 ? " one" : ""}">${(ims.length ? ims : [null]).map(im =>
    `<figure><div class="frame">${img(im, label)}</div>${im && (im.caption || im.credit) ? `<figcaption>${esc([im.caption, im.credit && "Art: " + im.credit].filter(Boolean).join(" · "))}</figcaption>` : ""}</figure>`).join("")}</div>`;
}
const field = (key, label, hint = "", extra = "") =>
  `<label class="field"><span>${label}</span><input type="text" data-k="${key}" value="${esc(getPath(key))}" autocomplete="off"${extra}>${hint ? `<em>${esc(hint)}</em>` : ""}</label>`;
const area = (key, label, hint = "") =>
  `<label class="field"><span>${label}</span><textarea data-k="${key}" rows="3">${esc(getPath(key))}</textarea>${hint ? `<em>${esc(hint)}</em>` : ""}</label>`;
const tag = t => ` <span class="tag">${esc(t)}</span>`;

/* a selectable card; shows a picture when the entry has images */
function optCard(act, x, meta, pressed, extra = "") {
  const im = (x.images || [])[0];
  return `<button type="button" class="card${im ? "" : " text-only"}" data-act="${act}" data-v="${esc(x.id)}" aria-pressed="${pressed}"${extra}>
    ${im ? `<span class="thumb">${img(im, x.name)}</span>` : ""}<b>${esc(x.name)}</b>${meta ? `<small>${esc(meta)}</small>` : ""}${x.sample ? '<i class="badge">sample</i>' : ""}</button>`;
}
const detailsBtn = name => `<button type="button" class="btn ghost details-btn" data-act="open-preview">View ${esc(name)} details</button>`;
const empty = what => ({ label: `${what} details`, html: `<div class="pv-empty">Select ${what.toLowerCase() === "origin" ? "an" : "a"} ${esc(what.toLowerCase())} to see its details here.</div>` });

/* ---------- ability score increases ----------
   Accepts either { fixed: {CON: 2}, choices: [...] } or [{ ability: "CON", amount: 1 }, { ability: "ANY", amount: 1 }]. */
function normalizeASI(a, srcId, from) {
  const out = { fixed: [], choices: [], text: "" };
  if (!a) return out;
  if (Array.isArray(a)) {
    a.forEach((x, i) => {
      if (String(x.ability).toUpperCase() === "ANY") out.choices.push({ key: `${srcId}.any${i}`, label: x.label || `+${x.amount} to an ability of your choice`, count: 1, amount: x.amount, from: "any", src: from });
      else out.fixed.push({ ability: x.ability, amount: x.amount, from });
    });
    return out;
  }
  Object.entries(a.fixed || {}).forEach(([ability, amount]) => out.fixed.push({ ability, amount, from }));
  (a.choices || []).forEach((c, i) => out.choices.push({ ...c, key: `${srcId}.${c.id || i}`, src: from }));
  out.text = a.text || "";
  return out;
}
function asiSummary(fixed, choices, text) {
  const total = {}, out = [];
  fixed.forEach(a => { total[a.ability] = (total[a.ability] || 0) + a.amount; });
  const ids = Object.keys(total);
  if (ids.length && ids.length === abilities().length && ids.every(k => total[k] === total[ids[0]])) out.push(`+${total[ids[0]]} to every ability`);
  else ids.forEach(k => out.push(`${abilityName(k)} ${total[k] >= 0 ? "+" : ""}${total[k]}`));
  choices.forEach(c => out.push(c.label || `+${c.amount} to ${c.count || 1} of your choice`));
  return (out.join(", ") || "None") + (text ? `. ${text}` : "");
}
function asiUI(scope, choices, store) {
  return choices.map(c => {
    const from = c.from === "any" || !c.from ? abilities().map(a => a.id) : c.from;
    const cur = arr(store[c.key]), n = c.count || 1;
    const taken = c.stack ? [] : choices.filter(x => x.key !== c.key && !x.stack).flatMap(x => arr(store[x.key]));
    return `<p class="hint">${esc(c.label || `+${c.amount} to ${n}`)}${n > 1 ? ` · ${cur.length} of ${n}` : ""}</p>
      <div class="chips">${from.map(id => `<button type="button" class="chip" data-act="asi" data-scope="${scope}" data-k="${esc(c.key)}" data-v="${esc(id)}" data-max="${n}" aria-pressed="${cur.includes(id)}"${taken.includes(id) ? " disabled" : ""}>${esc(abilityName(id))}</button>`).join("")}</div>`;
  }).join("");
}
const asiMissing = (choices, store) => choices.filter(c => arr(store[c.key]).length < (c.count || 1)).map(c => c.label || "Ability score increase");

/* ---------- roll tables (shared by races, backgrounds and personality) ---------- */
const dieSize = t => { const m = /d(\d+)/i.exec(t.die || ""); return m ? +m[1] : t.rows.length; };
const dieName = t => t.die || "d" + t.rows.length;
const rowLabel = (r, i) => String(r.roll ?? i + 1);
function rowForRoll(t, n) {
  return t.rows.findIndex((r, i) => { const [a, b] = rowLabel(r, i).split(/[-–]/).map(Number); return b ? n >= a && n <= b : n === a; });
}
function tableUI(scope, t, store, statePath) {
  const pick = store[t.key] || {};
  const mode = t.mode || "either", canPick = mode !== "roll", canRoll = mode !== "choose" && !(mode === "roll" && pick.rolled);
  const own = !!(t.allowOwn && pick.own);
  return `<h3>${esc(t.name)}${mode === "choose" ? "" : tag(dieName(t))}${t.required === false ? tag("optional") : ""}</h3>
    ${t.text ? `<p class="hint">${esc(t.text)}</p>` : ""}
    <div class="rtable">${t.rows.map((row, i) => {
      const inner = `<span class="n">${esc(rowLabel(row, i))}</span><span class="r">${esc(row.result)}</span>${row.text ? `<span class="d">${esc(row.text)}</span>` : ""}`;
      const on = !own && pick.row === i;
      return canPick ? `<button type="button" class="trow${on ? " is-picked" : ""}" data-act="trow" data-scope="${scope}" data-k="${esc(t.key)}" data-v="${i}" aria-pressed="${on}">${inner}</button>`
        : `<div class="trow${on ? " is-picked" : ""}">${inner}</div>`;
    }).join("")}</div>
    <div class="row">
      ${canRoll ? `<button type="button" class="btn ghost" data-act="roll" data-scope="${scope}" data-k="${esc(t.key)}">Roll ${esc(dieName(t))}</button>` : ""}
      ${t.allowOwn ? `<button type="button" class="chip" data-act="own" data-scope="${scope}" data-k="${esc(t.key)}" aria-pressed="${own}">Write my own</button>` : ""}
      ${!own && pick.row != null ? `<span class="rolled">${pick.rolled ? `Rolled ${pick.rolled}: ` : "Chosen: "}<b>${esc(t.rows[pick.row].result)}</b></span>` : ""}
    </div>
    ${own ? `<label class="field own"><span>Your ${esc(t.name.toLowerCase())}</span><textarea data-k="${statePath}.${esc(t.key)}.text" rows="2">${esc(pick.text || "")}</textarea></label>` : ""}`;
}
function tableMissing(t, store) {
  if (t.required === false) return false;
  const p = store[t.key] || {};
  return !(p.own ? String(p.text || "").trim() : p.row != null);
}
function tableValue(t, store) {
  const p = store[t.key] || {};
  return p.own ? String(p.text || "").trim() : p.row != null ? t.rows[p.row].result : "";
}
const miniTable = t => `<h3>${esc(t.name)}${t.mode === "choose" ? "" : tag(dieName(t))}</h3><table class="mini"><tbody>${t.rows.map((r, i) =>
  `<tr><td>${esc(rowLabel(r, i))}</td><td>${esc(r.result)}${r.text ? ` — ${esc(r.text)}` : ""}</td></tr>`).join("")}</tbody></table>`;

/* ---------- starting level ---------- */
function levelOptions() {
  const L = D.settings.startingLevel || {};
  if (Array.isArray(L.options) && L.options.length) return L.options;
  const out = []; for (let n = L.min || 1; n <= (L.max || 20); n++) out.push(n); return out;
}

/* ---------- races ----------
   Subraces ADD to lists (ability increases, features, languages, tables, text lines)
   and override single values they set (size category, individual speeds, images). */
const race = () => byId(D.races.races, S.race.id);
const subrace = () => { const r = race(); return r ? byId(r.subraces, S.race.sub) : null; };
const lines = (from, text) => (text ? [{ text, from }] : []);
const lineHTML = ls => ls.map(l => `<span>${esc(l.text)}${l.from ? tag(l.from) : ""}</span>`).join("<br>");

function mergedRace() {
  const r = race(); if (!r) return null;
  const s = subrace(), parts = !s ? [[r, null]] : s.replacesBase ? [[s, null]] : [[r, null], [s, s.name]];
  const m = {
    name: r.name, subName: s ? s.name : "", blurb: r.blurb || "", subBlurb: s ? s.blurb || "" : "",
    images: (s && s.images && s.images.length ? s.images : r.images || []).slice(0, 2),
    asiFixed: [], asiChoices: [], asiText: "", age: [], alignment: [], size: { category: "", lines: [] },
    speed: { lines: [] }, languages: { known: [], choose: 0, lines: [] }, features: [], tables: [],
    profs: {}, profChoices: [], notes: [r.notes, s && s.notes].filter(Boolean), featChoice: false,
    spellGrants: [...arr(r.spellGrants), ...arr(s && s.spellGrants)]
  };
  for (const [x, from] of parts) {
    const a = normalizeASI(x.abilityScoreIncrease, x.id, from);
    m.asiFixed.push(...a.fixed); m.asiChoices.push(...a.choices); if (a.text) m.asiText += (m.asiText ? " " : "") + a.text;
    m.age.push(...lines(from, x.age)); m.alignment.push(...lines(from, x.alignment));
    if (x.size) { if (x.size.category) m.size.category = x.size.category; m.size.lines.push(...lines(from, x.size.text)); }
    if (x.speed) { ["walk", "climb", "swim", "fly", "burrow"].forEach(k => { if (x.speed[k] != null) m.speed[k] = x.speed[k]; }); m.speed.lines.push(...lines(from, x.speed.text)); }
    if (x.languages) {
      (x.languages.known || []).forEach(l => { if (!m.languages.known.includes(l)) m.languages.known.push(l); });
      m.languages.choose += x.languages.choose || 0; m.languages.lines.push(...lines(from, x.languages.text));
    }
    (x.features || []).forEach(f => m.features.push({ ...f, from }));
    (x.tables || []).forEach(t => m.tables.push({ ...t, key: `${x.id}.${t.id}`, from }));
    Object.entries(x.proficiencies || {}).forEach(([k, v]) => { m.profs[k] = [...new Set([...(m.profs[k] || []), ...v])]; });
    (x.proficiencyChoices || []).forEach(c => m.profChoices.push({ ...c, key: `${x.id}.${c.id}`, src: from }));
    if (x.featChoice) m.featChoice = true;
  }
  return m;
}
function speedSummary(sp) {
  const o = []; if (sp.walk != null) o.push(`${sp.walk} ft`);
  ["climb", "swim", "fly", "burrow"].forEach(k => { if (sp[k]) o.push(`${k} ${sp[k]} ft`); });
  return o.join(", ");
}
/* languages the character already knows (for "new language" checks) */
function knownLanguages(except) {
  const m = mergedRace(), out = [];
  if (m) out.push(...m.languages.known);
  if (except !== "race") out.push(...S.race.langs.filter(Boolean));
  const b = bg();
  if (except !== "bg" && b && !b.custom) out.push(...((b.languages || {}).known || []));
  return out.map(x => x.trim().toLowerCase());
}

const raceGranted = () => { const m = mergedRace(); return m ? [...allProfs(m.profs), ...m.profChoices.flatMap(c => arr(S.race.prof[c.key]))] : []; };

/* ---------- classes ----------
   A character has a first class (S.cls) and any number of extra classes (S.multi). S.level is the character level;
   the first class gets whatever the extra classes don't use. Each "entry" below is one class with its own class level,
   choices and storage prefix: "" for the first class, "<uid>." for an extra one (spell picks, feat slots). */
const MAX_LEVEL = 20;
const classById = id => byId(D.classes.classes, id);
const multi = () => (Array.isArray(S.multi) ? S.multi : []);
const extraLevels = () => multi().reduce((t, m) => t + (m.level || 1), 0);
const lvl = () => S.level || 1;   /* character level */
function entryOf(st, first) {
  const c = classById(st.id), sc = c ? byId(c.subclasses, st.sub) : null;
  return { uid: first ? "" : st.uid, pre: first ? "" : st.uid + ".", st, c, sc, first,
    level: first ? Math.max(1, lvl() - extraLevels()) : Math.max(1, st.level || 1) };
}
const firstEntry = () => entryOf(S.cls, true);
const entries = () => [firstEntry(), ...multi().map(m => entryOf(m, false))];
const classEntries = () => entries().filter(e => e.c);   /* only those with a class picked */
const entryByUid = uid => entries().find(e => e.uid === (uid || "")) || null;
const isMulti = () => classEntries().length > 1;
const cls = () => classById(S.cls.id);
const subclass = () => firstEntry().sc;
const classLabel = (e, withSub = true) => `${e.c.name}${isMulti() ? ` ${e.level}` : ""}${withSub && e.sc ? ` (${e.sc.name})` : ""}`;
const classesText = (withSub = true) => classEntries().map(e => classLabel(e, withSub)).join(" / ");
const newUid = () => { let n = 1; while (multi().some(m => m.uid === "m" + n)) n++; return "m" + n; };
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/* forget an extra class's spell picks and feat slots (it was removed or changed) */
function dropEntryData(uid) {
  const re = new RegExp("^" + reEsc(uid + "."));
  Object.keys(S.spellPicks).forEach(k => { if (re.test(k)) delete S.spellPicks[k]; });
  Object.keys(S.feats).forEach(k => { if (re.test(k)) delete S.feats[k]; });
}
/* the extra classes can't push the first class below level 1: trim them, last first */
function clampLevels() {
  if (!Array.isArray(S.multi)) S.multi = [];
  if (S.level == null) return;
  let over = extraLevels() - (S.level - 1);
  for (let i = S.multi.length - 1; i >= 0 && over > 0; i--) { const m = S.multi[i], cut = Math.min(over, (m.level || 1) - 1); m.level = (m.level || 1) - cut; over -= cut; }
}

const optLabel = o => (typeof o === "string" ? o : o.label);
const optSpec = o => (typeof o === "string" ? "" : o.specify || "");
const subclassLater = e => !!(e.c.subclassLevel && S.level != null && e.level < e.c.subclassLevel);
const subclassNeeded = e => !!((e.c.subclasses || []).length && e.c.subclassRequired !== false && !subclassLater(e));

/* multiclassing: ability prerequisites ("" when met) and what an extra class grants */
function mcReqProblem(c) {
  const mc = c.multiclass || {}, req = mc.requires || {}, ks = Object.keys(req);
  if (!ks.length) return "";
  const ok = k => totalScore(k) >= req[k];
  if (mc.requiresAny ? ks.some(ok) : ks.every(ok)) return "";
  return ks.map(k => `${abilityName(k)} ${req[k]}`).join(mc.requiresAny ? " or " : " and ");
}
const profSource = e => (e.first ? e.c : e.c.multiclass || {});
const classFixedProfs = e => profSource(e).proficiencies || {};
const classProfChoices = e => arr(profSource(e).proficiencyChoices);
const entryGranted = e => [...allProfs(classFixedProfs(e)), ...classProfChoices(e).flatMap(pc => arr((e.st.prof || {})[pc.id]))];
const classGranted = () => classEntries().flatMap(entryGranted);

/* level-gated features and class choices; L is the class level */
const upTo = (list, L = lvl()) => (list || []).filter(f => (f.level || 1) <= L);
function featureList(list, label, L = lvl()) {
  const fs = upTo(list, L);
  return `<h3>${esc(label)}${tag("through level " + L)}</h3>${fs.length ? `<ul class="flist">${fs.map(f =>
    `<li><span class="lv">${f.level}</span>${esc(f.name)}</li>`).join("")}</ul>` : `<p class="hint">None yet at this level.</p>`}`;
}
const countAt = (c, L = lvl()) => {
  if (typeof c.count === "number") return c.count;
  let n = 0; Object.entries(c.count || {}).forEach(([l, v]) => { if (+l <= L) n = v; }); return n;
};
const optName = o => (typeof o === "string" ? o : o.name);
/* every class + subclass choice that applies at the entry's class level, with a storage key */
function classChoices(e = firstEntry()) {
  if (!e || !e.c) return [];
  return [...(e.c.choices || []).map(x => ({ ...x, key: "c-" + x.id, src: e.c.name })),
          ...(e.sc ? (e.sc.choices || []).map(x => ({ ...x, key: "s-" + x.id, src: e.sc.name })) : [])]
    .filter(x => (x.level || 1) <= e.level && (x.type === "text" || countAt(x, e.level) > 0));
}
const featOf = e => e.st.feat || (e.st.feat = {});
const chosenFeatValues = e => classChoices(e).flatMap(x => arr(featOf(e)[x.key]));
function optionBlocked(o, e) {
  if (typeof o === "string") return "";
  if (o.level && o.level > e.level) return `level ${o.level}`;
  if (o.requires && !chosenFeatValues(e).includes(o.requires)) return `needs ${o.requires}`;
  return "";
}
/* skills (and listed extras such as thieves' tools) the character is proficient in, for Expertise */
function expertiseOptions(x) {
  if (!classEntries().length) return [];
  const skills = lc(lists().skills || []);
  const have = [...classGranted(), ...otherGranted()];
  const out = [...new Set(have.filter(h => skills.has(String(h).toLowerCase())))];
  (x.extra || []).forEach(e => { if (lc(have).has(e.toLowerCase())) out.push(e); });
  return out.sort();
}
/* drop picks that no longer fit (level lowered, prerequisite removed, skill no longer proficient) */
function reconcileFeats() {
  classEntries().forEach(e => {
    const F = featOf(e);
    for (let pass = 0; pass < 3; pass++) classChoices(e).forEach(x => {
      if (x.type === "text") return;
      const valid = x.type === "expertise" ? expertiseOptions(x) : (x.options || []).filter(o => !optionBlocked(o, e)).map(optName);
      F[x.key] = arr(F[x.key]).filter(v => valid.includes(v)).slice(0, countAt(x, e.level));
    });
  });
}

/* ---------- origins ---------- */
const nation = () => byId(D.origins.nations, S.origin.nation);
const origin = () => { const n = nation(); return n ? byId(n.origins, S.origin.id) : null; };
const nationASI = () => { const n = nation(); return n ? normalizeASI(n.abilityScoreIncrease, n.id, null) : normalizeASI(null); };
/* proficiency choices on the nation and the origin, e.g. "Navigator's Tools or Cartographer's Tools" */
const originChoices = () => [nation(), origin()].filter(Boolean).flatMap(x =>
  (x.proficiencyChoices || []).map(c => ({ ...c, key: `${x.id}.${c.id}` })));
const originGranted = () => [...allProfs((nation() || {}).proficiencies), ...allProfs((origin() || {}).proficiencies),
  ...originChoices().flatMap(c => arr(S.origin.prof[c.key]))];
/* everything granted outside the class step: race + origin + background */
const otherGranted = () => [...raceGranted(), ...originGranted(), ...bgGranted(), ...factionGranted()];
const boonOf = o => (!o || !o.boon ? null : typeof o.boon === "string" ? { name: "", text: o.boon } : o.boon);
const boonLabel = () => D.origins.boonLabel || "Origin boon";
const lc = list => new Set(list.map(x => String(x).toLowerCase()));

/* ---------- backgrounds ---------- */
const CUSTOM_ID = "__custom";
const customCfg = () => D.backgrounds.custom || {};
const bg = () => {
  if (S.bg.id === CUSTOM_ID && customCfg().enabled !== false) return { id: CUSTOM_ID, custom: true, name: customCfg().name || "Custom background", blurb: customCfg().blurb || "" };
  return byId(D.backgrounds.backgrounds, S.bg.id);
};
const PERSONA = [["traits", "Personality trait"], ["ideals", "Ideal"], ["bonds", "Bond"], ["flaws", "Flaw"]];
const bgTables = () => { const b = bg(); return b && !b.custom ? (b.tables || []).map(t => ({ ...t, key: t.id })) : []; };
const personaTables = () => { const b = bg(); if (!b || b.custom) return [];
  return PERSONA.filter(([k]) => (b[k] || []).length).map(([k, name]) => ({ key: k, name, mode: "either", allowOwn: true, die: "d" + b[k].length,
    rows: b[k].map((r, i) => (typeof r === "string" ? { roll: String(i + 1), result: r } : r)) })); };
const bgLangCount = b => (b.custom ? customCfg().languages ?? 1 : ((b.languages || {}).choose || 0));
const bgLangList = b => resolveList(b.custom ? customCfg().languageList : (b.languages || {}).from);
const bgChoices = () => { const b = bg(); return b && !b.custom ? (b.proficiencyChoices || []).map(c => ({ ...c, key: c.id })) : []; };
const bgGranted = () => { const b = bg(); return b && !b.custom ? [...allProfs(b.proficiencies), ...bgChoices().flatMap(c => arr((S.bg.prof || {})[c.key]))] : []; };
const srcName = (doc, code) => ((doc || {}).sources || {})[code] || code;

/* class picks can't repeat something the origin already grants, or that an earlier class gives */
function reconcile() {
  clampLevels();
  const es = classEntries(); if (!es.length) return;
  const granted = lc(otherGranted());
  es.forEach(e => {
    if (!e.st.prof) e.st.prof = {};
    classProfChoices(e).forEach(pc => { e.st.prof[pc.id] = arr(e.st.prof[pc.id]).filter(x => !granted.has(x.toLowerCase())); });
    entryGranted(e).forEach(x => granted.add(String(x).toLowerCase()));
  });
  reconcileFeats();
  if (S.patron && !patron()) S.patron = "";
}

/* ---------- ability scores: point buy + bonuses from other steps ---------- */
const PB = () => Object.assign({ base: 8, min: 8, max: 15, points: 27, costs: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 } }, D.settings.pointBuy || {});
const baseScore = ab => { const p = PB(), v = S.abil[ab]; return typeof v === "number" ? Math.max(p.min, Math.min(p.max, v)) : p.base; };
const costOf = v => { const c = PB().costs[v]; return c == null ? Infinity : c; };
const pointsSpent = () => abilities().reduce((n, a) => n + costOf(baseScore(a.id)), 0);
const pointsLeft = () => PB().points - pointsSpent();
const modOf = v => Math.floor((v - 10) / 2);
const signed = n => (n >= 0 ? "+" : "−") + Math.abs(n);
/* ---------- feats & Ability Score Improvements ---------- */
const featById = id => byId(D.feats.feats, id);
const alignment = () => byId(D.alignments.alignments, S.alignment);

/* ---------- warlock patrons ---------- */
/* the warlock class, first or extra */
const patronEntry = () => classEntries().find(e => e.c.id === (D.patrons.patronClass || "warlock")) || null;
const isPatronClass = () => !!patronEntry();
const patronRule = () => { const e = patronEntry(); return (e && (D.patrons.subclassRules || {})[e.st.sub]) || {}; };
const patronsFor = () => { const e = patronEntry(); return e && e.st.sub ? D.patrons.patrons.filter(p => p.subclass === e.st.sub) : []; };
const patron = () => patronsFor().find(p => p.id === S.patron) || null;
/* Hexblade-style rule: the character's alignment must share its order or its morality with the patron's */
function sharesAxis(aId, bId) {
  const a = byId(D.alignments.alignments, aId), b = byId(D.alignments.alignments, bId);
  return !a || !b || a.order === b.order || a.morality === b.morality;
}
function patronAlignProblem(pId = S.patron, aId = S.alignment) {
  const p = patronsFor().find(x => x.id === pId);
  if (!p || !patronRule().alignmentMustShareAxis || !aId) return "";
  return sharesAxis(aId, p.alignment) ? "" : `${p.name} won't bond with a ${byId(D.alignments.alignments, aId).name} wielder`;
}
function statBlock(sb, name) {
  if (!sb) return "";
  return `<div class="statblock"><h4>${esc(name)}</h4>${sb.subtitle ? `<p class="sb-sub">${esc(sb.subtitle)}</p>` : ""}
    ${(sb.stats || []).length ? `<dl>${sb.stats.map(x => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join("")}</dl>` : ""}
    ${(sb.traits || []).map(t => `<p><b>${esc(t.name)}.</b> ${esc(t.text)}</p>`).join("")}</div>`;
}

/* ---------- spells ---------- */
const SPELLS = () => D.spells.spells;
let spellIndex = null, spellNameIndex = null;
const spellById = id => (spellIndex || (spellIndex = new Map(SPELLS().map(x => [x.id, x])))).get(id);
const spellByName = n => (spellNameIndex || (spellNameIndex = new Map(SPELLS().map(x => [x.name.toLowerCase(), x])))).get(String(n).toLowerCase());
const levelName = l => (D.spells.levels || [])[l] || `Level ${l}`;
const spellLine = sp => sp.level === 0 ? `${sp.school} cantrip` : `${levelName(sp.level)}-level ${sp.school.toLowerCase()}`;
const listName = id => ((D.spells.classLists || {})[id] || { name: id }).name;
const SC = () => D.spellcasting;
const abilityMod = a => Math.floor((totalScore(a) - 10) / 2);
const choiceIs = (cond, e = firstEntry()) => { const [k, v] = cond.split("="); return arr(featOf(e)[k]).includes(v); };
const castKey = (e = firstEntry()) => !e.c ? "" : SC().classes[`${e.c.id}/${e.st.sub}`] ? `${e.c.id}/${e.st.sub}` : SC().classes[e.c.id] ? e.c.id : "";
/* the class spell list that matches the class (class, or class + subclass for Eldritch Knight / Arcane Trickster) */
function ownSpellList(e = firstEntry()) {
  if (!e.c) return "";
  const cast = SC().classes[castKey(e)]; if (cast && cast.list) return cast.list;
  return Object.entries(D.spells.classLists || {}).find(([, L]) => L.class === e.c.id && (!L.subclass || L.subclass === e.st.sub))?.[0] || "";
}
/* one class's own picks: limits from the 2014 tables, at that class's level (multiclassed casters pick as if single-classed) */
function classTarget(e) {
  const c = SC().classes[castKey(e)]; if (!c) return null;
  const L = e.level, i = L - 1, sub = SC().subclasses[`${e.c.id}/${e.st.sub}`] || {};
  const cantrips = arr(c.cantrips)[i] || 0, maxLevel = arr(c.maxSpellLevel)[i] || 0;
  let spells = 0, prepared = null, what = "spells known";
  if (c.type === "known") spells = arr(c.known)[i] || 0;
  else if (c.type === "prepared") { spells = L < (c.start || 1) ? 0 : Math.max(1, abilityMod(c.ability) + Math.floor(L * (c.levelFactor || 1))); what = "prepared spells"; }
  else if (c.type === "spellbook") { spells = c.spellbook.base + c.spellbook.perLevel * (L - 1); prepared = Math.max(1, abilityMod(c.ability) + L); what = "spellbook"; }
  if (!cantrips && !spells) return null;
  const sum = at => Object.entries(at || {}).reduce((t, [l, n]) => t + (+l <= L ? n : 0), 0);
  return { key: e.pre + "class", kind: "class", uid: e.uid, cname: e.c.name, label: `${castKey(e).includes("/") && e.sc ? e.sc.name : e.c.name} ${what}`, cantrips, spells, maxLevel, prepared, type: c.type, ability: c.ability, levelFactor: c.levelFactor || 1,
    lists: [ownSpellList(e), ...arr(sub.extraLists)].filter(Boolean), offList: sum(c.offListAt), offListNote: c.offListNote,
    schools: c.schools, anySchool: arr(c.anySchoolAt).filter(l => l <= L).length, maxNote: c.maxNote, subNote: sub.note };
}
/* spell slots: one class uses its own table; several combine by the multiclass rules (Pact Magic stays separate) */
const SLOT_TABLE = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
function spellSlots() {
  const cs = classEntries().map(e => ({ e, t: (SC().classes[castKey(e)] || {}).caster })).filter(x => x.t);
  const shared = cs.filter(x => x.t !== "pact"), solo = shared.length === 1;
  const part = (t, L) => t === "full" ? L : t === "halfUp" ? Math.ceil(L / 2)
    : t === "half" ? (solo ? (L >= 2 ? Math.ceil(L / 2) : 0) : Math.floor(L / 2))
    : t === "third" ? (solo ? (L >= 3 ? Math.ceil(L / 3) : 0) : Math.floor(L / 3)) : 0;
  const cl = Math.min(MAX_LEVEL, shared.reduce((n, x) => n + part(x.t, x.e.level), 0)), p = cs.find(x => x.t === "pact");
  return { slots: cl ? SLOT_TABLE[cl - 1] : [], pact: p ? { n: p.e.level >= 17 ? 4 : p.e.level >= 11 ? 3 : p.e.level >= 2 ? 2 : 1, level: Math.min(5, Math.ceil(p.e.level / 2)) } : null };
}
/* every source of granted spells / extra picks: class options and subclass (for each class), feats, race, origin, background, faction, patron */
function spellSources() {
  const out = [], L = lvl();
  const add = (key, label, grants, e = null) => { if (arr(grants).length) out.push({ key, label, grants: arr(grants), e }); };
  classEntries().forEach(e => {
    add(e.pre + "class-opt", e.c.name, (SC().classes[e.c.id] || {}).grants, e);
    if (e.sc) add(e.pre + "subclass", e.sc.name, (SC().subclasses[`${e.c.id}/${e.st.sub}`] || {}).grants, e);
  });
  featSlots().forEach(sl => { const f = featById(slotFeat(sl)); if (f) add(`feat-${sl.id}`, `${f.name} (${sl.label})`, SC().feats[f.id] || f.spellGrants); });
  const m = mergedRace(); if (m) add("race", m.subName || m.name, m.spellGrants);
  if (nation()) add("nation", nation().name, nation().spellGrants);
  if (origin()) add("origin", origin().name, origin().spellGrants);
  if (bg() && !bg().custom) add("bg", bg().name, bg().spellGrants);
  activeSets().forEach(({ r, ri }) => add(`faction-r${ri}`, faction() ? `${faction().name}: ${r.name}` : (D.factions.noFaction || {}).name || "No faction",
    r.benefits.filter(b => b.type === "spells")));
  const p = patron(); if (p && patronRule().kind !== "weapon" && arr(p.spells).length) add("patron", p.name, [{ spells: p.spells }]);
  /* class and subclass grants go by that class's level; everything else by character level */
  return out.map(src => ({ ...src, grants: src.grants.map((g, gi) => ({ ...g, gi })).filter(g => (g.level || 1) <= (src.e ? src.e.level : L) && (!g.ifChoice || choiceIs(g.ifChoice, src.e || firstEntry()))) }));
}
/* everything the Spells step needs, worked out once per render */
function spellCtx() {
  const granted = [], targets = classEntries().map(classTarget).filter(Boolean);
  spellSources().forEach(src => src.grants.forEach(g => {
    if (g.spells) arr(g.spells).forEach(n => granted.push({ name: n, sp: spellByName(n), from: src.label, counts: !!g.counts, note: g.note, uid: src.e ? src.e.uid : "" }));
    if (g.choose) targets.push({ key: `${src.key}#${g.gi}`, kind: "choice", label: g.label || `${src.label}: choose ${g.choose}`, from: src.label,
      count: g.choose, spellLevel: g.spellLevel, lists: arr(g.lists), schools: arr(g.schools), ritual: !!g.ritual, names: arr(g.names).map(n => n.toLowerCase()) });
  }));
  const grantedIds = new Map(); granted.forEach(g => { if (g.sp && !grantedIds.has(g.sp.id)) grantedIds.set(g.sp.id, g); });
  const owner = new Map(); targets.forEach(t => picksOf(t.key).forEach(id => owner.set(id, t)));
  const cur = targets.find(t => t.key === S.spellTarget) || targets[0] || null;
  const cts = targets.filter(t => t.kind === "class");
  return { granted, grantedIds, targets, owner, cur, maxLevel: cts.length ? Math.max(...cts.map(t => t.maxLevel)) : 9 };
}
const picksOf = key => arr(S.spellPicks[key]);
const dropSpellPicks = re => Object.keys(S.spellPicks).forEach(k => { if (re.test(k)) delete S.spellPicks[k]; });
/* does a spell fit an extra-pick's rules? returns the problem or "" */
function choiceMisfit(t, sp, maxLevel) {
  if (t.names.length && !t.names.includes(sp.name.toLowerCase())) return `not one of ${t.names.length} allowed spells`;
  if (t.spellLevel === "max") { if (!sp.level) return "must be a leveled spell"; if (sp.level > maxLevel) return `above ${levelName(maxLevel)} level`; }
  else if (t.spellLevel !== undefined && sp.level !== t.spellLevel) return t.spellLevel === 0 ? "must be a cantrip" : `must be ${levelName(t.spellLevel)} level`;
  if (t.lists.length && !t.lists.some(l => arr(sp.classes).includes(l))) return `not on the ${t.lists.map(listName).join(" / ")} list`;
  if (t.schools.length && !t.schools.includes(sp.school.replace(/\s.*$/, ""))) return `must be ${t.schools.join(" or ").toLowerCase()}`;
  if (t.ritual && !sp.ritual) return "must be a ritual";
  return "";
}
/* counts and warnings for one target. Being under the limit is "still needed"; being over or off-list is only flagged */
function targetStatus(t, ctx) {
  const picks = picksOf(t.key).map(spellById).filter(Boolean), counts = [], warn = [], need = [];
  const line = (label, have, max) => { counts.push({ label, have, max }); if (have > max) warn.push(`${have - max} over your ${label.toLowerCase()} limit. Check with your DM.`); if (have < max) need.push(`${t.label}: choose ${max - have} more ${label.toLowerCase()}`); };
  if (t.kind === "class") {
    const extra = ctx.granted.filter(g => g.counts && g.sp && g.uid === t.uid).map(g => g.sp);
    const all = [...picks, ...extra];
    if (t.cantrips || all.some(x => !x.level)) line("Cantrips", all.filter(x => !x.level).length, t.cantrips);
    if (t.spells || all.some(x => x.level)) line(t.type === "spellbook" ? "Spellbook spells" : t.type === "prepared" ? "Prepared spells" : "Spells", all.filter(x => x.level).length, t.spells);
    const high = picks.filter(x => x.level > t.maxLevel);
    if (high.length) warn.push(`Above the highest level you can cast (${levelName(t.maxLevel)}): ${high.map(x => x.name).join(", ")}`);
    const off = picks.filter(x => !t.lists.some(l => arr(x.classes).includes(l)));
    if (off.length > t.offList) warn.push(`Not on your class list${t.offList ? ` (you can take ${t.offList} from other lists)` : ""}: ${off.map(x => x.name).join(", ")}`);
    if (t.schools) { const os = picks.filter(x => x.level && !t.schools.includes(x.school.replace(/\s.*$/, "")));
      if (os.length > t.anySchool) warn.push(`Only ${t.anySchool} of your spells can be outside ${t.schools.join(" and ").toLowerCase()}: ${os.map(x => x.name).join(", ")}`); }
  } else {
    line(t.count === 1 ? "Pick" : "Picks", picks.length, t.count);
    picks.forEach(x => { const why = choiceMisfit(t, x, ctx.maxLevel); if (why) warn.push(`${x.name}: ${why}`); });
  }
  return { counts, warn, need };
}
const spellListFilter = () => S.spellUI.list === null ? ownSpellList() : S.spellUI.list;
function spellsShown() {
  const lv = S.spellUI.level, list = spellListFilter();
  return SPELLS().filter(x => (lv === "" || x.level === +lv) && (!list || arr(x.classes).includes(list)));
}
const spellMatches = (sp, q) => !q || sp.name.toLowerCase().includes(q);
function pickState(sp, ctx) {
  const g = ctx.grantedIds.get(sp.id); if (g) return { state: "granted", by: g.from };
  const o = ctx.owner.get(sp.id); if (o) return { state: o === ctx.cur ? "mine" : "other", by: o.label };
  return { state: ctx.cur ? "free" : "none" };
}
function spellRow(sp, ctx) {
  const ps = pickState(sp, ctx), q = (S.spellUI.q || "").toLowerCase();
  const btn = ps.state === "none" ? "" : `<button type="button" class="srow-pick" data-act="spell-pick" data-v="${esc(sp.id)}" aria-pressed="${ps.state === "mine"}"${ps.state === "granted" || ps.state === "other" ? ` disabled title="${esc((ps.state === "granted" ? "Granted by " : "Chosen for ") + ps.by)}"` : ""} aria-label="${ps.state === "mine" ? "Remove" : "Add"} ${esc(sp.name)}">${ps.state === "free" ? "+" : ps.state === "granted" ? "★" : "✓"}</button>`;
  return `<div class="srow${S.spellUI.view === sp.id ? " is-viewing" : ""}${ps.state === "other" || ps.state === "granted" ? " is-owned" : ""}" data-filter-item="spell" data-name="${esc(sp.name.toLowerCase())}" data-spell="${esc(sp.id)}"${spellMatches(sp, q) ? "" : " hidden"}>
    <button type="button" class="srow-main" data-act="spell-view" data-v="${esc(sp.id)}"><b>${esc(sp.name)}</b>
      <span>${esc(sp.level === 0 ? "Cantrip" : levelName(sp.level))} · ${esc(sp.school)} · ${esc(sp.castingTime)}${sp.ritual ? " (ritual)" : ""}</span></button>${btn}</div>`;
}
const spellChips = list => `<div class="chips">${list.map(sp => `<button type="button" class="chip" data-act="spell-view" data-v="${esc(sp.id)}">${esc(sp.name)} <small class="why">${sp.level ? sp.level : "C"}</small></button>`).join("")}</div>`;
/* granted spells, the targets, and the current target's status; re-rendered on every pick */
function spellTopHTML(ctx) {
  let h = "";
  if (ctx.granted.length) {
    const bySrc = {}; ctx.granted.forEach(g => (bySrc[g.from] = bySrc[g.from] || []).push(g));
    h += `<h3>Granted spells</h3><p class="hint">Added automatically. These don't count against your limits unless noted.</p>
      ${Object.entries(bySrc).map(([from, gs]) => `<p class="sub-h">${esc(from)}</p><div class="chips">${gs.map(g => g.sp
        ? `<button type="button" class="chip granted" data-act="spell-view" data-v="${esc(g.sp.id)}">★ ${esc(g.sp.name)}${g.counts ? ' <small class="why">counts</small>' : ""}</button>`
        : `<span class="chip granted" title="Not in spells.json">${esc(g.name)}</span>`).join("")}</div>`).join("")}`;
  }
  if (!ctx.targets.length) return h + `<div class="empty"><p>You don't have any spells to choose${ctx.granted.length ? " beyond the ones granted above" : ""}.</p><p class="hint">You can still browse the full list.</p></div>`;
  h += `<h3>Choosing for</h3><div class="chips tgts">${ctx.targets.map(t => {
    const st = targetStatus(t, ctx), over = st.warn.length, under = st.need.length;
    return `<button type="button" class="chip tgt${over ? " over" : under ? " under" : " ok"}" data-act="spell-target" data-v="${esc(t.key)}" aria-pressed="${t === ctx.cur}">${esc(t.label)} <small class="why">${st.counts.map(c => `${c.have}/${c.max}`).join(" · ")}</small></button>`; }).join("")}</div>`;
  const t = ctx.cur, st = targetStatus(t, ctx), picks = picksOf(t.key).map(spellById).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  const rules = t.kind === "class"
    ? [t.maxLevel ? `Up to ${levelName(t.maxLevel)}-level spells` : "No spell slots yet", t.prepared ? `prepare ${t.prepared} each day from your spellbook` : "",
       t.type === "prepared" ? `prepared = ${abilityName(t.ability)} modifier + ${t.levelFactor === 1 ? "level" : "half level"}` : "",
       t.lists.length ? `from the ${t.lists.map(listName).join(" and ")} list` : "", t.schools ? `mostly ${t.schools.join(" and ").toLowerCase()} (${t.anySchool} from any school)` : ""].filter(Boolean).join(" · ")
    : [t.spellLevel === 0 ? "Cantrips" : t.spellLevel === "max" ? "Any level you can cast" : t.spellLevel !== undefined ? `${levelName(t.spellLevel)}-level` : "", t.lists.length ? `${t.lists.map(listName).join(", ")} list${t.lists.length > 1 ? "s" : ""}` : "any class",
       t.schools.length ? t.schools.join(" or ") : "", t.ritual ? "rituals only" : "", t.names.length ? `one of: ${t.names.join(", ")}` : ""].filter(Boolean).join(" · ");
  h += `<div class="sstatus${st.warn.length ? " over" : ""}"><h4>${esc(t.label)}</h4>
    <p class="scounts">${st.counts.map(c => `<span class="${c.have > c.max ? "over" : c.have < c.max ? "under" : "ok"}">${esc(c.label)} <b>${c.have} / ${c.max}</b></span>`).join("")}</p>
    <p class="hint">${esc(rules)}</p>${t.maxNote ? `<p class="hint">${esc(t.maxNote)}</p>` : ""}${t.kind === "class" && t.subNote ? `<p class="hint">${esc(t.subNote)}</p>` : ""}
    ${st.warn.length ? `<ul class="swarn">${st.warn.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
    ${picks.length ? spellChips(picks) : `<p class="hint">Nothing chosen yet. Use + on a spell below.</p>`}</div>`;
  return h;
}
/* update rows, top section and preview without re-rendering the whole list (keeps search and scroll) */
function refreshSpells() {
  const ctx = spellCtx(), top = $("spell-top"); if (top) top.innerHTML = spellTopHTML(ctx);
  document.querySelectorAll(".srow[data-spell]").forEach(r => { const sp = spellById(r.dataset.spell); if (sp) r.outerHTML = spellRow(sp, ctx); });
  renderPreview(); renderNav(); renderNeed(); renderHeader(); save();
}
/* move the filters to suit a target: its list and level */
function filtersFor(t) {
  if (!t) return;
  /* null = the first class's own list; an extra class's target names its list */
  S.spellUI.list = t.kind === "class" ? (t.uid ? t.lists[0] || "" : null) : t.lists.length === 1 ? t.lists[0] : "";
  S.spellUI.level = t.kind === "choice" && typeof t.spellLevel === "number" ? String(t.spellLevel) : "";
}

/* ---------- faith ---------- */
const NO_GOD = "__none";
const godById = id => byId(D.faith.gods, id);
const god = () => godById(S.faith.god);
const noGod = () => S.faith.god === NO_GOD && D.faith.noGod && D.faith.noGod.enabled !== false;
/* the cleric class, first or extra */
const domainEntry = () => classEntries().find(e => e.c.id === (D.faith.domainClass || "cleric")) || null;
const isDomainClass = () => !!domainEntry();
const domainName = id => { const c = byId(D.classes.classes, D.faith.domainClass || "cleric"), sc = c && byId(c.subclasses, id); return sc ? sc.name.replace(/ Domain$/, "") : id; };
const parentName = p => { const g = godById(p); return g ? g.name : p; };
/* the cleric's domain must be one of the god's: returns the problem, or "" */
function domainProblem() {
  const e = domainEntry(); if (!e) return "";
  if (D.faith.clericNeedsGod !== false && noGod()) return `${e.c.name}s need a god to draw power from`;
  const g = god();
  if (g && e.sc && !(g.domains || []).includes(e.sc.id)) return `${e.sc.name} isn't one of ${g.name}'s domains`;
  return "";
}
/* the slots the Feats step shows: race feat (Variant Human), background feat, then one per ASI level reached in each class.
   An extra class's slot ids start with its uid. Its "level" (for feat prerequisites) assumes the first class's levels came first. */
function featSlots() {
  const out = [], m = mergedRace(), b = bg(), many = isMulti(), firstL = firstEntry().level;
  if (m && m.featChoice) out.push({ id: "race", label: m.subName || m.name, level: 1, featOnly: true, note: "Your race grants a feat." });
  if (b && b.grantsFeat && featById(b.grantsFeat)) out.push({ id: "bg", label: b.name, level: 1, fixedFeat: b.grantsFeat, note: "Your background grants this feat." });
  classEntries().forEach(e => upTo(e.c.features, e.level).filter(f => /^Ability Score Improvement/i.test(f.name)).forEach(f =>
    out.push({ id: e.pre + "asi-" + f.level, label: many ? `${e.c.name} ${f.level}` : `Level ${f.level}`, level: e.first ? f.level : firstL + f.level })));
  return out;
}
const slotState = id => S.feats[id] || (S.feats[id] = {});
const slotFeat = sl => sl.fixedFeat || (slotState(sl.id).mode === "feat" || sl.featOnly ? slotState(sl.id).feat : "");
const featsChosen = exceptId => featSlots().filter(sl => sl.id !== exceptId).map(slotFeat).filter(Boolean);
function featBlocked(f, sl) {
  const r = f.requires || {};
  if (r.race) {
    const m = mergedRace(), sizePick = (mergedRace() || { tables: [] }).tables.find(t => t.id === "size");
    const small = m && (m.size.category === "Small" || (sizePick && tableValue(sizePick, S.race.tables) === "Small"));
    const ok = r.race.some(tok => tok === "size:Small" ? small : tok.includes("/") ? tok === `${S.race.id}/${S.race.sub}` : tok === S.race.id);
    if (!ok) return "race";
  }
  if (r.level && sl.level < r.level) return `level ${r.level}`;
  if (r.ability && !r.ability.any.some(a => totalScore(a) >= r.ability.min)) return `${r.ability.any.join(" or ")} ${r.ability.min}`;
  if (r.feat && !featsChosen(sl.id).includes(r.feat)) return `needs ${(featById(r.feat) || { name: r.feat }).name}`;
  if (!f.repeatable && featsChosen(sl.id).includes(f.id)) return "taken";
  return "";
}
const featAsiFrom = f => (!f || !f.abilityIncrease ? [] : f.abilityIncrease.from === "any" ? abilities().map(a => a.id) : f.abilityIncrease.from);
function slotBonuses(sl) {
  const st = slotState(sl.id), by = {};
  if (!sl.fixedFeat && !sl.featOnly && st.mode === "asi") arr(st.asi).forEach(a => { if (a) by[a] = (by[a] || 0) + 1; });
  const f = featById(slotFeat(sl));
  if (f && f.abilityIncrease) { const from = featAsiFrom(f), a = from.length === 1 ? from[0] : st.featAsi; if (a) by[a] = (by[a] || 0) + f.abilityIncrease.amount; }
  return by;
}

/* ---------- factions ---------- */
const NO_FACTION = "__none";
const faction = () => byId(D.factions.factions, S.faction.id);
const noFaction = () => S.faction.id === NO_FACTION;
/* ASI slots on the Feats step spent on a rank, in level order */
const rankSlots = () => faction() ? featSlots().filter(sl => !sl.fixedFeat && !sl.featOnly && slotState(sl.id).mode === "rank") : [];
const factionRank = () => { const f = faction(); return f ? Math.min(f.ranks.length, 1 + rankSlots().length) : 0; };
const reachedRanks = () => { const f = faction(); return f ? f.ranks.slice(0, factionRank()).map((r, ri) => ({ r, ri })) : []; };
const benefitKey = (ri, bi) => `${S.faction.id}.r${ri}.b${bi}`;
/* benefit sets that currently apply: reached ranks, or the "No faction" benefits */
const activeSets = () => faction() ? reachedRanks() : noFaction() ? [{ r: { benefits: (D.factions.noFaction || {}).benefits || [] }, ri: 0 }] : [];
const starterASI = () => { const f = faction(); return normalizeASI(f && f.starterBonuses, f ? f.id + ".start" : "", null); };
const rankASI = (b, ri, bi) => normalizeASI(b, benefitKey(ri, bi), null);
function factionASI() {
  const out = { fixed: [...starterASI().fixed], choices: [...starterASI().choices] };
  activeSets().forEach(({ r, ri }) => r.benefits.forEach((b, bi) => { if (b.type === "asi") { const A = rankASI(b, ri, bi); out.fixed.push(...A.fixed); out.choices.push(...A.choices); } }));
  return out;
}
const factionProfChoices = () => activeSets().flatMap(({ r, ri }) => r.benefits.map((b, bi) => ({ b, bi }))
  .filter(x => x.b.type === "proficiencyChoice").map(({ b, bi }) => ({ ...b, key: benefitKey(ri, bi) })));
const factionGranted = () => [
  ...activeSets().flatMap(({ r }) => r.benefits.filter(b => b.type === "proficiency" && b.category !== "languages").flatMap(b => b.items || [])),
  ...factionProfChoices().flatMap(c => arr(S.faction.prof[c.key]))];
/* one benefit, as plain text (preview) or with its choices (Faction step, ranks already reached) */
function benefitHTML(b, ri, bi, live) {
  const label = b.label ? `<b>${esc(b.label)}:</b> ` : "";
  switch (b.type) {
    case "proficiency": return `<li><b>${esc(profLabel(b.category))}:</b> ${esc((b.items || []).join(", "))}</li>`;
    case "proficiencyChoice": {
      const opts = resolveList(b.from), n = b.count || 1, key = benefitKey(ri, bi);
      const head = `<b>${esc(b.label || profLabel(b.category))}:</b> choose ${n}${live ? ` · ${arr(S.faction.prof[key]).length} of ${n} chosen` : ` from ${esc(opts.length > 10 ? `${opts.length} options` : opts.join(", "))}`}`;
      if (!live) return `<li>${head}</li>`;
      const cur = arr(S.faction.prof[key]);
      const taken = lc([...raceGranted(), ...originGranted(), ...bgGranted(), ...classGranted(),
        ...activeSets().flatMap(({ r }) => r.benefits.filter(x => x.type === "proficiency").flatMap(x => x.items || [])),
        ...factionProfChoices().filter(x => x.key !== key).flatMap(x => arr(S.faction.prof[x.key]))]);
      return `<li>${head}<div class="chips">${opts.map(o => `<button type="button" class="chip" data-act="fprof" data-k="${esc(key)}" data-v="${esc(o)}" data-max="${n}" aria-pressed="${cur.includes(o)}"${taken.has(o.toLowerCase()) && !cur.includes(o) ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div></li>`;
    }
    case "asi": {
      const A = rankASI(b, ri, bi);
      const fixed = A.fixed.map(f => `+${f.amount} ${abilityName(f.ability)}`).join(", ");
      const ch = A.choices.map(c => c.label || `+${c.amount} to ${c.count || 1} ability of your choice`).join("; ");
      return `<li><b>${esc(b.label || "Ability Score Increase")}:</b> ${esc([fixed, live ? "" : ch].filter(Boolean).join("; "))}${live && A.choices.length ? asiUI("faction", A.choices, S.faction.asi) : ""}</li>`;
    }
    case "item": return `<li><b>${esc(b.kind || ((b.items || []).length > 1 ? "Items" : "Item"))}:</b> ${esc((b.items || []).join(", "))}</li>`;
    case "spells": return b.spells ? `<li><b>${esc(b.label || "Spells")}:</b> ${esc(arr(b.spells).join(", "))}</li>`
      : `<li><b>${esc(b.label || "Spell choice")}:</b> choose ${b.choose || 1}${live ? " on the Spellcasting step" : ""}</li>`;
    case "action": return `<li><b>${esc(b.name)}</b>${b.timing ? ` <i>(${esc(b.timing)})</i>` : ""}. ${esc(b.text || "")}</li>`;
    default: return `<li>${b.name ? `<b>${esc(b.name)}.</b> ` : label}${esc(b.text || "")}</li>`;
  }
}
const starterText = f => { const A = normalizeASI(f.starterBonuses, f.id, null); return [...A.fixed.map(x => `+${x.amount} ${abilityName(x.ability)}`), ...A.choices.map(c => c.label || `+${c.amount} to an ability of your choice`), A.text].filter(Boolean).join("; "); };

/* every ability bonus the character has picked up, by source; add new sources here */
function abilityBonuses() {
  const out = [];
  const add = (source, fixed, choices, store) => {
    const by = {};
    fixed.forEach(f => { by[f.ability] = (by[f.ability] || 0) + f.amount; });
    choices.forEach(c => arr(store[c.key]).forEach(ab => { by[ab] = (by[ab] || 0) + c.amount; }));
    if (Object.keys(by).length) out.push({ source, by });
  };
  const m = mergedRace(); if (m) add("Race", m.asiFixed, m.asiChoices, S.race.asi);
  const n = nation(); if (n) { const A = nationASI(); add("Origin", A.fixed, A.choices, S.origin.asi); }
  if (faction() || noFaction()) { const A = factionASI(); add(faction() ? "Faction" : "No faction", A.fixed, A.choices, S.faction.asi); }
  if (D.feats) {
    const asi = {}, feat = {};
    featSlots().forEach(sl => {
      const by = slotBonuses(sl), isAsi = !sl.fixedFeat && !sl.featOnly && slotState(sl.id).mode === "asi";
      Object.entries(by).forEach(([k, v]) => { const t = isAsi ? asi : feat; t[k] = (t[k] || 0) + v; });
    });
    if (Object.keys(asi).length) out.push({ source: "ASI", by: asi });
    if (Object.keys(feat).length) out.push({ source: "Feats", by: feat });
  }
  return out;
}
const totalScore = ab => baseScore(ab) + abilityBonuses().reduce((t, b) => t + (b.by[ab] || 0), 0);

/* lookups for table and ability-increase buttons */
const TABLES = {
  race: { list: () => (mergedRace() || { tables: [] }).tables, store: () => S.race.tables, path: "race.tables" },
  bg: { list: bgTables, store: () => S.bg.tables, path: "bg.tables" },
  persona: { list: personaTables, store: () => S.bg.persona, path: "bg.persona" }
};
const ASI = {
  race: { list: () => (mergedRace() || { asiChoices: [] }).asiChoices, store: () => S.race.asi },
  origin: { list: () => nationASI().choices, store: () => S.origin.asi },
  faction: { list: () => factionASI().choices, store: () => S.faction.asi }
};

/* ---------- equipment summary ---------- */
function equipmentGroups() {
  const out = [], add = (source, step, items, warn) => { items = items.filter(Boolean); if (items.length || warn) out.push({ source, step, items, warn }); };
  const c = cls(), b = bg();
  if (c) {
    const E = c.startingEquipment || {};
    if (S.cls.gold && E.goldAlternative) add(`${c.name} (class)`, "class", [`${E.goldAlternative} to buy gear (instead of the starting equipment)`]);
    else {
      const items = [...arr(E.fixed)], missing = [];
      arr(E.choices).forEach(ch => {
        const p = S.cls.equip[ch.id] || {}, o = ch.options[p.opt != null ? p.opt : ch.options.length === 1 ? 0 : -1];
        if (o) items.push(optLabel(o) + (optSpec(o) ? `: ${String(p.spec || "").trim() || "(not specified)"}` : "")); else missing.push(ch.label);
      });
      add(`${c.name} (class)`, "class", items, missing.length ? `Not chosen yet: ${missing.join(", ")}` : "");
    }
  }
  if (b) add(`${b.custom ? S.bg.custom.name.trim() || b.name : b.name} (background)`, "background",
    b.custom ? S.bg.custom.equipment.split(/\n+/).map(x => x.trim()) : arr(b.equipment));
  const fi = activeSets().flatMap(({ r }) => r.benefits.filter(x => x.type === "item").flatMap(x => arr(x.items).map(i => x.kind ? `${i} (${x.kind.replace(/s$/, "").toLowerCase()})` : i)));
  if (fi.length) add(`${faction() ? faction().name : "No faction"} (faction)`, "faction", fi);
  const HS = D.faith.holySymbol || {}, form = arr(HS.forms).find(f => f.id === S.faith.symbol);
  if (form) add(`${god() ? god().name : "Faith"} (holy symbol)`, "faith", [`Holy symbol: ${form.other ? S.faith.symbolOther.trim() || "other" : form.name.toLowerCase()}${S.faith.symbolDesc.trim() ? ` (${S.faith.symbolDesc.trim()})` : ""}`]);
  const p = patron(); if (p && patronRule().kind === "weapon") add(`${p.name} (patron)`, "patron", [`${p.name}${p.title ? `, ${p.title}` : ""}${p.statBlock && p.statBlock.subtitle ? ` (${p.statBlock.subtitle})` : ""}`]);
  const extra = S.extraEquipment.split(/\n+/).map(x => x.trim()).filter(Boolean);
  if (extra.length) add("Other (from your DM)", "equipment", extra);
  return out;
}

/* ---------- the character sheet: one structure used by Review, the text file and the PDF ---------- */
const SKILL_AB = { Acrobatics: "DEX", "Animal Handling": "WIS", Arcana: "INT", Athletics: "STR", Deception: "CHA", History: "INT", Insight: "WIS", Intimidation: "CHA",
  Investigation: "INT", Medicine: "WIS", Nature: "INT", Perception: "WIS", Performance: "CHA", Persuasion: "CHA", Religion: "INT", "Sleight of Hand": "DEX", Stealth: "DEX", Survival: "WIS" };
const sign = n => (n >= 0 ? "+" : "") + n;
const stepIdx = id => STEPS.findIndex(x => x.id === id);
function proficiencySets() {
  const P = { armor: new Set(), weapons: new Set(), tools: new Set(), skills: new Set(), other: new Set() }, langs = new Set();
  const skills = lc(lists().skills || Object.keys(SKILL_AB));
  const put = (cat, v) => { v = String(v || "").trim(); if (!v) return; if (cat === "languages") { langs.add(v); return; }
    (skills.has(v.toLowerCase()) ? P.skills : P[cat] || P.other).add(v); };
  const fixed = o => Object.entries(o || {}).forEach(([k, v]) => arr(v).forEach(x => put(k, x)));
  const m = mergedRace(), b = bg();
  if (m) { fixed(m.profs); m.profChoices.forEach(ch => arr(S.race.prof[ch.key]).forEach(x => put(ch.category || "tools", x))); }
  classEntries().forEach(e => { fixed(classFixedProfs(e)); classProfChoices(e).forEach(ch => arr((e.st.prof || {})[ch.id]).forEach(x => put(ch.category || "tools", x))); });
  if (b && !b.custom) { fixed(b.proficiencies); bgChoices().forEach(ch => arr(S.bg.prof[ch.key]).forEach(x => put(ch.category || "tools", x))); }
  [nation(), origin()].filter(Boolean).forEach(x => fixed(x.proficiencies));
  originChoices().forEach(ch => arr(S.origin.prof[ch.key]).forEach(x => put(ch.category || "tools", x)));
  activeSets().forEach(({ r }) => r.benefits.filter(x => x.type === "proficiency").forEach(x => arr(x.items).forEach(i => put(x.category, i))));
  factionProfChoices().forEach(ch => arr(S.faction.prof[ch.key]).forEach(x => put(ch.category, x)));
  if (m) [...m.languages.known, ...S.race.langs].forEach(x => put("languages", x));
  if (b) [...(b.custom ? [] : arr((b.languages || {}).known)), ...S.bg.langs].forEach(x => put("languages", x));
  return { P, langs };
}
function buildSheet() {
  const c = cls(), sc = subclass(), m = mergedRace(), b = bg(), L = lvl(), pb = 2 + Math.floor((L - 1) / 4), sections = [];
  const sec = (id, title, step, rows, extra = {}) => {
    rows = (rows || []).filter(r => r && String(r[1] ?? "").trim());
    if (rows.length || extra.items?.length || extra.abilities) sections.push({ id, title, step: stepIdx(step), rows, items: extra.items || [], abilities: extra.abilities });
  };
  const name = S.name.trim() || "Unnamed character";
  const o = origin(), n = nation(), fa = faction(), al = alignment(), g = god(), p = patron();
  sec("overview", "Character", "welcome", [["Name", name], ["Player", S.player.trim()], ["Level", S.level != null ? String(S.level) : ""],
    ["Race", m ? m.name + (m.subName ? ` (${m.subName})` : "") : ""], [isMulti() ? "Classes" : "Class", classesText()],
    ["Background", b ? (b.custom ? S.bg.custom.name.trim() || b.name : b.name) : ""],
    ["Origin", o ? `${o.name}${o.region ? ` (${o.region})` : ""}, ${n.name}` : n ? n.name : ""],
    ["Faction", fa ? `${fa.name}, rank ${factionRank()} (${fa.ranks[factionRank() - 1].name})` : noFaction() ? "None" : ""],
    ["Alignment", al ? al.name : ""], ["Faith", g ? g.name : noGod() ? (D.faith.noGod || {}).name || "None" : ""],
    ["Patron", p ? `${p.name}${p.title ? `, ${p.title}` : ""}` : ""], ["Proficiency bonus", sign(pb)]]);
  sec("details", "Personal details", "details", arr((D.settings.details || {}).fields).map(f => [f.label, S.details[f.id] || ""]));
  const abil = abilities().map(a => ({ id: a.id, name: a.name, score: totalScore(a.id), mod: abilityMod(a.id) }));
  const saves = c ? arr(c.abilityProficiencies) : [];
  /* average hit points: the first class's die in full at level 1, then the average roll (half + 1) for every other level */
  const es = classEntries(), hpOk = es.length && es.every(e => e.c.hitDie);
  const hp = hpOk ? es.reduce((t, e) => t + (e.first ? e.c.hitDie + (e.level - 1) * (e.c.hitDie / 2 + 1) : e.level * (e.c.hitDie / 2 + 1)), 0) + abilityMod("CON") * L : null;
  const dice = hpOk ? es.map(e => `${e.level}d${e.c.hitDie}`).join(" + ") : "";
  const spd = m ? ["walk", "climb", "swim", "fly", "burrow"].filter(k => m.speed[k]).map(k => `${k === "walk" ? "" : k + " "}${m.speed[k]} ft.`).join(", ") : "";
  sec("abilities", "Ability scores", "abilities", [
    ["Saving throws", abil.map(a => `${a.id} ${sign(a.mod + (saves.includes(a.id) ? pb : 0))}${saves.includes(a.id) ? "*" : ""}`).join("  ")],
    ["Hit points", hp != null ? `${hp} (average; hit dice ${dice})` : ""], ["Speed", spd], ["Size", m ? m.size.category : ""],
    ["Initiative", sign(abilityMod("DEX"))], ["Passive Perception", String(10 + abilityMod("WIS"))]], { abilities: abil });
  const { P, langs } = proficiencySets();
  const expertise = new Set(es.flatMap(e => classChoices(e).filter(x => x.type === "expertise").flatMap(x => arr(featOf(e)[x.key]))));
  const skillRows = Object.entries(SKILL_AB).map(([sk, ab]) => { const prof = P.skills.has(sk), ex = expertise.has(sk);
    return [sk, `${sign(abilityMod(ab) + (prof ? pb * (ex ? 2 : 1) : 0))} (${ab})${ex ? " expertise" : prof ? " proficient" : ""}`]; });
  const pp = P.skills.has("Perception") ? pb * (expertise.has("Perception") ? 2 : 1) : 0;
  sections.find(x => x.id === "abilities")?.rows.forEach(r => { if (r[0] === "Passive Perception") r[1] = String(10 + abilityMod("WIS") + pp); });
  sec("skills", "Skills", "class", skillRows);
  sec("profs", "Proficiencies & languages", "class", [["Armor", [...P.armor].join(", ")], ["Weapons", [...P.weapons].join(", ")], ["Tools", [...P.tools].join(", ")],
    ["Other", [...P.other].join(", ")], ["Languages", [...langs].join(", ")]]);
  if (m) sec("race", "Racial traits", "race", [...m.features.map(f => [f.name + (f.from ? ` (${f.from})` : ""), f.text || ""]), ...m.tables.map(t => [t.name, tableValue(t, S.race.tables)])]);
  if (es.length) sec("class", "Class features", "features", es.flatMap(e => {
    const byL = {}; [...upTo(e.c.features, e.level), ...(e.sc ? upTo(e.sc.features, e.level) : [])].forEach(f => (byL[f.level || 1] = byL[f.level || 1] || []).push(f.name));
    return [...Object.keys(byL).sort((a, b2) => a - b2).map(l => [isMulti() ? `${e.c.name} ${l}` : `Level ${l}`, byL[l].join(", ")]),
      ...classChoices(e).map(x => [x.label, arr(featOf(e)[x.key]).join(", ")])];
  }));
  const boon = boonOf(o);
  sec("bgo", "Background & origin", "background", [["Background feature", b && !b.custom ? b.feature || "" : ""],
    ...bgTables().map(t => [t.name, tableValue(t, S.bg.tables)]), [boon ? boonLabel() + (boon.name ? `: ${boon.name}` : "") : "", boon ? boon.text : ""]]);
  if (fa || noFaction()) sec("faction", "Faction", "faction", activeSets().flatMap(({ r }) => r.benefits.filter(x => x.type === "action" || x.type === "feature")
    .map(x => [x.name + (x.timing ? ` (${x.timing})` : ""), x.text || ""])));
  sec("feats", "Feats & Ability Score Improvements", "feats", featSlots().map(sl => {
    const st = slotState(sl.id), f = featById(slotFeat(sl)), by = slotBonuses(sl);
    const val = f ? f.name + (Object.keys(by).length ? ` (${Object.entries(by).map(([k, v]) => `${k} ${sign(v)}`).join(", ")})` : "")
      : st.mode === "asi" ? Object.entries(by).map(([k, v]) => `${abilityName(k)} ${sign(v)}`).join(", ")
      : st.mode === "rank" && fa ? `${fa.name} rank up` : "";
    return [sl.label, val];
  }));
  const ctx = spellCtx(), cts = ctx.targets.filter(t => t.kind === "class"), lv = {};
  ctx.granted.filter(x => x.sp).forEach(x => (lv[x.sp.level] = lv[x.sp.level] || new Set()).add(x.sp.name + "*"));
  ctx.targets.forEach(t => picksOf(t.key).map(spellById).filter(Boolean).forEach(x => (lv[x.level] = lv[x.level] || new Set()).add(x.name)));
  const castRows = cts.length === 1
    ? [["Spellcasting ability", abilityName(cts[0].ability)], ["Spell save DC", String(8 + pb + abilityMod(cts[0].ability))], ["Spell attack", sign(pb + abilityMod(cts[0].ability))]]
    : cts.map(t => [`${t.cname} spellcasting`, `${abilityName(t.ability)} · save DC ${8 + pb + abilityMod(t.ability)} · attack ${sign(pb + abilityMod(t.ability))}`]);
  const SL = spellSlots();
  if (SL.slots.length) castRows.push(["Spell slots", SL.slots.map((n, i) => `${levelName(i + 1)}: ${n}`).join(", ")]);
  if (SL.pact) castRows.push(["Pact Magic slots", `${SL.pact.n} × ${levelName(SL.pact.level)} level`]);
  sec("spells", "Spells", "spells", [...castRows, ...Object.keys(lv).sort((a, b2) => a - b2).map(l => [+l ? `${levelName(+l)} level` : "Cantrips", [...lv[l]].sort().join(", ")]),
    Object.keys(lv).some(l => [...lv[l]].some(x => x.endsWith("*"))) ? ["", "* granted"] : null].filter(Boolean).map(r => r[0] === "" ? ["Note", r[1]] : r));
  sec("equipment", "Equipment", "equipment", equipmentGroups().map(gr => [gr.source, gr.items.join("; ")]));
  const HS = D.faith.holySymbol || {}, form = arr(HS.forms).find(f => f.id === S.faith.symbol);
  sec("faith", "Faith", "faith", [["God", g ? `${g.name}${arr(g.titles).length ? `, ${g.titles[0]}` : ""}` : noGod() ? (D.faith.noGod || {}).name || "None" : ""],
    ["Holy symbol", form ? `${form.other ? S.faith.symbolOther.trim() : form.name}${S.faith.symbolDesc.trim() ? `: ${S.faith.symbolDesc.trim()}` : ""}` : ""],
    ["Beliefs", noGod() ? S.faith.belief.trim() : ""]]);
  const pts = personaTables();
  sec("persona", "Personality", "background", PERSONA.map(([k, label]) => { const t = pts.find(x => x.key === k);
    return [label, t ? tableValue(t, S.bg.persona) : String((S.bg.persona[k] || {}).text || "").trim()]; }));
  const sub = [L ? `Level ${S.level ?? "?"}` : "", m ? m.subName || m.name : "", classesText(), al ? al.name : ""].filter(Boolean).join(" · ");
  return { title: name, subtitle: sub, player: S.player.trim(), sections };
}
function sheetText(sh) {
  const out = [sh.title, "=".repeat(Math.min(60, sh.title.length)), sh.subtitle, ""];
  sh.sections.forEach(x => {
    out.push(x.title.toUpperCase(), "-".repeat(x.title.length));
    if (x.abilities) out.push(x.abilities.map(a => `${a.id} ${a.score} (${sign(a.mod)})`).join("   "));
    const w = Math.min(24, Math.max(...x.rows.map(r => r[0].length), 0) + 2);
    x.rows.forEach(([k, v]) => out.push(`${(k + ":").padEnd(w)}${v}`));
    out.push("");
  });
  out.push(`Made with ${D.settings.title || "the character creator"}`);
  return out.join("\n");
}
const fileBase = () => (S.name.trim() || "character").replace(/[^\p{L}\p{N} _.-]+/gu, "").trim().replace(/\s+/g, " ") || "character";
/* save a file: through Claude's downloads when running as an artifact, or a normal browser download on your own server */
async function saveFile(filename, data, mime) {
  if (window.claude && typeof window.claude.use === "function") {
    let dl = null; try { dl = await window.claude.use("downloads"); } catch (e) { dl = null; }
    if (!dl) return "This preview can't save files. Use Copy instead, or run the app on your own server.";
    try { await dl.save({ filename, data }); return ""; }
    catch (e) { return e && e.code === "declined" ? "Download cancelled." : `Couldn't save the file (${(e && e.code) || "error"}).`; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime }));
  a.download = filename; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return "";
}
const inClaude = () => !!(window.claude && typeof window.claude.use === "function");
let reviewMsg = "", pendingImport = null, pendingReset = false, topMsg = "";
/* true when nothing has been chosen yet, so loading or starting over loses nothing */
const blankKey = s => JSON.stringify({ ...s, step: 0, stepId: "", level: null, spellUI: null, spellTarget: "" });
const isBlank = () => blankKey(S) === blankKey(fresh());
function applyImport(st) {
  S = st; pendingImport = null; pendingReset = false; clampState(); spellIndex = spellNameIndex = null;
  reviewMsg = "Character loaded."; topMsg = ""; levelNote = levelUndo = null;
  go(stepIdx("review"));
}
function startOver() {
  S = fresh(); pendingImport = null; pendingReset = false; clampState(); spellIndex = spellNameIndex = null;
  reviewMsg = ""; topMsg = ""; levelNote = levelUndo = null;
  go(0);
}

/* ---------- level up (Review step) ----------
   Adds one character level to an existing class, or a first level in a new one. Earlier choices are kept;
   the steps that now need something show up under "Still to finish". One undo is kept until the next level up or load. */
let levelNote = null, levelUndo = null, subView = "";
function levelUp(uid, newId) {
  if (S.level == null || S.level >= MAX_LEVEL || !cls()) return;
  levelUndo = JSON.stringify(S);
  let target = uid;
  if (newId) { const m = freshMulti(newUid()); m.id = newId; S.multi.push(m); target = m.uid; }
  else if (uid) { const m = multi().find(x => x.uid === uid); if (!m) return; m.level = (m.level || 1) + 1; }
  S.level += 1;
  const e = entryByUid(target), L = e.level;
  levelNote = { level: S.level, label: `${e.c.name} ${L}`, newProfs: !!newId && classProfChoices(e).length > 0,
    gained: [...upTo(e.c.features, L), ...(e.sc ? upTo(e.sc.features, L) : [])].filter(f => (f.level || 1) === L).map(f => f.name),
    subclassNow: !e.sc && (e.c.subclasses || []).length && e.c.subclassLevel === L ? e.c.subclassLabel || "subclass" : "" };
  reviewMsg = "";
  go(stepIdx("review"));
}
function undoLevelUp() {
  if (!levelUndo) return;
  S = normalizeState(JSON.parse(levelUndo)); clampState(); levelUndo = levelNote = null; reviewMsg = "Level up undone.";
  go(stepIdx("review"));
}
function exportData() {
  return JSON.stringify({ app: "erie-character-creator", format: 1, exported: new Date().toISOString(), setting: D.settings.title || "", character: S }, null, 2);
}

/* ---------- a small PDF writer: Helvetica in WinAnsi encoding, no libraries ---------- */
const HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const HELVB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const WINANSI = { "\u2018": 145, "\u2019": 146, "\u201C": 147, "\u201D": 148, "\u2022": 149, "\u2013": 150, "\u2014": 151, "\u2026": 133, "\u2032": 39, "\u2033": 34, "\u2194": 0, "\u2605": 42, "\u2713": 0 };
const pdfEnc = t => Array.from(String(t)).map(ch => { const c = ch.codePointAt(0);
  if (c >= 32 && c < 127 || c >= 160 && c < 256) return ch; if (ch in WINANSI) return WINANSI[ch] ? String.fromCharCode(WINANSI[ch]) : ch === "\u2194" ? "<->" : "x"; return "?"; }).join("");
const pdfW = (t, bold, size) => { const W = bold ? HELVB : HELV; let w = 0; for (const ch of t) { const c = ch.charCodeAt(0); w += c >= 32 && c < 127 ? W[c - 32] : 556; } return w * size / 1000; };
function pdfWrap(t, maxW, bold, size) {
  const out = []; String(t).split(/\n/).forEach(par => { let line = "";
    par.split(/\s+/).filter(Boolean).forEach(word => {
      while (pdfW(word, bold, size) > maxW) { let i = word.length; while (i > 1 && pdfW(word.slice(0, i), bold, size) > maxW) i--; if (line) { out.push(line); line = ""; } out.push(word.slice(0, i)); word = word.slice(i); }
      const tryL = line ? line + " " + word : word; if (pdfW(tryL, bold, size) > maxW && line) { out.push(line); line = word; } else line = tryL;
    }); out.push(line); });
  return out;
}
function makePdf(sh) {
  const W = 612, H = 792, M = 48, pages = []; let ops, y;
  const RGB = { ink: "0.09 0.13 0.17", mute: "0.35 0.42 0.48", lake: "0.12 0.36 0.53", line: "0.80 0.84 0.88", soft: "0.93 0.95 0.97", white: "1 1 1" };
  const esc2 = t => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const text = (x, yy, t, size, bold, col = RGB.ink) => ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${col} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td (${esc2(t)}) Tj ET`);
  const rect = (x, yy, w, h, col) => ops.push(`${col} rg ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const rule = (yy) => ops.push(`${RGB.line} RG 0.8 w ${M} ${yy.toFixed(2)} m ${W - M} ${yy.toFixed(2)} l S`);
  const page = () => { ops = []; pages.push(ops); y = H - M; };
  const room = h => { if (y - h < M + 18) { page(); } };
  page();
  rect(0, H - 104, W, 104, RGB.lake);
  text(M, H - 56, pdfEnc(sh.title), 24, true, RGB.white);
  text(M, H - 78, pdfEnc(sh.subtitle), 11, false, "0.86 0.92 0.97");
  if (sh.player) text(M, H - 93, pdfEnc(`Player: ${sh.player}`), 9, false, "0.86 0.92 0.97");
  y = H - 130;
  const LW = 138, VW = W - 2 * M - LW - 8, LS = 9.5, LH = 12.4;
  sh.sections.forEach(x => {
    room(48); text(M, y, pdfEnc(x.title), 13, true, RGB.lake); y -= 7; rule(y); y -= 15;
    if (x.abilities) {
      const n = x.abilities.length, gap = 8, bw = (W - 2 * M - gap * (n - 1)) / n; room(64);
      x.abilities.forEach((a, i) => { const bx = M + i * (bw + gap); rect(bx, y - 50, bw, 58, RGB.soft);
        const t1 = pdfEnc(a.id), t2 = String(a.score), t3 = sign(a.mod);
        text(bx + (bw - pdfW(t1, true, 8)) / 2, y - 4, t1, 8, true, RGB.mute);
        text(bx + (bw - pdfW(t2, true, 20)) / 2, y - 27, t2, 20, true);
        text(bx + (bw - pdfW(t3, false, 10)) / 2, y - 43, t3, 10, false, RGB.mute); });
      y -= 68;
    }
    x.rows.forEach(([k, v]) => {
      const kl = pdfWrap(pdfEnc(k), LW, true, LS), vl = pdfWrap(pdfEnc(v), VW, false, LS), n = Math.max(kl.length, vl.length);
      room(n * LH);
      kl.forEach((l, i) => text(M, y - i * LH, l, LS, true, RGB.mute));
      vl.forEach((l, i) => { if (y - i * LH < M + 18) { y += i * LH; page(); } text(M + LW + 8, y - i * LH, l, LS, false); });
      y -= n * LH + 3;
    });
    y -= 10;
  });
  const foot = pdfEnc(`${sh.title} · ${D.settings.title || ""}`);
  pages.forEach((o, i) => { ops = o; text(M, 28, foot, 8, false, RGB.mute); const pn = `Page ${i + 1} of ${pages.length}`; text(W - M - pdfW(pn, false, 8), 28, pn, 8, false, RGB.mute); });
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids = [];
  pages.forEach(o => { const st = o.join("\n"); objs.push(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objs.length} 0 R >>`); kids.push(objs.length); });
  objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  objs.push(`<< /Title (${esc2(pdfEnc(sh.title))}) /Producer (${esc2(pdfEnc(D.settings.title || "Character creator"))}) >>`);
  let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("")
    + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}

/* ---------- multiclassing (on the Class step) ---------- */
function mcSummary(c) {
  const mc = c.multiclass || {}, req = mc.requires || {}, ks = Object.keys(req);
  const need = ks.length ? `Needs ${ks.map(k => `${abilityName(k)} ${req[k]}`).join(mc.requiresAny ? " or " : " and ")}.` : "";
  const P = mc.proficiencies || {}, got = Object.keys(P).filter(k => arr(P[k]).length).map(k => `${profLabel(k).toLowerCase()}: ${P[k].join(", ")}`);
  const ch = arr(mc.proficiencyChoices).map(pc => `${pc.count || 1} ${pc.label.toLowerCase()} of your choice`);
  return `${need} As an extra class it gives ${[...got, ...ch].join("; ") || "no new proficiencies"}.`.trim();
}
function multiclassHTML() {
  const f = firstEntry(); if (!f.c || S.level == null) return "";
  const ms = multi(), room = f.level - 1;
  if (!ms.length && lvl() < 2) return `<section class="mc"><h3>Multiclassing${tag("optional")}</h3><p class="hint">From level 2 you can split your levels between more than one class.</p></section>`;
  const used = new Set([S.cls.id, ...ms.map(m => m.id)]);
  let h = `<section class="mc" id="multiclass"><h3>Multiclassing${tag("optional")}</h3>
    <p class="hint">Split your ${lvl()} levels between classes. ${esc(f.c.name)} keeps the rest${ms.length ? `: level ${f.level}` : ""}. Your first class sets your saving throws, your hit points at level 1 and your starting equipment.</p>`;
  const leave = ms.length ? mcReqProblem(f.c) : "";
  if (leave) h += `<p class="hint warn-t">To multiclass out of ${esc(f.c.name)} you normally need ${esc(leave)}. Check with your DM.</p>`;
  ms.forEach(m => {
    const e = entryByUid(m.uid);
    h += `<div class="mc-entry"><div class="mc-row">
      <label class="field sel"><span>Class</span><select data-change="mc-class" data-uid="${esc(m.uid)}" aria-label="Extra class"><option value="">Choose a class</option>${D.classes.classes.map(x => {
        const why = x.id !== m.id ? mcReqProblem(x) : "";
        return `<option value="${esc(x.id)}"${x.id === m.id ? " selected" : ""}${used.has(x.id) && x.id !== m.id ? " disabled" : ""}>${esc(x.name)}${why ? ` (needs ${esc(why)})` : ""}</option>`; }).join("")}</select></label>
      <div class="mc-lv"><span>Level</span><span class="pb-ctl">
        <button type="button" class="pb-btn" data-act="mc-level" data-k="${esc(m.uid)}" data-v="-1" aria-label="Lower ${esc(e.c ? e.c.name : "class")} level"${m.level <= 1 ? " disabled" : ""}>−</button>
        <output class="pb-val">${m.level}</output>
        <button type="button" class="pb-btn" data-act="mc-level" data-k="${esc(m.uid)}" data-v="1" aria-label="Raise ${esc(e.c ? e.c.name : "class")} level"${room < 1 ? " disabled" : ""}>+</button></span></div>
      <button type="button" class="btn ghost sm" data-act="mc-remove" data-k="${esc(m.uid)}">Remove</button></div>`;
    if (e.c) {
      const why = mcReqProblem(e.c);
      if (why) h += `<p class="hint warn-t">Multiclassing into ${esc(e.c.name)} normally needs ${esc(why)}. Check with your DM.</p>`;
      const P = classFixedProfs(e), got = Object.keys(P).filter(k => arr(P[k]).length).map(k => `${profLabel(k).toLowerCase()}: ${P[k].join(", ")}`);
      h += `<p class="hint">${got.length ? `Gives ${esc(got.join("; "))}.` : "No new armor, weapon or tool proficiencies."} Its subclass, features and spells are on the next steps.</p>`;
      classProfChoices(e).forEach(pc => {
        const n = pc.count || 1, cur = arr(m.prof[pc.id]);
        const taken = lc([...otherGranted(), ...classEntries().filter(x => x.uid !== e.uid).flatMap(entryGranted), ...allProfs(P),
          ...classProfChoices(e).filter(x => x.id !== pc.id).flatMap(x => arr(m.prof[x.id]))]);
        h += `<p class="sub-h">${esc(e.c.name)}: ${esc(pc.label.toLowerCase())}</p><p class="hint">Choose ${n} · ${cur.length} of ${n} chosen</p>
          <div class="chips">${resolveList(pc.from).map(o => `<button type="button" class="chip" data-act="mprof" data-scope="${esc(m.uid)}" data-k="${esc(pc.id)}" data-v="${esc(o)}" data-max="${n}" aria-pressed="${cur.includes(o)}"${taken.has(o.toLowerCase()) && !cur.includes(o) ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
      });
    }
    h += `</div>`;
  });
  h += `<div class="row"><button type="button" class="btn ghost" data-act="mc-add"${room < 1 ? " disabled" : ""}>Add another class</button>${room < 1
    ? `<span class="hint">All ${lvl()} levels are in use. Lower another class, or raise your level on the Welcome step.</span>` : ""}</div>`;
  return h + "</section>";
}

/* the Level up panel on the Review step, with a note about the last level gained */
function levelUpHTML() {
  const es = classEntries(); if (!es.length || S.level == null) return "";
  let h = "";
  if (levelNote) {
    const n = levelNote;
    h += `<div class="note lvl-note" role="status"><p><b>Now level ${n.level}: ${esc(n.label)}.</b>${n.gained.length ? ` New: ${esc(n.gained.join(", "))}.` : ""}</p>
      <p>${n.newProfs ? "Choose its proficiencies on the Class step. " : ""}${n.subclassNow ? `It's time to choose your ${esc(n.subclassNow.toLowerCase())}. ` : ""}Hit points and other numbers below are already updated. Finish anything under “Still to finish”, then save your character again.</p>
      ${levelUndo ? `<p><button type="button" class="btn ghost sm" data-act="levelup-undo">Undo this level up</button></p>` : ""}</div>`;
  }
  if (S.level >= MAX_LEVEL) return h + `<section class="export levelup"><h3>Level up</h3><p class="hint">Level ${MAX_LEVEL} is the highest level.</p></section>`;
  const used = new Set(es.map(e => e.c.id)), newOpts = D.classes.classes.filter(c => !used.has(c.id));
  h += `<section class="export levelup"><h3>Level up</h3>
    <p class="hint">Take ${esc(S.name.trim() || "your character")} from level ${S.level} to ${S.level + 1}. Choose which class gains the level. Your earlier choices stay as they are.</p>
    <div class="row">${es.map(e => `<button type="button" class="btn" data-act="levelup" data-k="${esc(e.uid)}">${esc(e.c.name)} ${e.level} → ${e.level + 1}</button>`).join("")}</div>
    ${newOpts.length ? `<div class="row lu-new"><label class="field sel"><span>Or take a first level in a new class</span><select id="lu-new">
      <option value="">Choose a class</option>${newOpts.map(c => { const why = mcReqProblem(c); return `<option value="${esc(c.id)}">${esc(c.name)}${why ? ` (needs ${esc(why)})` : ""}</option>`; }).join("")}</select></label>
      <button type="button" class="btn ghost" data-act="levelup-new">Multiclass</button></div>` : ""}
    ${mcReqProblem(es[0].c) ? `<p class="hint">Multiclassing out of ${esc(es[0].c.name)} normally needs ${esc(mcReqProblem(es[0].c))}. Check with your DM.</p>` : ""}</section>`;
  return h;
}

/* ---------- step views ---------- */
const VIEWS = {
  /* ===== Welcome ===== */
  welcome: {
    body() {
      const L = D.settings.startingLevel || {}, minL = 1 + multi().length;
      const opts = levelOptions().includes(S.level) || S.level == null ? levelOptions() : [...levelOptions(), S.level].sort((a, b) => a - b);
      return `<p class="intro">${esc(D.settings.welcome || "")}</p>
        ${field("name", "Character name")}${field("player", "Player name")}
        <h3>Character level</h3>${L.note ? `<p class="hint">${esc(L.note)}</p>` : ""}
        ${multi().length ? `<p class="hint">Your level is shared between your ${multi().length + 1} classes, so it can't go below ${minL}. Change the split on the Class step.</p>` : ""}
        <div class="levels" role="group" aria-label="Character level">${opts.map(n =>
          `<button type="button" data-act="level" data-v="${n}" aria-pressed="${S.level === n}"${n < minL ? " disabled" : ""}>${n}</button>`).join("")}</div>
        ${WARN.length ? `<details class="warn"><summary>Data file warnings (${WARN.length})</summary><ul>${WARN.map(w => `<li>${esc(w)}</li>`).join("")}</ul></details>` : ""}`;
    },
    issues() {
      const o = [];
      if (!S.name.trim()) o.push("Character name");
      if (!S.player.trim()) o.push("Player name");
      if (S.level == null) o.push("Character level");
      return o;
    }
  },

  /* ===== Race ===== */
  race: {
    body() {
      const R = D.races, groups = [...(R.groups || [])];
      R.races.forEach(r => { if (!byId(groups, r.group)) groups.push({ id: r.group, name: r.group || "Races" }); });
      let h = `<p class="intro">${esc(R.intro || "")}</p>` + groups.map(g => {
        const list = R.races.filter(r => r.group === g.id); if (!list.length) return "";
        return `<h3>${esc(g.name)}</h3><div class="cards">${list.map(r => {
          const sp = r.speed || {};
          const meta = [r.size && r.size.category, sp.walk != null ? `${sp.walk} ft` : "", (r.subraces || []).length ? "subraces" : ""].filter(Boolean).join(" · ");
          return `<button type="button" class="card" data-act="race" data-v="${esc(r.id)}" aria-pressed="${S.race.id === r.id}">
            <span class="thumb">${img((r.images || [])[0], r.name)}</span><b>${esc(r.name)}</b><small>${esc(meta)}</small>${r.sample ? '<i class="badge">sample</i>' : ""}</button>`;
        }).join("")}</div>`;
      }).join("");

      const r = race(), m = mergedRace(); if (!m) return h;
      h += `<section class="choices" id="choices"><h3>${esc(m.name)}${m.subName ? ` · ${esc(m.subName)}` : ""}</h3>${detailsBtn(m.name)}`;
      let any = false;
      if ((r.subraces || []).length) {
        any = true;
        h += `<h3>Subrace${r.subraceRequired === false ? tag("optional") : ""}</h3><div class="cards">${r.subraces.map(s =>
          `<button type="button" class="card text-only" data-act="subrace" data-v="${esc(s.id)}" aria-pressed="${S.race.sub === s.id}"><b>${esc(s.name)}</b>${s.blurb ? `<small>${esc(s.blurb)}</small>` : ""}</button>`).join("")}</div>`;
      }
      if (m.asiChoices.length) { any = true; h += `<h3>Ability score increases</h3>` + asiUI("race", m.asiChoices, S.race.asi); }
      m.profChoices.forEach(c => {
        any = true;
        const n = c.count || 1, cur = arr(S.race.prof[c.key]);
        const taken = lc([...allProfs(m.profs), ...m.profChoices.filter(x => x.key !== c.key).flatMap(x => arr(S.race.prof[x.key]))]);
        h += `<h3>${esc(c.label)}</h3><p class="hint">Choose ${n} · ${cur.length} of ${n} chosen</p><div class="chips">${resolveList(c.from).map(o =>
          `<button type="button" class="chip" data-act="rprof" data-k="${esc(c.key)}" data-v="${esc(o)}" data-max="${n}" aria-pressed="${cur.includes(o)}"${taken.has(o.toLowerCase()) && !cur.includes(o) ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
      });
      if (m.languages.choose) {
        any = true;
        const L = sized(S.race.langs, m.languages.choose);
        h += `<h3>${m.languages.choose > 1 ? "Extra languages" : "Extra language"}</h3><p class="hint">You know ${esc(m.languages.known.join(", "))}. ${m.languages.lines.map(l => esc(l.text)).join(" ")}</p>
          <div class="slots">${L.map((v, i) => `<label><i>${i + 1}</i><input type="text" data-k="race.langs.${i}" value="${esc(v)}" aria-label="Language ${i + 1}" list="dl-langs"></label>`).join("")}</div>`;
      }
      m.tables.forEach(t => { any = true; h += tableUI("race", t, S.race.tables, "race.tables"); });
      if (!any) h += `<p class="hint">Nothing else to choose for ${esc(m.name)}.</p>`;
      return h + "</section>";
    },
    issues() {
      const r = race(); if (!r) return ["Pick a race"];
      const o = [], m = mergedRace();
      if ((r.subraces || []).length && r.subraceRequired !== false && !subrace()) o.push("Pick a subrace");
      o.push(...asiMissing(m.asiChoices, S.race.asi));
      m.profChoices.forEach(c => { if (arr(S.race.prof[c.key]).length < (c.count || 1)) o.push(c.label); });
      if (m.languages.choose && S.race.langs.slice(0, m.languages.choose).filter(x => x && x.trim()).length < m.languages.choose) o.push("Extra language");
      m.tables.forEach(t => { if (tableMissing(t, S.race.tables)) o.push(t.name); });
      return o;
    },
    preview() {
      const m = mergedRace(); if (!m) return empty("Race");
      return { label: "Race details", html: `
        <h2>${esc(m.name)}${m.subName ? ` <span class="pv-sub">· ${esc(m.subName)}</span>` : ""}</h2>
        ${m.blurb ? `<p class="blurb">${esc(m.blurb)}</p>` : ""}
        ${m.subBlurb ? `<p class="blurb sub"><b>${esc(m.subName)}.</b> ${esc(m.subBlurb)}</p>` : ""}
        ${figs(m.images, m.name)}
        <dl class="stats">
          <div class="wide"><dt>Ability score increase</dt><dd>${esc(asiSummary(m.asiFixed, m.asiChoices, m.asiText))}</dd></div>
          <div><dt>Size</dt><dd>${esc(m.size.category)}${m.size.lines.length ? `<br>${lineHTML(m.size.lines)}` : ""}</dd></div>
          <div><dt>Speed</dt><dd>${esc(speedSummary(m.speed))}${m.speed.lines.length ? `<br>${lineHTML(m.speed.lines)}` : ""}</dd></div>
          <div><dt>Age</dt><dd>${lineHTML(m.age)}</dd></div>
          <div><dt>Alignment</dt><dd>${lineHTML(m.alignment)}</dd></div>
          ${Object.keys(m.profs).filter(k => m.profs[k].length).map(k => `<div class="wide"><dt>${esc(profLabel(k))}</dt><dd>${esc(m.profs[k].join(", "))}</dd></div>`).join("")}
          ${m.profChoices.map(c => `<div class="wide"><dt>${esc(c.label)}</dt><dd>${esc(resolveList(c.from).length > 12 ? `Any (${resolveList(c.from).length} options)` : resolveList(c.from).join(", "))}</dd></div>`).join("")}
          <div class="wide"><dt>Languages</dt><dd>${esc(m.languages.known.join(", "))}${m.languages.choose ? `, plus ${m.languages.choose} of your choice` : ""}${m.languages.lines.length ? `<br>${lineHTML(m.languages.lines)}` : ""}</dd></div>
        </dl>
        ${m.features.length ? `<h3>Racial features</h3><div class="feats">${m.features.map(f => `<p><b>${esc(f.name)}.</b> ${esc(f.text)}${f.from ? tag(f.from) : ""}${f.tag ? tag(f.tag) : ""}</p>`).join("")}</div>` : ""}
        ${m.tables.map(miniTable).join("")}
        ${m.notes.map(n => `<p class="hint gap">Note: ${esc(n)}</p>`).join("")}` };
    }
  },

  /* ===== Class ===== */
  class: {
    body() {
      const C = D.classes;
      let h = `<p class="intro">${esc(C.intro || "")}</p><div class="cards">${C.classes.map(c =>
        optCard("class", c, [c.hitDie ? `d${c.hitDie}` : "", (c.abilityProficiencies || []).join(" · ")].filter(Boolean).join(" · "), S.cls.id === c.id)).join("")}</div>`;
      const c = cls(); if (!c) return h;
      const granted = lc(otherGranted());
      h += `<section class="choices" id="choices"><h3>${esc(c.name)}${isMulti() ? tag(`first class · level ${firstEntry().level}`) : ""}</h3>${detailsBtn(c.name)}`;
      const pcs = c.proficiencyChoices || [];
      pcs.forEach(pc => {
        const n = pc.count || 1, cur = arr(S.cls.prof[pc.id]), opts = resolveList(pc.from);
        const taken = lc([...allProfs(c.proficiencies), ...granted, ...pcs.filter(x => x.id !== pc.id).flatMap(x => arr(S.cls.prof[x.id]))]);
        const fromOrigin = opts.filter(o => granted.has(o.toLowerCase()));
        h += `<h3>${esc(pc.label)}</h3><p class="hint">Choose ${n} · ${cur.length} of ${n} chosen${fromOrigin.length ? `. Already yours from your race or origin: ${esc(fromOrigin.join(", "))}` : ""}</p>
          <div class="chips">${opts.map(o => `<button type="button" class="chip" data-act="prof" data-k="${esc(pc.id)}" data-v="${esc(o)}" data-max="${n}" aria-pressed="${cur.includes(o)}"${taken.has(o.toLowerCase()) && !cur.includes(o) ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
      });
      const E = c.startingEquipment || {};
      if ((E.fixed || []).length || (E.choices || []).length || E.goldAlternative) {
        h += `<h3>Starting equipment</h3>`;
        if (E.goldAlternative) h += `<div class="chips">
          <button type="button" class="chip" data-act="gold" data-v="0" aria-pressed="${!S.cls.gold}">Take the equipment</button>
          <button type="button" class="chip" data-act="gold" data-v="1" aria-pressed="${S.cls.gold}">Take ${esc(E.goldAlternative)} instead</button></div>`;
        if (S.cls.gold) h += `<p class="hint gap">You'll start with ${esc(E.goldAlternative)} and buy your gear with the DM.</p>`;
        else {
          if ((E.fixed || []).length) h += `<p class="hint gap">Always included: ${esc(E.fixed.join(", "))}.</p>`;
          (E.choices || []).forEach(ch => {
            const pick = S.cls.equip[ch.id] || (S.cls.equip[ch.id] = {});
            if (ch.options.length === 1 && pick.opt == null) pick.opt = 0;
            const chosen = ch.options[pick.opt];
            h += `<h4 class="sub-h">${esc(ch.label)}</h4><div class="optlist">${ch.options.map((o, i) =>
              `<button type="button" class="optrow" data-act="equip" data-k="${esc(ch.id)}" data-v="${i}" aria-pressed="${pick.opt === i}"><span class="radio" aria-hidden="true"></span>${esc(optLabel(o))}</button>`).join("")}</div>
              ${chosen && optSpec(chosen) ? `<label class="field spec"><span>${esc(optSpec(chosen))}</span><input type="text" data-k="cls.equip.${esc(ch.id)}.spec" value="${esc(pick.spec || "")}" autocomplete="off"></label>` : ""}`;
          });
          if (E.text) h += `<p class="hint">${esc(E.text)}</p>`;
        }
      }
      return h + "</section>" + multiclassHTML();
    },
    issues() {
      const c = cls(); if (!c) return ["Pick a class"];
      const o = [];
      (c.proficiencyChoices || []).forEach(pc => { const n = (pc.count || 1) - arr(S.cls.prof[pc.id]).length; if (n > 0) o.push(`${pc.label}: choose ${n} more`); });
      multi().forEach(m => {
        const e = entryByUid(m.uid);
        if (!e.c) { o.push("Multiclass: choose a class"); return; }
        if (e.c.id === c.id || multi().some(x => x !== m && x.id === m.id)) o.push(`You have ${e.c.name} twice. Raise its level instead`);
        classProfChoices(e).forEach(pc => { const n = (pc.count || 1) - arr(m.prof[pc.id]).length; if (n > 0) o.push(`${e.c.name} ${pc.label.toLowerCase()}: choose ${n} more`); });
      });
      const E = c.startingEquipment || {};
      if (!S.cls.gold) (E.choices || []).forEach(ch => {
        const pick = S.cls.equip[ch.id] || {}, chosen = ch.options[pick.opt];
        if (!chosen && ch.options.length !== 1) o.push(`Equipment: ${ch.label}`);
        else if (chosen && optSpec(chosen) && !String(pick.spec || "").trim()) o.push(`Equipment: ${optSpec(chosen).replace(/\?$/, "")}`);
      });
      return o;
    },
    preview() {
      const c = cls(); if (!c) return empty("Class");
      const E = c.startingEquipment || {}, P = c.proficiencies || {};
      const profRows = Object.keys(P).filter(k => (P[k] || []).length).map(k => `<div class="wide"><dt>${esc(profLabel(k))}</dt><dd>${esc(P[k].join(", "))}</dd></div>`).join("");
      const choiceRows = (c.proficiencyChoices || []).map(pc => { const l = resolveList(pc.from);
        return `<div class="wide"><dt>${esc(pc.label)} — choose ${pc.count || 1}</dt><dd>${typeof pc.from === "string" && pc.from.startsWith("list:") ? `Any (${l.length} options)` : esc(l.join(", "))}</dd></div>`; }).join("");
      const equip = [...(E.fixed || []).map(esc), ...(E.choices || []).map(ch =>
        ch.options.length === 1 ? esc(optLabel(ch.options[0])) : ch.options.map((o, i) => `<i>(${String.fromCharCode(97 + i)})</i> ${esc(optLabel(o))}`).join(" or "))];
      return { label: "Class details", html: `
        <h2>${esc(c.name)}</h2>
        ${c.blurb ? `<p class="blurb">${esc(c.blurb)}</p>` : ""}
        ${figs(c.images, c.name)}
        <dl class="stats">
          ${c.hitDie ? `<div><dt>Hit die</dt><dd>d${c.hitDie}</dd></div>` : ""}
          <div${c.hitDie ? "" : ' class="wide"'}><dt>Ability score proficiencies</dt><dd>${esc((c.abilityProficiencies || []).map(abilityName).join(", ") || "None")}</dd></div>
          ${profRows}${choiceRows}
        </dl>
        ${featureList(c.features, "Class features", c.id === S.cls.id ? firstEntry().level : lvl())}
        ${c.multiclass ? `<h3>Multiclassing</h3><p class="hint">${esc(mcSummary(c))}</p>` : ""}
        ${equip.length || E.goldAlternative ? `<h3>Starting equipment</h3><ul class="plist">${equip.map(x => `<li>${x}</li>`).join("")}</ul>
          ${E.goldAlternative ? `<p class="hint">Or take ${esc(E.goldAlternative)} instead.</p>` : ""}${E.text ? `<p class="hint">${esc(E.text)}</p>` : ""}` : ""}
        ${(c.subclasses || []).length ? `<h3>${esc(c.subclassLabel || "Subclasses")}${c.subclassLevel ? tag("level " + c.subclassLevel) : ""}</h3><p class="hint">${c.subclasses.length} options. You'll choose one on the next step.</p>` : ""}` };
    }
  },

  /* ===== Subclass ===== */
  subclass: {
    body() {
      const es = classEntries(), many = es.length > 1;
      if (!es.length) return `<div class="empty"><p>Pick a class first.</p><p><button type="button" class="btn ghost" data-act="go" data-v="${STEPS.findIndex(x => x.id === "class")}">Go to Class</button></p></div>`;
      return es.map(e => {
        const c = e.c, head = many ? `<h3 class="mc-h">${esc(c.name)}${tag("level " + e.level)}</h3>` : "";
        if (!(c.subclasses || []).length) return head + `<p class="intro">${esc(c.name)}s don't have subclasses. Nothing to choose here.</p>`;
        const intro = subclassLater(e)
          ? `${esc(c.name)}s choose a subclass at level ${c.subclassLevel}. You can pick one now or leave it for later.`
          : `Choose your ${esc(c.name)} ${esc((c.subclassLabel || "subclass").toLowerCase())}. Selecting one shows its details.`;
        const d = domainEntry(), dom = !!d && d.uid === e.uid;
        return `${head}<p class="intro">${intro}</p>${subclassNeeded(e) ? "" : `<p class="hint">${tag("optional")}</p>`}
          ${dom && god() ? `<p class="hint gap">${esc(god().name)} offers: ${esc(god().domains.map(domainName).join(", "))}. ${esc(D.faith.domainNote || "")} To see others, change your god on the Faith step.</p>` : ""}
          <div class="cards">${c.subclasses.map(x => {
            const off = dom && god() && !(god().domains || []).includes(x.id) && e.st.sub !== x.id;
            return optCard("subclass", x, [x.source, x.blurb].filter(Boolean).join(" · "), e.st.sub === x.id, ` data-k="${esc(e.uid)}"${off ? " disabled" : ""}`); }).join("")}</div>
          ${e.sc ? `<section class="choices"${e.uid === subView || (!many && !e.uid) ? ' id="choices"' : ""}><h3>${esc(c.name)} · ${esc(e.sc.name)}</h3><button type="button" class="btn ghost details-btn" data-act="sub-details" data-k="${esc(e.uid)}">View ${esc(e.sc.name)} details</button></section>` : ""}`;
      }).join("");
    },
    issues() {
      const es = classEntries(); if (!es.length) return ["Pick a class first"];
      const o = [];
      es.forEach(e => { if (subclassNeeded(e) && !e.sc) o.push(es.length > 1 ? `${e.c.name}: pick your ${(e.c.subclassLabel || "subclass").toLowerCase()}` : "Pick a subclass"); });
      const d = domainEntry(); if (d && d.sc && god() && domainProblem()) o.push(domainProblem());
      return o;
    },
    preview() {
      const es = classEntries().filter(e => (e.c.subclasses || []).length); if (!es.length) return null;
      /* the class whose subclass was picked or viewed last, else the first one with a subclass */
      const e = es.find(x => x.uid === subView) || es.find(x => x.sc) || es[0], c = e.c, sc = e.sc;
      if (!sc) return empty("Subclass");
      const others = c.subclasses.filter(x => x.id !== sc.id);
      return { label: "Subclass details", html: `
        <h2>${esc(sc.name)} <span class="pv-sub">· ${esc(c.name)}</span></h2>
        ${sc.source ? `<p class="hint">${esc((D.classes.sources || {})[sc.source] || sc.source)}</p>` : ""}
        ${sc.blurb ? `<p class="blurb">${esc(sc.blurb)}</p>` : ""}
        ${figs(sc.images, sc.name)}
        ${featureList(sc.features, (c.subclassLabel || "Subclass") + " features", e.level)}
        ${c.blurb ? `<h3>About the ${esc(c.name)}</h3><p class="blurb sub">${esc(c.blurb)}</p>` : ""}
        ${others.length ? `<h3>Other options</h3><div class="sublist">${others.map(x => `<p><b>${esc(x.name)}</b>${x.blurb ? ` ${esc(x.blurb)}` : ""}</p>`).join("")}</div>` : ""}` };
    }
  },

  /* ===== Class features ===== */
  features: {
    body() {
      const es = classEntries(), many = es.length > 1;
      if (!es.length) return `<div class="empty"><p>Pick a class first.</p><p><button type="button" class="btn ghost" data-act="go" data-v="${STEPS.findIndex(x => x.id === "class")}">Go to Class</button></p></div>`;
      return es.map(e => {
        const c = e.c, sc = e.sc, xs = classChoices(e), F = featOf(e), path = e.first ? "cls.feat" : `multi.${multi().indexOf(e.st)}.feat`;
        let h = `${many ? `<h3 class="mc-h">${esc(c.name)}${tag("level " + e.level)}</h3>` : ""}<p class="intro">Choices your ${esc(c.name)}${sc ? ` (${esc(sc.name)})` : ""} makes at level ${e.level}.</p>`;
        if (!xs.length) return h + `<p class="hint">Nothing to choose here at level ${e.level}.</p>`;
        return h + xs.map(x => {
          const head = `<h3>${esc(x.label)}${x.src !== c.name ? tag(x.src) : ""}${x.optional ? tag("optional") : ""}</h3>`;
          if (x.type === "text") return head + (x.hint ? `<p class="hint">${esc(x.hint)}</p>` : "") +
            `<input type="text" data-k="${path}.${esc(x.key)}" value="${esc(F[x.key] || "")}" aria-label="${esc(x.label)}" autocomplete="off">`;
          const n = countAt(x, e.level), cur = arr(F[x.key]);
          const others = arr(x.notSameAs).flatMap(key => arr(F[key]));
          const list = x.type === "expertise" ? expertiseOptions(x).map(name => ({ name })) : (x.options || []).map(o => (typeof o === "string" ? { name: o } : o));
          const hint = `${x.hint ? esc(x.hint) + " " : ""}Choose ${n} · ${cur.length} of ${n} chosen`;
          if (!list.length) return head + `<p class="hint">${esc(x.hint || "")} No options yet — pick skills on the Class step first.</p>`;
          return head + `<p class="hint">${hint}</p><div class="chips">${list.map(o => {
            const why = optionBlocked(o, e), on = cur.includes(o.name), dup = !on && others.includes(o.name);
            return `<button type="button" class="chip" data-act="feat" data-scope="${esc(e.uid)}" data-k="${esc(x.key)}" data-v="${esc(o.name)}" data-max="${n}" aria-pressed="${on}"${(why || dup) && !on ? " disabled" : ""}${o.note ? ` title="${esc(o.note)}"` : ""}>${esc(o.name)}${why ? ` <small class="why">${esc(why)}</small>` : ""}</button>`;
          }).join("")}</div>${list.some(o => o.note) && x.type !== "expertise" ? `<p class="hint gap">Some options have other requirements; hover or long-press to see them.</p>` : ""}`;
        }).join("");
      }).join("");
    },
    issues() {
      const es = classEntries(); if (!es.length) return ["Pick a class first"];
      const o = [];
      es.forEach(e => classChoices(e).forEach(x => {
        if (x.optional) return;
        const F = featOf(e), label = es.length > 1 ? `${e.c.name}: ${x.label}` : x.label;
        if (x.type === "text") { if (!String(F[x.key] || "").trim()) o.push(label); return; }
        const n = countAt(x, e.level) - arr(F[x.key]).length; if (n > 0) o.push(`${label}: choose ${n} more`);
      }));
      return o;
    },
    preview() {
      const es = classEntries(); if (!es.length) return null;
      return { label: "Your features", html: es.map(e => {
        const c = e.c, sc = e.sc, xs = classChoices(e), F = featOf(e);
        return `<h2>${esc(c.name)}${sc ? ` <span class="pv-sub">· ${esc(sc.name)}</span>` : ""}</h2>
          <p class="hint">Level ${e.level}</p>
          ${xs.length ? `<dl class="stats">${xs.map(x => `<div class="wide"><dt>${esc(x.label)}</dt><dd>${esc(x.type === "text" ? F[x.key] || "—" : arr(F[x.key]).join(", ") || "—")}</dd></div>`).join("")}</dl>` : ""}
          ${featureList(c.features, "Class features", e.level)}
          ${sc ? featureList(sc.features, (c.subclassLabel || "Subclass") + " features", e.level) : ""}`;
      }).join("") };
    }
  },

  /* ===== Ability scores ===== */
  abilities: {
    body() {
      const p = PB(), left = pointsLeft(), bon = abilityBonuses();
      return `<p class="intro">${esc(p.note || "")}</p>
        <div class="pb-points${left < 0 ? " over" : left === 0 ? " done" : ""}"><b>${left}</b><span>of ${p.points} points left</span>
          <button type="button" class="btn ghost" data-act="pb-reset"${pointsSpent() ? "" : " disabled"}>Reset</button></div>
        <div class="pb" role="table" aria-label="Ability scores">
          <div class="pb-row pb-head" role="row"><span role="columnheader">Ability</span><span role="columnheader">Base</span><span role="columnheader">Bonuses</span><span role="columnheader">Total</span></div>
          ${abilities().map(a => {
            const v = baseScore(a.id), up = v + 1, canUp = up <= p.max && costOf(up) - costOf(v) <= left, canDown = v - 1 >= p.min;
            const bits = bon.filter(b => b.by[a.id]).map(b => `<span class="pb-bonus ${b.by[a.id] < 0 ? "neg" : ""}">${signed(b.by[a.id])} <small>${esc(b.source)}</small></span>`).join("");
            const t = totalScore(a.id);
            return `<div class="pb-row" role="row">
              <span class="pb-name" role="cell"><b>${esc(a.name)}</b><small>${esc(a.id)}</small></span>
              <span class="pb-ctl" role="cell">
                <button type="button" class="pb-btn" data-act="pb" data-k="${a.id}" data-v="-1" aria-label="Lower ${esc(a.name)}"${canDown ? "" : " disabled"}>−</button>
                <output class="pb-val" aria-live="polite">${v}</output>
                <button type="button" class="pb-btn" data-act="pb" data-k="${a.id}" data-v="1" aria-label="Raise ${esc(a.name)}"${canUp ? "" : " disabled"}>+</button>
              </span>
              <span class="pb-bonuses" role="cell">${bits || '<span class="pb-none">—</span>'}</span>
              <span class="pb-total" role="cell"><span class="eq">=</span><b>${t}</b><small>${signed(modOf(t))}</small></span>
            </div>`;
          }).join("")}
        </div>
        ${bon.length ? "" : `<p class="hint gap">Bonuses from your race and origin will show here once you pick them.</p>`}`;
    },
    issues() { const l = pointsLeft(); return l > 0 ? [`Spend all ${PB().points} points (${l} left)`] : l < 0 ? [`${-l} points over budget`] : []; },
    preview() {
      const p = PB(), bon = abilityBonuses();
      const vals = Object.keys(p.costs).map(Number).sort((a, b) => a - b);
      return { label: "Point buy", html: `<h2>Point costs</h2>
        <table class="mini pb-costs"><tbody>${vals.map(v => `<tr><td>${v}</td><td>${p.costs[v]} ${p.costs[v] === 1 ? "point" : "points"}</td></tr>`).join("")}</tbody></table>
        <h3>Bonuses</h3>${bon.length ? `<dl class="stats">${bon.map(b => `<div class="wide"><dt>${esc(b.source)}</dt><dd>${esc(Object.entries(b.by).map(([k, n]) => `${abilityName(k)} ${signed(n)}`).join(", "))}</dd></div>`).join("")}</dl>`
          : `<p class="hint">None yet. Race and origin increases appear here, and faction bonuses will too once that step exists.</p>`}` };
    }
  },

  /* ===== Origin ===== */
  origin: {
    body() {
      const O = D.origins;
      let h = `<p class="intro">${esc(O.intro || "")}</p><h3>Nation</h3><div class="cards">${O.nations.map(n => {
        const A = normalizeASI(n.abilityScoreIncrease, n.id, null);
        return optCard("nation", n, [asiSummary(A.fixed, A.choices, "").replace(/\+(\d+) to an ability of your choice/, "Any ability +$1"), `${(n.origins || []).length} origins`].join(" · "), S.origin.nation === n.id);
      }).join("")}</div>`;
      const n = nation(); if (!n) return h;
      const o = origin(), A = nationASI();
      h += `<section class="choices" id="choices"><h3>${esc(n.name)}${o ? ` · ${esc(o.name)}` : ""}</h3>${detailsBtn(o ? o.name : n.name)}
        <h3>Origin</h3><div class="cards">${(n.origins || []).map(x => `<button type="button" class="card text-only" data-act="origin" data-v="${esc(x.id)}" aria-pressed="${S.origin.id === x.id}"><b>${esc(x.name)}</b>${x.region ? `<small>${esc(x.region)}</small>` : ""}${x.sample ? '<i class="badge">sample</i>' : ""}</button>`).join("")}</div>`;
      if (A.choices.length) h += `<h3>Ability score increase</h3>` + asiUI("origin", A.choices, S.origin.asi);
      originChoices().forEach(c => {
        const n = c.count || 1, cur = arr(S.origin.prof[c.key]);
        h += `<h3>${esc(c.label)}</h3><p class="hint">Choose ${n}</p><div class="chips">${resolveList(c.from).map(o =>
          `<button type="button" class="chip" data-act="oprof" data-k="${esc(c.key)}" data-v="${esc(o)}" data-max="${n}" aria-pressed="${cur.includes(o)}">${esc(o)}</button>`).join("")}</div>`;
      });
      return h + "</section>";
    },
    issues() {
      const n = nation(); if (!n) return ["Pick a nation"];
      const o = [];
      if (!origin()) o.push("Pick an origin");
      o.push(...asiMissing(nationASI().choices, S.origin.asi));
      originChoices().forEach(c => { if (arr(S.origin.prof[c.key]).length < (c.count || 1)) o.push(c.label); });
      return o;
    },
    preview() {
      const n = nation(); if (!n) return empty("Origin");
      const o = origin(), A = nationASI(), b = boonOf(o);
      const profRows = (P, pre) => Object.keys(P || {}).filter(k => (P[k] || []).length).map(k => `<div class="wide"><dt>${esc(pre + profLabel(k))}</dt><dd>${esc(P[k].join(", "))}</dd></div>`).join("");
      return { label: "Origin details", html: `
        <h2>${esc(n.name)}</h2>
        ${n.blurb ? `<p class="blurb">${esc(n.blurb)}</p>` : ""}
        ${figs(n.images, n.name)}
        <dl class="stats">
          <div class="wide"><dt>Ability score increase</dt><dd>${esc(asiSummary(A.fixed, A.choices, A.text))}</dd></div>
          ${profRows(n.proficiencies, "")}
          ${(n.proficiencyChoices || []).map(c => `<div class="wide"><dt>Choose ${c.count || 1}</dt><dd>${esc(resolveList(c.from).join(" or "))}</dd></div>`).join("")}
        </dl>
        ${o ? `<h3>${esc(o.name)}${o.region ? tag(o.region) : ""}</h3>
          ${o.blurb ? `<p class="blurb sub">${esc(o.blurb)}</p>` : ""}
          <dl class="stats">
            ${o.region ? `<div class="wide"><dt>Region</dt><dd>${esc(o.region)}</dd></div>` : ""}
            ${profRows(o.proficiencies, "")}
            ${(o.proficiencyChoices || []).map(c => `<div class="wide"><dt>Choose ${c.count || 1}</dt><dd>${esc(resolveList(c.from).join(" or "))}</dd></div>`).join("")}
            ${b ? `<div class="wide"><dt>${esc(boonLabel())}</dt><dd>${b.name ? `<b>${esc(b.name)}.</b> ` : ""}${esc(b.text)}</dd></div>` : ""}
          </dl>` : ""}
        <h3>Origins in ${esc(n.name)}</h3><div class="sublist">${(n.origins || []).map(x =>
          `<p${S.origin.id === x.id ? ' class="is-picked"' : ""}><b>${esc(x.name)}</b>${esc([x.region, ...allProfs(x.proficiencies)].filter(Boolean).join(" · "))}</p>`).join("")}</div>` };
    }
  },

  /* ===== Background ===== */
  background: {
    body() {
      const B = D.backgrounds, cc = customCfg();
      const groups = [...new Set(B.backgrounds.map(b => b.source || ""))];
      let h = `<p class="intro">${esc(B.intro || "")}</p>
        <input type="search" class="search" data-filter="bg" placeholder="Search ${B.backgrounds.length} backgrounds" aria-label="Search backgrounds" autocomplete="off">
        ${groups.map(g => `<div class="fgroup" data-filter-group="bg"><h3>${esc(srcName(B, g) || "Backgrounds")}</h3><div class="cards">${B.backgrounds.filter(b => (b.source || "") === g).map(b =>
          optCard("bg", b, (b.proficiencies && b.proficiencies.skills || []).join(", "), S.bg.id === b.id, ` data-filter-item="bg" data-name="${esc(b.name.toLowerCase())}"`)).join("")}</div></div>`).join("")}
        ${cc.enabled !== false ? `<div class="fgroup" data-filter-group="bg"><h3>Your own</h3><div class="cards">${optCard("bg", { id: CUSTOM_ID, name: cc.name || "Custom background" }, "Write your own", S.bg.id === CUSTOM_ID, ` data-filter-item="bg" data-name="custom ${esc((cc.name || "").toLowerCase())}"`)}</div></div>` : ""}`;
      const b = bg(); if (!b) return h;
      h += `<section class="choices" id="choices"><h3>${esc(b.custom && S.bg.custom.name.trim() ? S.bg.custom.name : b.name)}</h3>${detailsBtn(b.name)}`;
      if (b.custom) h += field("bg.custom.name", "Background name", "Optional");
      else {
        const P = b.proficiencies || {};
        const fixed = Object.keys(P).filter(k => (P[k] || []).length).map(k => `${profLabel(k)}: ${P[k].join(", ")}`);
        if (fixed.length) h += `<p class="hint gap">${esc(fixed.join(" · "))}</p>`;
        const mine = classGranted();
        bgChoices().forEach(pc => {
          const n = pc.count || 1, cur = arr(S.bg.prof[pc.key]);
          const taken = lc([...allProfs(P), ...raceGranted(), ...originGranted(), ...mine, ...bgChoices().filter(x => x.key !== pc.key).flatMap(x => arr(S.bg.prof[x.key]))]);
          h += `<h3>${esc(pc.label)}</h3><p class="hint">Choose ${n} · ${cur.length} of ${n} chosen</p><div class="chips">${resolveList(pc.from).map(o =>
            `<button type="button" class="chip" data-act="bprof" data-k="${esc(pc.key)}" data-v="${esc(o)}" data-max="${n}" aria-pressed="${cur.includes(o)}"${taken.has(o.toLowerCase()) && !cur.includes(o) ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
        });
      }
      const nL = bgLangCount(b);
      if (nL) {
        const L = sized(S.bg.langs, nL), text = b.custom ? cc.languageText : (b.languages || {}).text;
        h += `<h3>${nL > 1 ? "Languages" : "Language"}</h3><p class="hint">${esc(text || `Choose ${nL} new ${nL > 1 ? "languages" : "language"}.`)}</p>
          <div class="slots">${L.map((v, i) => `<label><i>${i + 1}</i><input type="text" data-k="bg.langs.${i}" value="${esc(v)}" aria-label="Language ${i + 1}" list="dl-bg-langs"></label>`).join("")}</div>
          <datalist id="dl-bg-langs">${bgLangList(b).map(x => `<option value="${esc(x)}">`).join("")}</datalist>`;
      }
      if (b.custom) h += `<h3>Equipment</h3>` + area("bg.custom.equipment", "What you carry", "One item per line.");
      else {
        if ((b.equipment || []).length) h += `<h3>Equipment</h3><ul class="plist">${b.equipment.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
        bgTables().forEach(t => { h += tableUI("bg", t, S.bg.tables, "bg.tables"); });
      }
      const pts = personaTables(), written = PERSONA.filter(([k]) => b.custom || !(b[k] || []).length);
      if (pts.length) h += `<h3>Personality</h3><p class="hint">For each of these, roll, pick one, or write your own.</p>` + pts.map(t => tableUI("persona", t, S.bg.persona, "bg.persona")).join("");
      if (written.length) h += `${pts.length ? "" : `<h3>Personality</h3>`}<p class="hint">Write your own${b.custom ? "" : ", or use the tables in the book"}.</p>` + written.map(([k, label]) => area(`bg.persona.${k}.text`, label)).join("");
      return h + "</section>";
    },
    issues() {
      const b = bg(); if (!b) return ["Pick a background"];
      const o = [], nL = bgLangCount(b);
      bgChoices().forEach(c => { const n = (c.count || 1) - arr(S.bg.prof[c.key]).length; if (n > 0) o.push(`${c.label}: choose ${n} more`); });
      if (nL) {
        const L = S.bg.langs.slice(0, nL).map(x => (x || "").trim()).filter(Boolean);
        if (L.length < nL) o.push(nL > 1 ? "Languages" : "Language");
        const known = knownLanguages("bg");
        L.filter(x => known.includes(x.toLowerCase())).forEach(x => o.push(`You already know ${x}`));
        if (new Set(L.map(x => x.toLowerCase())).size < L.length) o.push("Languages must be different");
      }
      if (b.custom && !S.bg.custom.equipment.trim()) o.push("Equipment");
      if (!b.custom) bgTables().forEach(t => { if (tableMissing(t, S.bg.tables)) o.push(t.name); });
      personaTables().forEach(t => { if (tableMissing(t, S.bg.persona)) o.push(t.name); });
      PERSONA.filter(([k]) => b.custom || !(b[k] || []).length).forEach(([k, label]) => { if (!String((S.bg.persona[k] || {}).text || "").trim()) o.push(label); });
      return o;
    },
    preview() {
      const b = bg(); if (!b) return empty("Background");
      if (b.custom) return { label: "Background details", html: `<h2>${esc(S.bg.custom.name.trim() || b.name)}</h2>
        ${b.blurb ? `<p class="blurb">${esc(b.blurb)}</p>` : ""}
        <dl class="stats"><div class="wide"><dt>Languages</dt><dd>${bgLangCount(b)} new common ${bgLangCount(b) > 1 ? "languages" : "language"} of your choice</dd></div>
        <div class="wide"><dt>Equipment</dt><dd>You list it</dd></div><div class="wide"><dt>Personality</dt><dd>You write your own trait, ideal, bond and flaw</dd></div></dl>` };
      const L = b.languages || {}, P = b.proficiencies || {}, gf = b.grantsFeat && featById(b.grantsFeat);
      const langText = [...(L.known || []), L.choose ? `${L.choose} of your choice` : ""].filter(Boolean).join(", ");
      return { label: "Background details", html: `
        <h2>${esc(b.name)}</h2>${b.source ? `<p class="hint">${esc(srcName(D.backgrounds, b.source))}</p>` : ""}
        ${b.blurb ? `<p class="blurb">${esc(b.blurb)}</p>` : ""}${figs(b.images, b.name)}
        <dl class="stats">
          ${Object.keys(P).filter(k => (P[k] || []).length).map(k => `<div class="wide"><dt>${esc(profLabel(k))}</dt><dd>${esc(P[k].join(", "))}</dd></div>`).join("")}
          ${bgChoices().map(c => `<div class="wide"><dt>${esc(c.label)} — choose ${c.count || 1}</dt><dd>${esc(resolveList(c.from).length > 10 ? `Any (${resolveList(c.from).length} options)` : resolveList(c.from).join(", "))}</dd></div>`).join("")}
          <div class="wide"><dt>Languages</dt><dd>${esc(langText || "None")}${L.text ? `<br>${esc(L.text)}` : ""}</dd></div>
          <div class="wide"><dt>Equipment</dt><dd>${esc((b.equipment || []).join(", ") || "None")}</dd></div>
          ${b.feature ? `<div class="wide"><dt>Feature</dt><dd>${esc(b.feature)}</dd></div>` : ""}
          ${gf ? `<div class="wide"><dt>Grants feat</dt><dd>${esc(gf.name)}</dd></div>` : ""}
        </dl>
        ${b.url ? `<p class="hint gap"><a href="${esc(b.url)}" target="_blank" rel="noopener">Read ${esc(b.name)} on Wikidot</a></p>` : ""}
        ${b.notes ? `<p class="hint">Note: ${esc(b.notes)}</p>` : ""}
        ${bgTables().map(miniTable).join("")}${personaTables().map(miniTable).join("")}` };
    }
  },

  /* ===== Alignment ===== */
  alignment: {
    body() {
      const A = D.alignments, X = A.axes, cur = alignment(), m = mergedRace();
      const scale = ax => `<div class="axis"><h3>${esc(ax.label)}</h3>${ax.question ? `<p class="axis-q">${esc(ax.question)}</p>` : ""}<p>${esc(ax.text)}</p>
        <ol class="axis-ends">${ax.ends.map(e => `<li><b>${esc(e.name)}</b>${esc(e.text)}</li>`).join("")}</ol></div>`;
      let h = `<p class="intro">${esc(A.intro || "")}</p><div class="axes">${scale(X.order)}${scale(X.morality)}</div>`;
      if (m && m.alignment.length) h += `<p class="hint gap">${esc(m.subName || m.name)}: ${m.alignment.map(l => esc(l.text)).join(" ")}</p>`;
      if (patron() && patronRule().alignmentMustShareAxis) { const pa = byId(A.alignments, patron().alignment); h += `<p class="hint gap">Your weapon, ${esc(patron().name)}, is ${esc(pa ? pa.name : "")}. You must share at least one half of its alignment.</p>`; }
      h += `<div class="align-grid" role="group" aria-label="Alignment"><span></span>${X.order.ends.map(e => `<span class="ag-col">${esc(e.name)}</span>`).join("")}
        ${X.morality.ends.map(mo => `<span class="ag-row">${esc(mo.name)}</span>${X.order.ends.map(o => {
          const a = A.alignments.find(x => x.order === o.id && x.morality === mo.id); if (!a) return "<span></span>";
          return `<button type="button" class="acell ag-${mo.id}" data-act="align" data-v="${esc(a.id)}" aria-pressed="${S.alignment === a.id}"${a.allowed === false || (S.alignment !== a.id && patronAlignProblem(S.patron, a.id)) ? " disabled" : ""}>
            <b>${esc(a.abbr)}</b><small>${esc(a.name)}</small>${a.allowed === false ? `<small class="why">${esc(a.note || "Not allowed")}</small>` : ""}</button>`; }).join("")}`).join("")}</div>`;
      if (cur) h += `<section class="choices narrow-only" id="choices"><h3>${esc(cur.name)}</h3><p>${esc(cur.blurb)}</p>${cur.question ? `<p class="axis-q">“${esc(cur.question)}”</p>` : ""}</section>`;
      if (A.footnote) h += `<p class="hint gap">${esc(A.footnote)}</p>`;
      return h;
    },
    issues() { const a = alignment(); return !a ? ["Pick an alignment"] : a.allowed === false ? [`${a.name} isn't available in this campaign`] : patronAlignProblem() ? [patronAlignProblem()] : []; },
    preview() {
      const a = alignment(); if (!a) return empty("Alignment");
      const X = D.alignments.axes, o = X.order.ends.find(e => e.id === a.order), mo = X.morality.ends.find(e => e.id === a.morality);
      return { label: "Alignment details", html: `<h2>${esc(a.name)}</h2>${a.question ? `<p class="axis-q">“${esc(a.question)}”</p>` : ""}
        <p class="blurb">${esc(a.blurb)}</p>
        <dl class="stats"><div class="wide"><dt>${esc(X.order.label)}: ${esc(o.name)}</dt><dd>${esc(o.text)}</dd></div>
        <div class="wide"><dt>${esc(X.morality.label)}: ${esc(mo.name)}</dt><dd>${esc(mo.text)}</dd></div>
        ${a.note ? `<div class="wide"><dt>Note</dt><dd>${esc(a.note)}</dd></div>` : ""}</dl>` };
    }
  },

  /* ===== Faction ===== */
  faction: {
    body() {
      const FD = D.factions, NF = FD.noFaction || {}, f = faction();
      let h = `<p class="intro">${esc(FD.intro || "")}</p><div class="cards">${FD.factions.map(x => optCard("faction", x, x.homeBase || "", S.faction.id === x.id)).join("")}
        ${NF.enabled !== false ? optCard("faction", { id: NO_FACTION, name: NF.name || "No faction" }, "Unaffiliated", noFaction()) : ""}</div>`;
      if (!f) return h + (!noFaction() ? "" : `<section class="choices" id="choices"><h3>${esc(NF.name || "No faction")}</h3>${NF.blurb ? `<p class="hint">${esc(NF.blurb)}</p>` : ""}
        ${(NF.benefits || []).length ? `<ul class="nf-list">${NF.benefits.map((b, bi) => benefitHTML(b, 0, bi, true)).join("")}</ul>` : ""}</section>`);
      const rank = factionRank(), open = featSlots().filter(sl => !sl.fixedFeat && !sl.featOnly).length;
      h += `<section class="choices" id="choices"><h3>${esc(f.name)}</h3>${detailsBtn(f.name)}
        <p class="rank-now">Rank ${rank} of ${f.ranks.length}: <b>${esc(f.ranks[rank - 1].name)}</b></p>
        <p class="hint">${esc(FD.rankText || "")}${open ? ` At level ${lvl()} you have ${open} Ability Score Improvement${open > 1 ? "s" : ""} to spend.` : ""}</p>`;
      const st = starterASI();
      if (st.fixed.length || st.choices.length) h += `<h3>Starting bonus</h3>${st.fixed.length ? `<p class="hint">${esc(st.fixed.map(x => `+${x.amount} ${abilityName(x.ability)}`).join(", "))}</p>` : ""}${asiUI("faction", st.choices, S.faction.asi)}`;
      h += `<h3>Ranks</h3><ol class="ranks">${f.ranks.map((r, ri) => {
        const live = ri < rank;
        return `<li class="rank${live ? "" : " locked"}"><p class="rank-h"><span>Rank ${ri + 1}</span> <b>${esc(r.name)}</b>${live ? tag(ri === 0 ? "joined" : "reached") : tag(ri === rank ? "next" : "locked")}</p>
          <ul>${(r.benefits || []).map((b, bi) => benefitHTML(b, ri, bi, live)).join("")}</ul></li>`; }).join("")}</ol>`;
      return h + "</section>";
    },
    issues() {
      const f = faction(); if (!f && !noFaction()) return ["Choose a faction, or no faction"];
      const o = asiMissing(factionASI().choices, S.faction.asi);
      factionProfChoices().forEach(c => { const n = (c.count || 1) - arr(S.faction.prof[c.key]).length; if (n > 0) o.push(`${c.label || profLabel(c.category)}: choose ${n} more`); });
      return o;
    },
    preview() {
      const FD = D.factions, f = faction();
      if (noFaction()) return { label: "Faction details", html: `<h2>${esc(FD.noFaction.name || "No faction")}</h2><p class="blurb">${esc(FD.noFaction.blurb || "")}</p>
        ${(FD.noFaction.benefits || []).length ? `<h3>Benefits</h3><ul class="nf-list">${FD.noFaction.benefits.map((b, bi) => benefitHTML(b, 0, bi, false)).join("")}</ul>` : ""}` };
      if (!f) return empty("Faction");
      const rank = factionRank(), B = f.beliefs;
      return { label: "Faction details", html: `
        <h2>${esc(f.name)}</h2>${f.blurb ? `<p class="blurb">${esc(f.blurb)}</p>` : ""}${figs(f.images, f.name)}
        <dl class="stats">
          ${B ? `<div class="wide"><dt>Beliefs</dt><dd>${Array.isArray(B) ? `<ul class="plist">${B.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : esc(B)}</dd></div>` : ""}
          <div class="wide"><dt>Leader</dt><dd>${esc(f.leader || "—")}</dd></div>
          <div class="wide"><dt>Home base</dt><dd>${esc(f.homeBase || "—")}</dd></div>
          <div class="wide"><dt>Starting bonus</dt><dd>${esc(starterText(f) || "None")}</dd></div>
        </dl>
        <h3>Ranks</h3><ol class="ranks">${f.ranks.map((r, ri) => `<li class="rank${ri < rank ? "" : " locked"}"><p class="rank-h"><span>Rank ${ri + 1}</span> <b>${esc(r.name)}</b>${ri === rank - 1 ? tag("you") : ""}</p>
          <ul>${(r.benefits || []).map((b, bi) => benefitHTML(b, ri, bi, false)).join("")}</ul></li>`).join("")}</ol>` };
    }
  },

  /* ===== Personal details ===== */
  details: {
    body() {
      const F = (D.settings.details || {}).fields || [], m = mergedRace();
      const ref = f => !m ? "" : f.race === "age" && m.age.length ? `${m.subName || m.name}: ${m.age.map(l => l.text).join(" ")}`
        : f.race === "size" && m.size.lines.length ? `${m.subName || m.name}: ${m.size.lines.map(l => l.text).join(" ")}` : "";
      return `<p class="intro">${esc((D.settings.details || {}).intro || "")}</p><div class="dgrid">${F.map(f =>
        `<div class="${f.wide ? "wide" : ""}">${field(`details.${f.id}`, esc(f.label) + (f.required === false ? tag("optional") : ""), f.hint || ref(f), f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : "")}</div>`).join("")}</div>`;
    },
    issues() { return ((D.settings.details || {}).fields || []).filter(f => f.required !== false && !String(S.details[f.id] || "").trim()).map(f => f.label); },
    preview() {
      const m = mergedRace(); if (!m) return null;
      return { label: "Race reference", html: `<h2>${esc(m.subName || m.name)}</h2><dl class="stats">
        ${m.age.length ? `<div class="wide"><dt>Age</dt><dd>${lineHTML(m.age)}</dd></div>` : ""}
        <div class="wide"><dt>Size</dt><dd>${esc(m.size.category)}${m.size.lines.length ? `<br>${lineHTML(m.size.lines)}` : ""}</dd></div></dl>` };
    }
  },

  /* ===== Patron (warlocks only) ===== */
  patron: {
    body() {
      const P = D.patrons, e = patronEntry();
      if (!e) return `<div class="empty"><p>${esc(P.notWarlockText || "")}</p></div>`;
      const c = e.c;
      if (!e.sc) return `<p class="intro">${esc(P.intro || "")}</p><div class="empty"><p>Pick your ${esc((c.subclassLabel || "subclass").toLowerCase())} first.</p><p><button type="button" class="btn ghost" data-act="go" data-v="${STEPS.findIndex(x => x.id === "subclass")}">Go to Subclass</button></p></div>`;
      const list = patronsFor(), R = patronRule(), weapon = R.kind === "weapon", al = alignment();
      let h = `<p class="intro">${esc(P.intro || "")}</p><p class="hint">${esc(e.sc.name)}</p>`;
      if (!list.length) return h + `<div class="empty"><p>${esc(P.noPatronsText || "")}</p></div>`;
      if (R.alignmentMustShareAxis) h += `<p class="hint gap">${esc(R.alignmentText || "")}${al ? ` Yours is ${esc(al.name)}.` : ""}</p>`
        + (al ? "" : `<p><button type="button" class="btn ghost" data-act="go" data-v="${STEPS.findIndex(x => x.id === "alignment")}">Pick your alignment first</button></p>`);
      h += `<div class="cards">${list.map(x => {
        const xa = byId(D.alignments.alignments, x.alignment), bad = !!patronAlignProblem(x.id) && S.patron !== x.id;
        return optCard("patron", x, [x.title, xa && xa.abbr, bad ? "Doesn't match your alignment" : ""].filter(Boolean).join(" · "), S.patron === x.id, bad ? " disabled" : "");
      }).join("")}</div>`;
      const p = patron(); if (!p) return h;
      h += `<section class="choices" id="choices"><h3>${esc(p.name)}</h3>${p.title ? `<p class="axis-q">${esc(p.title)}</p>` : ""}${detailsBtn(p.name)}`;
      if (patronAlignProblem()) h += `<p class="hint warn-t">${esc(patronAlignProblem())}.</p>`;
      if (!weapon && (p.spells || []).length) h += `<p class="hint gap">${esc(P.spellsLabel || "Extra spells")}: ${esc(p.spells.join(", "))}</p>`;
      return h + "</section>";
    },
    issues() {
      const e = patronEntry(); if (!e) return [];
      if (!e.sc) return ["Pick a subclass first"];
      if (!patronsFor().length) return [];
      if (!patron()) return ["Choose a patron"];
      return patronAlignProblem() ? [patronAlignProblem()] : [];
    },
    preview() {
      const e = patronEntry(); if (!e || !e.sc || !patronsFor().length) return null;
      const p = patron(); if (!p) return empty("Patron");
      const R = patronRule(), xa = byId(D.alignments.alignments, p.alignment);
      return { label: "Patron details", html: `
        <h2>${esc(p.name)}</h2>${p.title ? `<p class="axis-q">${esc(p.title)}</p>` : ""}
        ${figs(p.images, p.name, true)}
        ${p.blurb ? `<p class="blurb">${esc(p.blurb)}</p>` : ""}
        <dl class="stats"><div class="wide"><dt>Pact</dt><dd>${esc(e.sc.name)}</dd></div>
          <div class="wide"><dt>Alignment</dt><dd>${esc(xa ? xa.name : p.alignment || "—")}</dd></div>
          ${R.kind !== "weapon" ? `<div class="wide"><dt>${esc(D.patrons.spellsLabel || "Extra spells")}</dt><dd>${esc((p.spells || []).join(", ") || "None")}</dd></div>` : ""}</dl>
        ${R.kind === "weapon" ? statBlock(p.statBlock, p.name) : ""}` };
    }
  },

  /* ===== Equipment (summary) ===== */
  equipment: {
    body() {
      const G = equipmentGroups();
      return `<p class="intro">Everything your character carries, gathered from your choices. To change something, edit it on the step it came from.</p>
        ${G.length ? G.map(gr => `<section class="egroup"><div class="egroup-h"><h3>${esc(gr.source)}</h3>${gr.step !== "equipment" ? `<button type="button" class="btn ghost sm" data-act="go" data-v="${stepIdx(gr.step)}">Edit</button>` : ""}</div>
          ${gr.items.length ? `<ul class="plist">${gr.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}${gr.warn ? `<p class="hint warn-t">${esc(gr.warn)}</p>` : ""}</section>`).join("")
          : `<div class="empty"><p>No equipment yet.</p><p class="hint">Your class, background, faction and faith add to this list.</p></div>`}
        <h3>Anything else</h3>${area("extraEquipment", "Extra items", "One per line: things your DM gives you, or gear you buy with starting gold.")}`;
    },
    issues() { return equipmentGroups().filter(g => g.warn).map(g => `${g.source}: ${g.warn.toLowerCase()}`); },
    preview() { return null; }
  },

  /* ===== Review ===== */
  review: {
    body() {
      const sh = buildSheet(), todo = STEPS.map((st, i) => ({ st, i, n: view(st) && st.id !== "review" ? issuesOf(st).length : 0 })).filter(x => x.n);
      let h = `<p class="intro">A summary of every choice. Save your character to a file to keep it or move it to another device, or export a character sheet.</p>`;
      h += todo.length ? `<div class="need"><b>Still to finish</b><div class="chips">${todo.map(x => `<button type="button" class="chip" data-act="go" data-v="${x.i}">${esc(x.st.nav || x.st.title)} <small class="why">${x.n}</small></button>`).join("")}</div></div>`
        : `<p class="done-note">✓ Every step is complete.</p>`;
      h += levelUpHTML();
      h += `<section class="export"><h3>Save &amp; export</h3>
        <div class="row">
          <button type="button" class="btn" data-act="exp-erie">Save character (.erie)</button>
        </div>
        <div class="row">
          <button type="button" class="btn ghost" data-act="exp-pdf">Character sheet (PDF)</button>
          <button type="button" class="btn ghost" data-act="exp-txt">Character sheet (text)</button>
          <button type="button" class="btn ghost" data-act="copy-txt">Copy sheet text</button>
        </div>
        <p class="hint" id="review-msg" role="status">${esc(reviewMsg)}</p>
        ${inClaude() ? `<p class="hint">In this preview, saved characters are named .erie.json. On your own server they're .erie files. Load either with “Load character” at the top.</p>` : ""}</section>`;
      h += sh.sections.map(x => `<section class="rsec"><div class="egroup-h"><h3>${esc(x.title)}</h3>${x.step >= 0 ? `<button type="button" class="btn ghost sm" data-act="go" data-v="${x.step}">Edit</button>` : ""}</div>
        ${x.abilities ? `<div class="aboxes">${x.abilities.map(a => `<div class="abox"><small>${esc(a.id)}</small><b>${a.score}</b><span>${sign(a.mod)}</span></div>`).join("")}</div>` : ""}
        <dl class="rlist">${x.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>`).join("");
      return h;
    },
    issues() { return []; },
    preview() { return null; }
  },

  /* ===== Spellcasting ===== */
  spells: {
    body() {
      const P = D.spells, ctx = spellCtx(), list = spellListFilter(), lv = S.spellUI.level, shown = spellsShown(), q = (S.spellUI.q || "").toLowerCase();
      const own = new Set(classEntries().map(ownSpellList).filter(Boolean));
      let h = `<p class="intro">${esc(P.intro || "")}</p><div id="spell-top">${spellTopHTML(ctx)}</div>
        <h3>All spells</h3><div class="sfilters"><label class="field sel"><span>Class</span><select data-change="spell-list">
          <option value=""${!list ? " selected" : ""}>All classes</option>
          ${Object.entries(P.classLists).map(([id, L]) => `<option value="${esc(id)}"${list === id ? " selected" : ""}>${esc(L.name)}${own.has(id) ? " (yours)" : ""}</option>`).join("")}</select></label>
          <input type="search" class="search" data-filter="spell" value="${esc(S.spellUI.q || "")}" placeholder="Search spell names" aria-label="Search spells" autocomplete="off"></div>
        <div class="chips lvls" role="group" aria-label="Spell level"><button type="button" class="chip" data-act="spell-level" data-v="" aria-pressed="${lv === ""}">All</button>${P.levels.map((n, i) =>
          `<button type="button" class="chip${ctx.cur && ctx.cur.kind === "class" && i > ctx.cur.maxLevel ? " dim" : ""}" data-act="spell-level" data-v="${i}" aria-pressed="${lv === String(i)}">${i ? i : esc(n)}</button>`).join("")}</div>
        <p class="hint">${shown.length} spell${shown.length === 1 ? "" : "s"}${lv !== "" ? ` · ${esc(levelName(+lv))}${+lv ? " level" : "s"}` : ""}${list ? ` · ${esc(listName(list))}` : ""}${ctx.cur ? ` · + adds to ${esc(ctx.cur.label)}` : ""}</p>
        <div class="slist">${shown.map(sp => spellRow(sp, ctx)).join("")}</div>
        <p class="hint" id="spell-none"${shown.some(x => spellMatches(x, q)) ? " hidden" : ""}>No spells match.</p>`;
      return h;
    },
    issues() { const ctx = spellCtx(); return ctx.targets.flatMap(t => targetStatus(t, ctx).need); },
    preview() {
      const sp = spellById(S.spellUI.view);
      if (!sp) return { label: "Spell details", html: `<div class="pv-empty">Select a spell to see its details here.</div>` };
      const ctx = spellCtx(), ps = pickState(sp, ctx), misfit = ctx.cur && ctx.cur.kind === "choice" ? choiceMisfit(ctx.cur, sp, ctx.maxLevel) : "";
      const btn = ps.state === "granted" ? `<p class="hint">★ Granted by ${esc(ps.by)}</p>`
        : ps.state === "other" ? `<p class="hint">✓ Chosen for ${esc(ps.by)}</p>`
        : ps.state === "none" ? ""
        : `<p><button type="button" class="btn${ps.state === "mine" ? " ghost" : ""}" data-act="spell-pick" data-v="${esc(sp.id)}">${ps.state === "mine" ? "Remove from" : "Add to"} ${esc(ctx.cur.label)}</button></p>${misfit && ps.state !== "mine" ? `<p class="hint warn-t">Doesn't fit this pick: ${esc(misfit)}.</p>` : ""}`;
      return { label: "Spell details", html: `
        <h2>${esc(sp.name)}</h2><p class="axis-q">${esc(spellLine(sp))}${sp.ritual ? " (ritual)" : ""}${sp.source ? tag(sp.source) : ""}${sp.tag ? tag(sp.tag) : ""}</p>
        ${btn}
        <dl class="stats">
          <div><dt>Casting time</dt><dd>${esc(sp.castingTime)}${sp.ritual ? " or ritual" : ""}</dd></div>
          <div><dt>Range</dt><dd>${esc(sp.range)}</dd></div>
          <div><dt>Components</dt><dd>${esc(sp.components)}</dd></div>
          <div><dt>Duration</dt><dd>${esc(sp.duration)}</dd></div>
          <div class="wide"><dt>Classes</dt><dd>${esc(arr(sp.classes).map(listName).join(", ") || "None")}</dd></div>
        </dl>
        ${sp.description ? `<h3>Effect</h3>${sp.description.split(/\n\n+/).map(p => `<p>${esc(p)}</p>`).join("")}` : ""}
        ${sp.higherLevels ? `<h3>At higher levels</h3><p>${esc(sp.higherLevels)}</p>` : ""}
        ${sp.url ? `<p class="hint gap"><a href="${esc(sp.url)}" target="_blank" rel="noopener">${sp.description ? "View on Wikidot" : "Read the full spell on Wikidot"}</a></p>` : ""}` };
    }
  },

  /* ===== Faith ===== */
  faith: {
    body() {
      const F = D.faith, NG = F.noGod || {}, HS = F.holySymbol || {}, g = god(), none = noGod();
      const de = domainEntry(), cleric = !!de, sc = cleric ? de.sc : null, needGod = cleric && F.clericNeedsGod !== false;
      let h = `<p class="intro">${esc(F.intro || "")}</p>`;
      if (cleric) h += `<p class="hint">${esc(F.domainNote || "")}${sc ? ` Gods offering ${esc(domainName(sc.id))} are marked ✓.` : ""}</p>`;
      h += `<input type="search" class="search" data-filter="god" placeholder="Search ${F.gods.length} gods" aria-label="Search gods" autocomplete="off">`;
      const groups = [...(F.pantheons || []), { id: "", name: "Other gods" }];
      groups.forEach(pa => {
        const list = F.gods.filter(x => (x.pantheon || "") === pa.id || (!pa.id && !(F.pantheons || []).some(p => p.id === x.pantheon)));
        if (!list.length) return;
        h += `<div class="fgroup" data-filter-group="god"><h3>${esc(pa.name)}${pa.sample ? tag("sample") : ""}</h3>${pa.blurb ? `<p class="hint">${esc(pa.blurb)}</p>` : ""}<div class="cards">${list.map(x => {
          const al = byId(D.alignments.alignments, x.alignment), fits = sc && (x.domains || []).includes(sc.id);
          const meta = [(x.titles || [])[0], al && al.abbr, cleric ? x.domains.map(domainName).join(", ") : ""].filter(Boolean).join(" · ");
          return optCard("god", { ...x, name: (fits ? "✓ " : "") + x.name }, meta, S.faith.god === x.id, ` data-filter-item="god" data-name="${esc([x.name, ...(x.titles || [])].join(" ").toLowerCase())}"`);
        }).join("")}</div></div>`;
      });
      if (NG.enabled !== false) h += `<div class="fgroup" data-filter-group="god"><h3>Or</h3><div class="cards">${optCard("god", { id: NO_GOD, name: NG.name || "No patron god" }, needGod ? `Not for ${de.c.name}s` : "Don't worship any one god", none, ` data-filter-item="god" data-name="none no god"${needGod && !none ? " disabled" : ""}`)}</div></div>`;
      if (!g && !none) return h;
      h += `<section class="choices" id="choices"><h3>${esc(g ? g.name : NG.name || "No patron god")}</h3>${g ? detailsBtn(g.name) : ""}`;
      if (domainProblem()) h += `<p class="hint warn-t">${esc(domainProblem())}.</p>`;
      if (none) h += area("faith.belief", esc(NG.beliefLabel || "Beliefs"), NG.beliefHint || "");
      const symNeeded = g || HS.requiredWithoutGod;
      h += `<h3>${esc(HS.label || "Holy symbol")}${symNeeded ? "" : tag("optional")}</h3><p class="hint">${esc(HS.text || "")}</p>
        <div class="chips">${(HS.forms || []).map(f => `<button type="button" class="chip" data-act="symbol" data-v="${esc(f.id)}" aria-pressed="${S.faith.symbol === f.id}"${f.hint ? ` title="${esc(f.hint)}"` : ""}>${esc(f.name)}</button>`).join("")}</div>`;
      const form = (HS.forms || []).find(f => f.id === S.faith.symbol);
      if (form && form.hint) h += `<p class="hint">${esc(form.hint)}</p>`;
      if (form && form.other) h += `<div class="field spec">${field("faith.symbolOther", esc(HS.otherLabel || "What is it?"))}</div>`;
      if (form) h += area("faith.symbolDesc", esc(HS.describeLabel || "Describe it") + tag("optional"), HS.describeHint || "");
      return h + "</section>";
    },
    issues() {
      const F = D.faith, HS = F.holySymbol || {}, g = god(), o = [];
      if (!g && !noGod()) return ["Choose a god, or choose not to worship one"];
      if (domainProblem()) o.push(domainProblem());
      if ((g || HS.requiredWithoutGod) && !S.faith.symbol) o.push("Holy symbol");
      const form = (HS.forms || []).find(f => f.id === S.faith.symbol);
      if (form && form.other && !S.faith.symbolOther.trim()) o.push("Describe your holy symbol's form");
      return o;
    },
    preview() {
      const F = D.faith, g = god();
      if (noGod()) return { label: "Faith details", html: `<h2>${esc(F.noGod.name || "No patron god")}</h2><p class="blurb">${esc(F.noGod.blurb || "")}</p>` };
      if (!g) return empty("God");
      const al = byId(D.alignments.alignments, g.alignment), pa = byId(F.pantheons || [], g.pantheon), mine = isDomainClass() ? domainEntry().st.sub : "";
      return { label: "God details", html: `
        <h2>${esc(g.name)}</h2>${(g.titles || []).length ? `<p class="axis-q">${esc(g.titles.join(" · "))}</p>` : ""}
        ${figs(g.images, g.name, true)}
        ${g.blurb ? `<p class="blurb">${esc(g.blurb)}</p>` : ""}
        <dl class="stats">
          <div class="wide"><dt>Pantheon</dt><dd>${esc(pa ? pa.name : g.pantheon || "—")}</dd></div>
          <div class="wide"><dt>Born to</dt><dd>${esc((g.parents || []).length ? g.parents.map(parentName).join(", ") : "No parents")}</dd></div>
          <div class="wide"><dt>Alignment</dt><dd>${esc(al ? al.name : g.alignment || "—")}</dd></div>
          <div class="wide"><dt>Divine domains</dt><dd>${(g.domains || []).map(d => d === mine ? `<b>${esc(domainName(d))} ✓</b>` : esc(domainName(d))).join(", ") || "None"}</dd></div>
          ${(() => { const kids = F.gods.filter(x => (x.parents || []).includes(g.id)); return kids.length ? `<div class="wide"><dt>Children</dt><dd>${esc(kids.map(k => k.name).join(", "))}</dd></div>` : ""; })()}
        </dl>${pa && pa.blurb ? `<h3>About ${esc(pa.name)}</h3><p class="blurb sub">${esc(pa.blurb)}</p>` : ""}` };
    }
  },

  /* ===== Feats ===== */
  feats: {
    body() {
      const F = D.feats, slots = featSlots();
      let h = `<p class="intro">${esc(F.intro || "")}</p>`;
      if (!slots.length) return h + `<div class="empty"><p>No feats or Ability Score Improvements yet.</p><p class="hint">${cls() ? `Your first one comes at level ${(cls().features || []).find(f => /^Ability Score Improvement/i.test(f.name))?.level || 4}.` : "Pick a class to see when you get them."}</p></div>`;
      return h + slots.map(sl => {
        const st = slotState(sl.id), fid = slotFeat(sl), f = featById(fid);
        let x = `<section class="slot"><h3>${esc(sl.label)}${sl.fixedFeat ? tag("background") : sl.featOnly ? tag("feat") : ""}</h3>${sl.note ? `<p class="hint">${esc(sl.note)}</p>` : ""}`;
        if (!sl.fixedFeat && !sl.featOnly) x += `<div class="chips">
          <button type="button" class="chip" data-act="slot-mode" data-k="${sl.id}" data-v="asi" aria-pressed="${st.mode === "asi"}">${esc(F.asiLabel || "Ability Score Improvement")}</button>
          <button type="button" class="chip" data-act="slot-mode" data-k="${sl.id}" data-v="feat" aria-pressed="${st.mode === "feat"}">Feat</button>
          ${faction() ? (() => { const full = st.mode !== "rank" && factionRank() >= faction().ranks.length;
            return `<button type="button" class="chip" data-act="slot-mode" data-k="${sl.id}" data-v="rank" aria-pressed="${st.mode === "rank"}"${full ? " disabled" : ""}>${esc(D.factions.rankChoiceLabel || "Faction rank")}${full ? ' <small class="why">max rank</small>' : ""}</button>`; })() : ""}</div>`;
        if (st.mode === "rank" && !sl.fixedFeat && !sl.featOnly) {
          const f = faction(), i = rankSlots().findIndex(x => x.id === sl.id), r = f && f.ranks[i + 1];
          x += f && r ? `<p class="hint gap">Raises you to rank ${i + 2} in ${esc(f.name)}: <b>${esc(r.name)}</b>. Its benefits are on the Faction step.</p>`
            : `<p class="hint gap warn-t">${f ? `${esc(f.name)} has no rank ${i + 2}.` : "You aren't in a faction."} Choose something else.</p>`;
        }
        if (st.mode === "asi" && !sl.fixedFeat && !sl.featOnly) {
          const own = slotBonuses(sl), max = F.asiMax || 20;
          x += `<p class="hint gap">Two +1 increases. Pick the same ability twice for +2. Scores can't go above ${max}.</p>` + [0, 1].map(i => `<p class="sub-h">${i ? "Second" : "First"} +1</p><div class="chips">${abilities().map(a => {
            const on = arr(st.asi)[i] === a.id, after = totalScore(a.id) - (own[a.id] || 0) + arr(st.asi).filter((v, j) => v === a.id && j !== i).length + 1;
            return `<button type="button" class="chip" data-act="slot-asi" data-k="${sl.id}" data-i="${i}" data-v="${a.id}" aria-pressed="${on}"${!on && after > max ? " disabled" : ""}>${esc(a.id)}</button>`;
          }).join("")}</div>`).join("");
        }
        if (sl.fixedFeat || sl.featOnly || st.mode === "feat") {
          if (f) {
            const from = featAsiFrom(f), why = sl.fixedFeat ? "" : featBlocked(f, sl);
            x += `<div class="featpick"><span><b>${esc(f.name)}</b>${tag(f.source)}</span>${f.prerequisite ? `<small>Prerequisite: ${esc(f.prerequisite)}</small>` : ""}
              ${why ? `<small class="warn-t">No longer meets its prerequisite (${esc(why)}).</small>` : ""}
              <span class="row">${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">Read the rules</a>` : ""}${sl.fixedFeat ? "" : `<button type="button" class="btn ghost" data-act="slot-feat-clear" data-k="${sl.id}">Change feat</button>`}</span></div>`;
            if (from.length > 1) x += `<p class="sub-h">${esc(f.name)}: +${f.abilityIncrease.amount} to</p><div class="chips">${from.map(a =>
              `<button type="button" class="chip" data-act="slot-featasi" data-k="${sl.id}" data-v="${a}" aria-pressed="${st.featAsi === a}">${esc(abilityName(a))}</button>`).join("")}</div>`;
          } else {
            x += `<input type="search" class="search" data-filter="${sl.id}" placeholder="Search ${F.feats.length} feats" aria-label="Search feats" autocomplete="off">
              <div class="flist-pick">${F.feats.map(ft => { const why = featBlocked(ft, sl);
                return `<button type="button" class="frow" data-act="slot-feat" data-k="${sl.id}" data-v="${esc(ft.id)}" data-filter-item="${sl.id}" data-name="${esc(ft.name.toLowerCase())}"${why ? " disabled" : ""}>
                  <b>${esc(ft.name)}</b><span class="frow-tags">${ft.abilityIncrease ? '<i class="plus">+1</i>' : ""}<i>${esc(ft.source)}</i></span>
                  ${ft.prerequisite || why ? `<small>${esc(ft.prerequisite || "")}${why ? ` · ${why === "taken" ? "already taken" : "not met"}` : ""}</small>` : ""}</button>`; }).join("")}</div>`;
          }
        }
        return x + "</section>";
      }).join("");
    },
    issues() {
      const o = [], max = D.feats.asiMax || 20;
      featSlots().forEach(sl => {
        const st = slotState(sl.id), f = featById(slotFeat(sl));
        if (!sl.fixedFeat && !sl.featOnly && !st.mode) { o.push(`${sl.label}: choose an ASI${faction() ? ", a feat or a faction rank" : " or a feat"}`); return; }
        if (st.mode === "rank") { const f = faction(), i = rankSlots().findIndex(x => x.id === sl.id); if (!f || i < 0 || !f.ranks[i + 1]) o.push(`${sl.label}: ${f ? "no faction rank left" : "you aren't in a faction"}`); return; }
        if (!sl.fixedFeat && !sl.featOnly && st.mode === "asi" && arr(st.asi).filter(Boolean).length < 2) { o.push(`${sl.label}: choose two +1 increases`); return; }
        if ((sl.featOnly || st.mode === "feat") && !f) { o.push(`${sl.label}: choose a feat`); return; }
        if (f && !sl.fixedFeat && featBlocked(f, sl)) o.push(`${sl.label}: ${f.name} no longer meets its prerequisite`);
        if (f && featAsiFrom(f).length > 1 && !st.featAsi) o.push(`${sl.label}: choose where ${f.name}'s +1 goes`);
      });
      abilities().forEach(a => { if (totalScore(a.id) > max) o.push(`${a.name} is above ${max}`); });
      return o;
    },
    preview() {
      const slots = featSlots(); if (!slots.length) return null;
      return { label: "Feats & ASIs", html: `<h2>Your choices</h2><dl class="stats">${slots.map(sl => {
        const st = slotState(sl.id), f = featById(slotFeat(sl)), by = slotBonuses(sl);
        const fa = faction(), ri = st.mode === "rank" ? rankSlots().findIndex(x => x.id === sl.id) : -1;
        const val = f ? f.name : st.mode === "rank" ? (fa && fa.ranks[ri + 1] ? `${fa.name} rank ${ri + 2}: ${fa.ranks[ri + 1].name}` : "Faction rank") : st.mode === "asi" ? Object.entries(by).map(([k, v]) => `${abilityName(k)} +${v}`).join(", ") : "";
        const extra = f && Object.keys(by).length ? ` (${Object.entries(by).map(([k, v]) => `${k} +${v}`).join(", ")})` : "";
        return `<div class="wide"><dt>${esc(sl.label)}</dt><dd>${esc(val ? val + extra : "—")}</dd></div>`; }).join("")}</dl>
        <p class="hint gap">Ability increases from here also show on the Ability scores step.</p>` };
    }
  }
};

/* ---------- rendering ---------- */
const view = st => VIEWS[st.id];
const issuesOf = st => { const v = view(st); return v && v.issues ? v.issues() : []; };

function renderNav() {
  let last = "";
  $("nav").innerHTML = STEPS.map((st, i) => {
    const head = st.part !== last ? `<h4>${esc(st.part)}</h4>` : ""; last = st.part;
    const built = !!view(st), is = built ? issuesOf(st) : [];
    const dot = !built ? `<span class="dot blank">${i + 1}</span>` : is.length ? `<span class="dot">${i + 1}</span>` : `<span class="dot done">✓</span>`;
    return `${head}<button type="button" data-act="go" data-v="${i}"${i === S.step ? ' aria-current="step"' : ""}${built ? "" : ' class="is-empty"'}>${dot}${esc(st.nav || st.title)}</button>`;
  }).join("");
  const cur = $("nav").querySelector("[aria-current]");
  if (cur && matchMedia("(max-width:860px)").matches) cur.scrollIntoView({ block: "nearest", inline: "center" });
}
function renderHeader() {
  const m = mergedRace();
  const bits = [S.level != null ? `Level ${S.level}` : "", m ? m.subName || m.name : "", classesText(), alignment() ? `· ${alignment().abbr}` : ""].filter(Boolean).join(" ");
  $("who").innerHTML = S.name ? `<b>${esc(S.name)}</b>${esc(bits)}` : esc(bits);
  $("pos").textContent = `Step ${S.step + 1} of ${STEPS.length}`;
  $("back").disabled = S.step === 0;
  $("next").hidden = S.step === STEPS.length - 1;
  $("next").textContent = S.step === STEPS.length - 2 ? "Review" : "Next";
}
function renderTop() {
  const confirm = (q, yes, no, label) => `<div class="confirm"><p>${q}</p>
    <div class="row"><button type="button" class="btn" data-act="${yes}">${label}</button><button type="button" class="btn ghost" data-act="${no}">Cancel</button></div></div>`;
  $("topnote").innerHTML = pendingImport ? confirm(`Replace the current character with <b>${esc(pendingImport.name)}</b>? Anything not saved to a file will be lost.`, "imp-yes", "imp-no", "Replace")
    : pendingReset ? confirm("Clear every choice and start a new character? Anything not saved to a file will be lost.", "reset-yes", "reset-no", "Start over")
    : topMsg ? `<p class="msg">${esc(topMsg)}</p>` : "";
}
function renderNeed() {
  const el = $("need"); if (!el) return;
  const is = issuesOf(STEPS[S.step]);
  el.innerHTML = is.length ? `<b>Still needed</b><ul>${is.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  el.hidden = !is.length;
}
function renderPreview() {
  const v = view(STEPS[S.step]), p = v && v.preview ? v.preview() : null, pane = $("preview");
  $("layout").classList.toggle("has-preview", !!p);
  if (!p) { pane.hidden = true; setSheet(false); return; }
  pane.hidden = false;
  pane.innerHTML = `<div class="pv-head"><p>${esc(p.label)}</p><button type="button" class="pv-close" data-act="close-preview" aria-label="Close details">×</button></div>
    <div class="pv-body">${p.html}</div>
    <div class="pv-foot"><button type="button" class="btn" data-act="close-preview">Done</button></div>`;
  setSheet(sheetOpen);
}
function setSheet(open) {
  sheetOpen = open && !wide.matches;
  const pane = $("preview");
  pane.classList.toggle("open", sheetOpen);
  pane.setAttribute("role", sheetOpen ? "dialog" : "complementary");
  if (sheetOpen) pane.setAttribute("aria-modal", "true"); else pane.removeAttribute("aria-modal");
  $("scrim").hidden = !sheetOpen;
  document.body.classList.toggle("sheet-open", sheetOpen);
}
function render() {
  reconcile();
  const st = STEPS[S.step], v = view(st);
  $("main").innerHTML = `<p class="part">${esc(st.part)}</p><h2>${esc(st.title)}</h2>
    ${v ? v.body() : `<div class="empty"><p>This step hasn't been built yet.</p></div>`}
    <div class="need" id="need" hidden></div>
    <datalist id="dl-langs">${(lists().commonLanguages || []).map(x => `<option value="${esc(x)}">`).join("")}</datalist>`;
  renderTop(); renderNeed(); renderNav(); renderHeader(); renderPreview(); save();
}
function go(i) {
  S.step = Math.max(0, Math.min(STEPS.length - 1, i)); S.stepId = STEPS[S.step].id;
  sheetOpen = false; topMsg = ""; render(); window.scrollTo(0, 0); $("main").focus({ preventScroll: true });
}
function openPreview() { setSheet(true); if (sheetOpen) $("preview").querySelector(".pv-close").focus(); }
function toggleIn(list, v, max) {
  let cur = arr(list);
  if (cur.includes(v)) return cur.filter(x => x !== v);
  if (cur.length >= max) cur = cur.slice(1);
  return [...cur, v];
}

/* ---------- events ----------
   Selecting an option never opens the details sheet on smaller screens; the "View details" button does.
   On wide screens the side panel is always visible and simply updates. */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled || !D) return;
  const a = b.dataset.act, v = b.dataset.v, k = b.dataset.k, scope = b.dataset.scope;
  switch (a) {
    case "go": return go(+v);
    case "next": return go(S.step + 1);
    case "back": return go(S.step - 1);
    case "open-preview": return openPreview();
    case "close-preview": { setSheet(false); const c = $("choices"); if (c && !wide.matches) c.scrollIntoView({ block: "start" }); return; }
    case "level": S.level = S.level === +v ? null : +v; break;
    case "pb": {
      const p = PB(), cur = baseScore(k), nv = cur + +v;
      if (nv < p.min || nv > p.max || (+v > 0 && costOf(nv) - costOf(cur) > pointsLeft())) return;
      S.abil[k] = nv; break;
    }
    case "pb-reset": S.abil = {}; break;
    case "align": S.alignment = v; break;
    case "exp-erie": saveFile(`${fileBase()}${inClaude() ? ".erie.json" : ".erie"}`, exportData(), "application/json").then(m => { reviewMsg = m || "Character saved."; render(); }); return;
    case "exp-txt": saveFile(`${fileBase()} - character sheet.txt`, sheetText(buildSheet()), "text/plain").then(m => { reviewMsg = m || "Sheet saved."; render(); }); return;
    case "exp-pdf": saveFile(`${fileBase()} - character sheet.pdf`, new Blob([makePdf(buildSheet())], { type: "application/pdf" }), "application/pdf").then(m => { reviewMsg = m || "PDF saved."; render(); }); return;
    case "copy-txt": {
      const t = sheetText(buildSheet());
      Promise.resolve().then(() => navigator.clipboard.writeText(t)).then(() => { reviewMsg = "Sheet text copied."; render(); }, () => { reviewMsg = "Couldn't copy here. Use the text download instead."; render(); });
      return;
    }
    case "imp-yes": if (pendingImport) return applyImport(pendingImport.state); break;
    case "imp-no": pendingImport = null; topMsg = ""; break;
    case "reset": if (isBlank()) return startOver(); pendingReset = true; pendingImport = null; topMsg = ""; break;
    case "reset-yes": return startOver();
    case "reset-no": pendingReset = false; break;
    case "spell-level": S.spellUI.level = v; break;
    case "spell-view": S.spellUI.view = v; refreshSpells(); if (!wide.matches) openPreview(); return;
    case "spell-pick": {
      const ctx = spellCtx(), t = ctx.cur; if (!t || ctx.grantedIds.has(v)) return;
      const cur = picksOf(t.key);
      if (cur.includes(v)) S.spellPicks[t.key] = cur.filter(x => x !== v);
      else if (!ctx.owner.has(v)) S.spellPicks[t.key] = [...cur, v];
      refreshSpells(); return;
    }
    case "spell-target": S.spellTarget = v; filtersFor(spellCtx().cur); break;
    case "faction": if (S.faction.id !== v) {
      S.faction = fresh().faction; S.faction.id = v;
      if (v === NO_FACTION) Object.keys(S.feats).forEach(id => { if (S.feats[id].mode === "rank") S.feats[id] = {}; });
    } break;
    case "fprof": S.faction.prof[k] = toggleIn(S.faction.prof[k], v, +b.dataset.max || 1); break;
    case "patron": S.patron = v; break;
    case "god": if (S.faith.god !== v) S.faith.god = v; break;
    case "symbol": S.faith.symbol = S.faith.symbol === v ? "" : v; break;
    case "bprof": S.bg.prof[k] = toggleIn(S.bg.prof[k], v, +b.dataset.max || 1); break;
    case "slot-mode": { const st = slotState(k); if (st.mode !== v) S.feats[k] = { mode: v }; break; }
    case "slot-asi": { const st = slotState(k), a = [...arr(st.asi)], i = +b.dataset.i; a[i] = a[i] === v ? "" : v; st.asi = a; break; }
    case "slot-feat": { const st = slotState(k), f = featById(v); st.feat = v; const from = featAsiFrom(f); st.featAsi = from.length === 1 ? from[0] : ""; break; }
    case "slot-feat-clear": { const st = slotState(k); st.feat = ""; st.featAsi = ""; break; }
    case "slot-featasi": slotState(k).featAsi = slotState(k).featAsi === v ? "" : v; break;

    case "race": if (S.race.id !== v) S.race = fresh().race, S.race.id = v; break;
    case "subrace": {
      const keep = {}; Object.entries(S.race.asi).forEach(([key, val]) => { if (key.startsWith(S.race.id + ".")) keep[key] = val; });
      const keepProf = {}; Object.entries(S.race.prof || {}).forEach(([key, val]) => { if (key.startsWith(S.race.id + ".")) keepProf[key] = val; });
      S.race.sub = S.race.sub === v ? "" : v; S.race.asi = keep; S.race.prof = keepProf;
      const sNew = subrace(); if (sNew && sNew.replacesBase) { S.race.asi = {}; S.race.prof = {}; }
      break;
    }
    case "class": if (S.cls.id !== v) { S.cls = fresh().cls; S.cls.id = v; S.patron = ""; dropSpellPicks(/^(class|class-opt|subclass)/); } break;
    case "subclass": {
      const e = entryByUid(k); if (!e || !e.c) return;
      e.st.sub = e.st.sub === v ? "" : v; subView = e.uid;
      if (e.c.id === (D.patrons.patronClass || "warlock")) S.patron = "";
      dropSpellPicks(new RegExp("^" + reEsc(e.pre) + "subclass"));
      Object.keys(featOf(e)).forEach(key => { if (key.startsWith("s-")) delete e.st.feat[key]; });
      break;
    }
    case "sub-details": subView = k || ""; renderPreview(); openPreview(); return;
    case "feat": { const e = entryByUid(scope); if (!e) return; featOf(e)[k] = toggleIn(featOf(e)[k], v, +b.dataset.max || 1); break; }
    case "prof": S.cls.prof[k] = toggleIn(S.cls.prof[k], v, +b.dataset.max || 1); break;
    case "mprof": { const m = multi().find(x => x.uid === scope); if (!m) return; m.prof[k] = toggleIn(m.prof[k], v, +b.dataset.max || 1); break; }
    case "mc-add": if (firstEntry().level < 2) return; S.multi.push(freshMulti(newUid())); break;
    case "mc-level": {
      const m = multi().find(x => x.uid === k); if (!m) return;
      if (+v > 0 && firstEntry().level < 2) return;
      m.level = Math.max(1, (m.level || 1) + +v); break;
    }
    case "mc-remove": S.multi = multi().filter(x => x.uid !== k); dropEntryData(k); break;
    case "levelup": levelUp(k || "", ""); return;
    case "levelup-new": { const id = ($("lu-new") || {}).value; if (!id) { $("lu-new").focus(); return; } levelUp("", id); return; }
    case "levelup-undo": undoLevelUp(); return;
    case "equip": { const prev = S.cls.equip[k] || {}; S.cls.equip[k] = { opt: +v, spec: prev.opt === +v ? prev.spec || "" : "" }; break; }
    case "gold": S.cls.gold = v === "1"; break;

    case "nation": if (S.origin.nation !== v) S.origin = fresh().origin, S.origin.nation = v; break;
    case "origin": {
      const keep = {}; Object.entries(S.origin.prof).forEach(([key, val]) => { if (key.startsWith(S.origin.nation + ".")) keep[key] = val; });
      S.origin.id = S.origin.id === v ? "" : v; S.origin.prof = keep; break;
    }
    case "rprof": S.race.prof[k] = toggleIn(S.race.prof[k], v, +b.dataset.max || 1); break;
    case "oprof": S.origin.prof[k] = toggleIn(S.origin.prof[k], v, +b.dataset.max || 1); break;

    case "bg": if (S.bg.id !== v) { const keepCustom = S.bg.custom; S.bg = fresh().bg; S.bg.id = v; S.bg.custom = keepCustom; delete S.feats.bg; } break;

    case "asi": { const A = ASI[scope]; if (!A) return; A.store()[k] = toggleIn(A.store()[k], v, +b.dataset.max || 1); break; }
    case "trow": case "roll": case "own": {
      const T = TABLES[scope]; if (!T) return;
      const t = T.list().find(x => x.key === k); if (!t) return;
      const store = T.store(), prev = store[k] || {};
      if (a === "trow") store[k] = { row: +v, text: prev.text || "" };
      else if (a === "own") store[k] = prev.own ? { text: prev.text || "" } : { own: true, text: prev.text || "" };
      else {
        const n = 1 + Math.floor(Math.random() * dieSize(t)), row = rowForRoll(t, n);
        store[k] = row < 0 ? { text: prev.text || "" } : { row, rolled: n, text: prev.text || "" };
        if (row < 0) console.warn(`[data] ${t.name}: no row covers a roll of ${n}`);
      }
      break;
    }
    default: return;
  }
  render();
});

document.addEventListener("change", e => {
  const t = e.target;
  if (D && t.id === "imp-file" && t.files && t.files[0]) {
    const f = t.files[0]; t.value = "";
    f.text().then(txt => {
      let o = null; try { o = JSON.parse(txt); } catch (err) { o = null; }
      const st = o && normalizeState(o.character || o);
      pendingReset = false;
      if (!st) { topMsg = `${f.name} isn't a character file from this app.`; pendingImport = null; }
      else if (isBlank()) return applyImport(st);
      else { pendingImport = { state: st, name: (st.name || "").trim() || f.name }; topMsg = ""; }
      render(); window.scrollTo(0, 0);
    });
    return;
  }
  if (D && t.dataset.change === "spell-list") { S.spellUI.list = t.value; render(); }
  if (D && t.dataset.change === "mc-class") {
    const m = multi().find(x => x.uid === t.dataset.uid);
    if (m && m.id !== t.value) { Object.assign(m, { id: t.value, sub: "", prof: {}, feat: {} }); dropEntryData(m.uid); }
    render();
  }
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.filter) {
    const q = t.value.trim().toLowerCase(), id = t.dataset.filter;
    if (id === "spell") { S.spellUI.q = t.value; save(); setTimeout(() => { const n = $("spell-none"); if (n) n.hidden = !!document.querySelector('.srow:not([hidden])'); }); }
    document.querySelectorAll(`[data-filter-item="${id}"]`).forEach(el => { el.hidden = !!q && !el.dataset.name.includes(q); });
    document.querySelectorAll(`[data-filter-group="${id}"]`).forEach(g => { g.hidden = !g.querySelector(`[data-filter-item="${id}"]:not([hidden])`); });
    return;
  }
  if (!D || !t.dataset.k) return;
  setPath(t.dataset.k, t.value); save(); renderNeed(); renderNav(); renderHeader();
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && sheetOpen) setSheet(false); });
$("scrim").addEventListener("click", () => setSheet(false));
wide.addEventListener("change", () => setSheet(false));

/* A missing image file becomes a placeholder that shows the path to fill in. */
document.addEventListener("error", e => {
  const t = e.target; if (t.tagName !== "IMG" || t.dataset.ph == null) return;
  const d = document.createElement("div"); d.className = "ph";
  d.innerHTML = `<span>${esc((t.dataset.ph || "?")[0])}</span><small>${esc(t.getAttribute("src"))}</small>`;
  t.replaceWith(d);
}, true);

/* ---------- data checks ---------- */
function validate() {
  const w = [], ab = new Set(abilities().map(a => a.id));
  const uniq = (list, where) => { const seen = new Set(); (list || []).forEach(x => {
    if (!x.id) w.push(`${where}: an entry has no id (${x.name || "unnamed"})`);
    else if (seen.has(x.id)) w.push(`${where}: duplicate id “${x.id}”`); seen.add(x.id); }); };
  const checkASI = (a, name) => {
    if (Array.isArray(a)) a.forEach(x => { if (String(x.ability).toUpperCase() !== "ANY" && !ab.has(x.ability)) w.push(`${name}: unknown ability “${x.ability}”`); });
    else if (a) {
      Object.keys(a.fixed || {}).forEach(k => { if (!ab.has(k)) w.push(`${name}: unknown ability “${k}”`); });
      (a.choices || []).forEach(c => { if (Array.isArray(c.from)) c.from.forEach(k => { if (!ab.has(k)) w.push(`${name}: unknown ability “${k}”`); }); });
    }
  };
  const checkList = (from, name) => { if (typeof from === "string" && from.startsWith("list:") && !lists()[from.slice(5)]) w.push(`${name}: list “${from.slice(5)}” isn't in settings.json lists`); };
  const checkImages = (x) => (x.images || []).forEach(im => { if (!im.alt) w.push(`${x.name}: image ${im.src} has no alt text`); });
  const checkTables = (x) => { uniq(x.tables, `${x.name} tables`); (x.tables || []).forEach(t => {
    if (!(t.rows || []).length) { w.push(`${x.name}: table “${t.name}” has no rows`); return; }
    if (t.mode !== "choose") for (let n = 1; n <= dieSize(t); n++) if (rowForRoll(t, n) < 0) { w.push(`${x.name}: table “${t.name}” has no row for a roll of ${n}`); break; }
  }); };

  /* races */
  uniq(D.races.races, "races.json");
  const pb = PB();
  for (let v = pb.min; v <= pb.max; v++) if (pb.costs[v] == null) w.push(`settings.json pointBuy: no cost for a score of ${v}`);
  if (pb.base < pb.min || pb.base > pb.max) w.push("settings.json pointBuy: base is outside min–max");
  const groups = new Set((D.races.groups || []).map(g => g.id));
  D.races.races.forEach(r => {
    if (!groups.has(r.group)) w.push(`${r.name}: group “${r.group}” isn't listed in groups`);
    uniq(r.subraces, `${r.name} subraces`);
    if ((r.images || []).length > 2) w.push(`${r.name}: more than 2 images (only the first 2 show)`);
    [r, ...(r.subraces || [])].forEach(x => { checkASI(x.abilityScoreIncrease, x.name); checkImages(x); checkTables(x);
      (x.proficiencyChoices || []).forEach(c => { checkList(c.from, x.name); if (resolveList(c.from).length < (c.count || 1)) w.push(`${x.name}: “${c.label}” has too few options`); }); });
  });
  /* classes */
  uniq(D.classes.classes, "classes.json");
  D.classes.classes.forEach(c => {
    (c.abilityProficiencies || []).forEach(k => { if (!ab.has(k)) w.push(`${c.name}: unknown ability “${k}”`); });
    uniq(c.subclasses, `${c.name} subclasses`); uniq(c.proficiencyChoices, `${c.name} proficiency choices`); checkImages(c);
    (c.proficiencyChoices || []).forEach(pc => {
      checkList(pc.from, c.name);
      if (resolveList(pc.from).length < (pc.count || 1)) w.push(`${c.name}: “${pc.label}” asks for ${pc.count || 1} but offers ${resolveList(pc.from).length}`);
    });
    const allOpts = new Set([c, ...(c.subclasses || [])].flatMap(x => (x.choices || []).flatMap(ch => (ch.options || []).map(optName))));
    [c, ...(c.subclasses || [])].forEach(x => { uniq(x.choices, `${x.name} choices`); (x.choices || []).forEach(ch => {
      if (!["pick", "expertise", "text"].includes(ch.type)) w.push(`${x.name}: choice “${ch.label}” has unknown type “${ch.type}”`);
      if (ch.type === "pick" && !(ch.options || []).length) w.push(`${x.name}: choice “${ch.label}” has no options`);
      (ch.options || []).forEach(o => { if (o.requires && !allOpts.has(o.requires)) w.push(`${x.name}: “${o.name}” requires “${o.requires}”, which isn't an option anywhere`); });
    }); });
    const MC = c.multiclass;
    if (!MC) w.push(`${c.name}: no multiclass rules (it can still be taken, with no prerequisites or proficiencies)`);
    else {
      Object.keys(MC.requires || {}).forEach(k => { if (!ab.has(k)) w.push(`${c.name} multiclass: unknown ability “${k}”`); });
      arr(MC.proficiencyChoices).forEach(pc => { checkList(pc.from, `${c.name} multiclass`); if (resolveList(pc.from).length < (pc.count || 1)) w.push(`${c.name} multiclass: “${pc.label}” has too few options`); });
    }
    const E = c.startingEquipment || {}; uniq(E.choices, `${c.name} equipment choices`);
    (E.choices || []).forEach(ch => { if (!(ch.options || []).length) w.push(`${c.name}: equipment choice “${ch.label}” has no options`); });
  });
  /* origins */
  uniq(D.origins.nations, "origins.json nations");
  D.origins.nations.forEach(n => {
    checkASI(n.abilityScoreIncrease, n.name); checkImages(n); uniq(n.origins, `${n.name} origins`);
    if (!(n.origins || []).length) w.push(`${n.name}: has no origins`);
    [n, ...(n.origins || [])].forEach(x => (x.proficiencyChoices || []).forEach(c => { checkList(c.from, x.name); if (resolveList(c.from).length < (c.count || 1)) w.push(`${x.name}: “${c.label}” has too few options`); }));
    (n.origins || []).forEach(o => { if (!o.boon) w.push(`${n.name} › ${o.name}: no ${boonLabel().toLowerCase()}`); });
  });
  /* spell grants */
  { const chkG = (gs, where) => arr(gs).forEach(g => {
      [...arr(g.spells), ...arr(g.names)].forEach(n => { if (!spellByName(n)) w.push(`${where}: spell “${n}” isn't in spells.json`); });
      arr(g.lists).forEach(l => { if (!(D.spells.classLists || {})[l]) w.push(`${where}: unknown spell list “${l}”`); });
    });
    Object.entries(SC().classes).forEach(([k, c]) => { chkG(c.grants, `spellcasting.json ${k}`);
      if (c.caster && !["full", "half", "halfUp", "third", "pact"].includes(c.caster)) w.push(`spellcasting.json ${k}: unknown caster type “${c.caster}”`);
      if (!c.caster) w.push(`spellcasting.json ${k}: no caster type, so it adds no spell slots`); });
    Object.entries(SC().subclasses).forEach(([k, c]) => chkG(c.grants, `spellcasting.json ${k}`));
    Object.entries(SC().feats).forEach(([k, g]) => { chkG(g, `spellcasting.json feat ${k}`); if (!featById(k)) w.push(`spellcasting.json: feat “${k}” isn't in feats.json`); });
    D.races.races.forEach(r => { chkG(r.spellGrants, r.name); arr(r.subraces).forEach(x => chkG(x.spellGrants, x.name)); });
    D.origins.nations.forEach(n => { chkG(n.spellGrants, n.name); n.origins.forEach(o => chkG(o.spellGrants, o.name)); });
    D.factions.factions.forEach(f => f.ranks.forEach(r => chkG(r.benefits.filter(b => b.type === "spells"), f.name)));
    D.patrons.patrons.forEach(p => chkG([{ spells: p.spells }], p.name)); }
  /* factions */
  uniq(D.factions.factions, "factions.json");
  D.factions.factions.forEach(f => {
    const n = (f.ranks || []).length;
    if (n < 2 || n > 4) w.push(`${f.name}: has ${n} ranks (expected 2–4)`);
    normalizeASI(f.starterBonuses, f.id, null).fixed.forEach(x => { if (!ab.has(x.ability)) w.push(`${f.name}: unknown ability “${x.ability}”`); });
    (f.ranks || []).forEach((r, ri) => (r.benefits || []).forEach(b => {
      if (!["proficiency", "proficiencyChoice", "asi", "item", "action", "feature", "spells"].includes(b.type)) w.push(`${f.name} rank ${ri + 1}: unknown benefit type “${b.type}”`);
      if (b.type === "proficiencyChoice") checkList(b.from, f.name);
      if (b.type === "asi") Object.keys(b.fixed || {}).forEach(a => { if (!ab.has(a)) w.push(`${f.name} rank ${ri + 1}: unknown ability “${a}”`); });
    }));
  });
  /* patrons */
  uniq(D.patrons.patrons, "patrons.json");
  { const wc = byId(D.classes.classes, D.patrons.patronClass || "warlock");
    D.patrons.patrons.forEach(p => {
      if (wc && !byId(wc.subclasses, p.subclass)) w.push(`${p.name}: “${p.subclass}” isn't a ${wc.name} subclass id`);
      if (p.alignment && !byId(D.alignments.alignments, p.alignment)) w.push(`${p.name}: unknown alignment “${p.alignment}”`);
      if ((p.spells || []).length > 3) w.push(`${p.name}: more than 3 extra spells`);
      if (((D.patrons.subclassRules || {})[p.subclass] || {}).kind === "weapon" && !p.statBlock) w.push(`${p.name}: weapon patron has no statBlock`);
    });
    if (wc) wc.subclasses.forEach(sc => { if (!D.patrons.patrons.some(p => p.subclass === sc.id)) w.push(`No patrons listed for ${sc.name}`); }); }
  /* faith */
  uniq(D.faith.gods, "faith.json");
  { const dc = byId(D.classes.classes, D.faith.domainClass || "cleric");
    D.faith.gods.forEach(g => {
      if ((D.faith.pantheons || []).length && g.pantheon && !byId(D.faith.pantheons, g.pantheon)) w.push(`${g.name}: unknown pantheon “${g.pantheon}”`);
      if (g.alignment && !byId(D.alignments.alignments, g.alignment)) w.push(`${g.name}: unknown alignment “${g.alignment}”`);
      if ((g.parents || []).length > 3) w.push(`${g.name}: more than 3 parents`);
      (g.domains || []).forEach(d => { if (dc && !byId(dc.subclasses, d)) w.push(`${g.name}: “${d}” isn't a ${dc.name} subclass id`); });
    }); }
  /* alignments */
  uniq(D.alignments.alignments, "alignments.json");
  D.alignments.alignments.forEach(a => {
    if (!D.alignments.axes.order.ends.some(e => e.id === a.order)) w.push(`${a.name}: unknown order “${a.order}”`);
    if (!D.alignments.axes.morality.ends.some(e => e.id === a.morality)) w.push(`${a.name}: unknown morality “${a.morality}”`);
  });
  /* feats */
  uniq(D.feats.feats, "feats.json");
  D.feats.feats.forEach(f => {
    const r = f.requires || {};
    if (r.feat && !featById(r.feat)) w.push(`${f.name}: requires unknown feat “${r.feat}”`);
    (r.race || []).forEach(t => { const [rid] = t.split("/"); if (!t.startsWith("size:") && !byId(D.races.races, rid)) w.push(`${f.name}: race “${rid}” isn't in races.json (prerequisite can never be met)`); });
    featAsiFrom(f).forEach(a => { if (!ab.has(a)) w.push(`${f.name}: unknown ability “${a}”`); });
  });
  /* backgrounds */
  uniq(D.backgrounds.backgrounds, "backgrounds.json");
  checkList(customCfg().languageList, "Custom background");
  D.backgrounds.backgrounds.forEach(b => {
    checkImages(b); checkTables(b); checkList((b.languages || {}).from, b.name);
    PERSONA.forEach(([k, label]) => { const n = (b[k] || []).length; if (n && n !== 6) w.push(`${b.name}: ${label.toLowerCase()} table has ${n} entries (usually 6)`); });
    (b.proficiencyChoices || []).forEach(c => checkList(c.from, b.name));
    if (b.grantsFeat && !featById(b.grantsFeat)) w.push(`${b.name}: grants unknown feat “${b.grantsFeat}”`);
  });
  w.forEach(x => console.warn("[data]", x));
  return w;
}

/* ---------- start ---------- */
/* drop or reset anything the data files no longer have (after loading or importing) */
function clampState() {
  const L = D.settings.startingLevel || {};
  if (S.level == null && L.default != null) S.level = L.default;
  /* any level 1–20 is kept: a levelled-up character can be outside the starting-level options */
  if (S.level != null && !(Number.isInteger(S.level) && S.level >= 1 && S.level <= MAX_LEVEL)) S.level = null;
  if (S.race.id && !race()) S.race = fresh().race;
  if (S.cls.id && !cls()) S.cls = fresh().cls;
  if (!Array.isArray(S.multi)) S.multi = [];
  const seenUid = new Set();
  S.multi.forEach(m => {
    if (!m.uid || seenUid.has(m.uid)) m.uid = newUid(); seenUid.add(m.uid);
    if (m.id && !classById(m.id)) Object.assign(m, { id: "", sub: "", prof: {}, feat: {} });
    const c = classById(m.id); if (m.sub && !(c && byId(c.subclasses, m.sub))) m.sub = "";
    if (!m.prof || typeof m.prof !== "object") m.prof = {};
    if (!m.feat || typeof m.feat !== "object") m.feat = {};
  });
  clampLevels();
  if (S.origin.nation && !nation()) S.origin = fresh().origin;
  if (S.bg.id && !bg()) S.bg = fresh().bg;
  if (!S.abil || typeof S.abil !== "object") S.abil = {};
  if (!S.feats || typeof S.feats !== "object") S.feats = {};
  if (!S.details || typeof S.details !== "object") S.details = {};
  if (!S.spellPicks || typeof S.spellPicks !== "object") S.spellPicks = {};
  if (Array.isArray(S.spells)) { S.spellPicks.class = S.spells; delete S.spells; }
  S.spellUI = Object.assign(fresh().spellUI, S.spellUI || {});
  Object.keys(S.spellPicks).forEach(k => { S.spellPicks[k] = arr(S.spellPicks[k]).filter(id => spellById(id)); });
  if (S.faction.id && S.faction.id !== NO_FACTION && !byId(D.factions.factions, S.faction.id)) S.faction = fresh().faction;
  if (S.faith.god && S.faith.god !== NO_GOD && !godById(S.faith.god)) S.faith.god = "";
  if (typeof S.alignment !== "string" || (S.alignment && !byId(D.alignments.alignments, S.alignment))) S.alignment = "";
  if (!S.bg.prof) S.bg.prof = {};
}
async function boot() {
  try {
    const entries = await Promise.all(Object.entries(FILES).map(async ([k, url]) => {
      let res;
      try { res = await fetch(url, { cache: "no-cache" }); }
      catch (e) { throw new Error(location.protocol === "file:" ? "This page reads its options from the data folder, so open it through a web server rather than as a file." : `Couldn't load ${url}: ${e.message}`); }
      if (!res.ok) throw new Error(`Couldn't load ${url} (HTTP ${res.status}).`);
      const text = await res.text();
      try { return [k, JSON.parse(text)]; } catch (e) { throw new Error(`${url} isn't valid JSON — ${e.message}`); }
    }));
    D = Object.fromEntries(entries);
  } catch (e) {
    $("main").innerHTML = `<p class="part">Setup</p><h2>Couldn't load the data</h2><div class="need">${esc(e.message)}</div>`;
    return;
  }
  if (D.settings.title) { $("title").textContent = D.settings.title; document.title = D.settings.title; }
  $("subtitle").textContent = D.settings.subtitle || "";
  clampState();
  const byStepId = STEPS.findIndex(x => x.id === S.stepId);
  S.step = byStepId >= 0 ? byStepId : Math.max(0, Math.min(STEPS.length - 1, S.step || 0));
  WARN = validate();
  $("bar").hidden = false;
  render();
}
boot();
})();
