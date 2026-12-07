# Sheetsmith — TTRPG Character Sheet Designer

A self-contained browser app for laying out character sheets, trying them at different page sizes, filling them in, and exporting **print PDFs**, **fillable (AcroForm) PDFs**, and editable **`.sheet`** files.

No build step, no server code, no external requests. pdf-lib (MIT) is vendored in `js/vendor/`.

## Install

Copy this folder anywhere your web server serves static files, e.g. `https://example.com/tools/sheetsmith/`, and open `index.html`. It also runs straight from disk (`file://`).

`sheetsmith-standalone.html` is the same app inlined into one file, if you'd rather drop in a single page.

```
sheetsmith/
  index.html
  css/sheetsmith.css
  js/metrics-data.js   font widths for the PDF standard fonts (keeps screen & PDF text identical)
  js/core.js           utilities, geometry, primitive builder
  js/elements.js       the element catalog (add new types here)
  js/presets.js        page sizes, game presets, templates
  js/render.js         on-screen renderer
  js/pdf.js            PDF / fillable PDF export
  js/app.js            editor UI
  js/vendor/pdf-lib.min.js  (+ license)
```

## Using it

- **Add elements** from the left panel (click, or drag onto the page). *Game presets* are pre-configured patterns found across systems.
- **Select** by clicking; **Shift/Ctrl-click** or drag on empty space to multi-select. Drag to move (snaps to grid, smart guides; hold **Alt** to skip guides). Handles resize (**Shift** keeps proportions).
- **Fields stay live while designing**: click a field to type, click boxes/bubbles/clock wedges to mark them. Once an element is selected, clicking its fields acts normally; drag it by the blue tab.
- **Pages**: add, duplicate, reorder, delete in the bottom bar. With nothing selected, the right panel sets the page size (18 presets + custom), orientation, and whether elements stretch, scale-to-fit, or stay put when the size changes. Duplicating a page and resizing the copy is a quick way to compare layouts.
- **Theme**: font family (Helvetica/Times/Courier), colors, line weight, label style, corner radius, plus quick theme presets.
- **Preview** hides the grid and handles so you can fill in the sheet.

Shortcuts: `Ctrl+Z / Ctrl+Shift+Z` undo/redo · `Ctrl+D` duplicate · `Ctrl+C / Ctrl+V` copy/paste (works across pages) · `Delete` remove · arrows nudge (Shift = bigger) · `Ctrl+A` select all · `Ctrl+S` save `.sheet` · `Ctrl+wheel` zoom.

Work is autosaved to the browser's localStorage; save a `.sheet` file to keep it.

## Exports

| Export | What you get |
|---|---|
| Fillable PDF | Every field becomes a real form field: text, multiline, checkboxes (with matching box/bubble/slash/cross marks), radio groups, combo boxes. Current values are pre-filled. Auto-calculated fields (ability modifier, half/fifth) carry PDF calculation scripts. |
| Print PDF | Flat vector PDF with current values printed in the fill-in color. |
| Blank print PDF | Flat vector PDF with every field empty. |

Field names come from each element's **Field name** setting (e.g. `str` → `str_score`, `str_mod`), or are generated automatically.

Calculation scripts run in Adobe Acrobat/Reader and most desktop PDF apps; browser PDF viewers vary in how much form scripting they support. Values typed into the fillable PDF are not read back into Sheetsmith; use `.sheet` files for round-tripping.

## Element types

Layout: Heading, Static Text, Section Frame, Divider, Image/Portrait, Grid Paper (square/dot/hex).
Fields: Text Field, Notes Box (ruled), Field Grid, Dropdown, Choice (radio group).
Stats: Stat Box (13 shapes), Ability Score (+auto modifier), Stat + Half/Fifth, Stat List, Skill List (proficiency bubbles, rank letters), Dot Ratings, Die-Type Traits (outline reshapes to d4–d20).
Tracks: Box Track (numbering, wrapping, grouping, group labels), Number Grid (0–99 style), Resource (current/max), Progress Clock, Tiered Fields (harm/consequences/skill pyramids), Labeled Tracks (death saves, spell slots, armor).
Lists: Field Group (currency, saves, stat lines), Checklist (multi-box items), Moves/Abilities, Table, Inventory Slots (usage dots, regions), Hit Locations.

## The `.sheet` format

Plain JSON (images embedded as data URLs):

```json
{ "format": "sheetsmith", "version": 1, "name": "…",
  "theme": { "font": "sans", "ink": "#1f1d1a", … },
  "settings": { "grid": 6, "snap": true, … },
  "pages": [ { "w": 612, "h": 792, "elements": [
      { "id": "…", "type": "track", "x": 30, "y": 132, "w": 262, "h": 22,
        "props": { "label": "Stress", "count": 9, … }, "values": { "b0": true } } ] } ] }
```

Units are PostScript points (72 per inch), origin top-left.

## Adding an element type

Add an entry to `SS.TYPES` in `js/elements.js` with `name`, `cat`, `icon`, default `w`/`h`, defaults `d`, an inspector schema `props`, and `build(el, B)`. Draw with `B.rect / B.line / B.shape / B.path / B.text / B.label`, and create interactive fields with `B.field(key, 'text'|'multi'|'choice'|'calc', …)` and `B.check(key, …)`. The screen renderer and both PDF exporters pick it up automatically.
