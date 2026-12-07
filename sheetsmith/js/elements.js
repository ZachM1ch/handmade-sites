/* Sheetsmith element catalog. Each type declares its inspector properties,
   defaults, and a build() that emits primitives through the builder (core.js). */
(function () {
  'use strict';
  const SS = window.SS;
  const G = SS.G;

  /* ---- property schema helpers ---- */
  const txt = (k, label, help) => ({ k, label, type: 'text', help });
  const area = (k, label, help) => ({ k, label, type: 'textarea', help });
  const num = (k, label, min = 0, max = 999, step = 1, help) => ({ k, label, type: 'number', min, max, step, help });
  const sel = (k, label, options, help) => ({ k, label, type: 'select', options, help });
  const bool = (k, label, help) => ({ k, label, type: 'bool', help });
  const SHAPES = ['square', 'rounded', 'circle', 'diamond', 'hexagon', 'octagon', 'shield', 'heart', 'clipped', 'pentagon', 'triangle', 'kite', 'star'];
  const BOXES = ['square', 'rounded', 'circle', 'diamond', 'hexagon'];
  const MARKS = ['fill', 'check', 'cross', 'slash', 'dot', 'circle'];
  const LABELPOS = ['above', 'below', 'left', 'inside', 'placeholder', 'none'];
  const LINES = ['underline', 'box', 'rounded', 'none'];

  const V = (el, k) => (el.values || {})[k];
  const muted = (B) => SS.mix(B.ink, B.paper, 0.45);
  const light = (B) => SS.mix(B.ink, B.paper, 0.72);

  /* A labeled single field with line/box styling. Shared by several types. */
  function lineField(B, k, label, labelPos, line, x, y, w, h, o = {}) {
    let box = SS.placeLabel(B, label, labelPos, x, y, w, h, { labelWidth: o.labelWidth, align: o.labelAlign });
    if (line === 'box' || line === 'rounded') B.rect(box.x, box.y, box.w, box.h, { r: line === 'rounded' ? Math.max(3, B.T.radius) : 0 });
    else if (line === 'underline') B.line(box.x, box.y + box.h - 0.5, box.x + box.w, box.y + box.h - 0.5, { lw: B.lw * 0.8 });
    let fb = box;
    if (box.inside) {
      B.label(label, box.x + 3, box.y + 1, box.w - 6, box.lh * 0.9, {});
      fb = { x: box.x, y: box.y + box.lh * 0.75, w: box.w, h: box.h - box.lh * 0.75 };
    }
    const size = o.fontSize || Math.max(5.5, Math.min(13, fb.h * 0.6));
    B.field(k, o.kind || 'text', fb.x + 2, fb.y + 1, Math.max(4, fb.w - 4), Math.max(4, fb.h - 2), {
      size, align: o.align || 'left', placeholder: labelPos === 'placeholder' ? label : '', options: o.options,
    });
  }

  const TYPES = (SS.TYPES = {});

  /* ======================= LAYOUT ======================= */
  TYPES.heading = {
    name: 'Heading', cat: 'Layout', icon: 'H', w: 220, h: 28,
    desc: 'Titles and section headers. Bar and banner styles reverse the text out of the ink color.',
    d: { text: 'Section Title', size: 16, align: 'center', style: 'underline', bold: true, family: '' },
    props: [txt('text', 'Text'), num('size', 'Font size', 4, 96, 0.5), sel('align', 'Align', ['left', 'center', 'right']),
      sel('style', 'Style', ['plain', 'underline', 'double', 'bar', 'banner', 'boxed']), bool('bold', 'Bold'), sel('family', 'Font', ['', 'sans', 'serif', 'mono'])],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h;
      let color = B.ink, pad = 0, th = h;
      if (P.style === 'bar') { B.rect(0, 0, w, h, { fill: B.ink, stroke: null, r: B.T.radius }); color = B.paper; pad = 8; }
      else if (P.style === 'banner') { const n = h * 0.4; B.path(G.poly([[0, 0], [w, 0], [w - n, h / 2], [w, h], [0, h], [n, h / 2]]), { fill: B.ink, stroke: null }); color = B.paper; pad = n + 4; }
      else if (P.style === 'boxed') { B.rect(0, 0, w, h, { r: B.T.radius }); pad = 6; }
      else if (P.style === 'underline') { B.line(0, h - 0.6, w, h - 0.6, { lw: B.lw * 1.3 }); th = h - 2; }
      else if (P.style === 'double') { B.line(0, h - 3.5, w, h - 3.5, { lw: B.lw * 1.2 }); B.line(0, h - 0.5, w, h - 0.5, { lw: B.lw * 0.5 }); th = h - 4; }
      B.text(P.text, pad, 0, w - 2 * pad, th, { size: Math.min(P.size, th * 0.85), bold: P.bold, align: P.align, valign: 'middle', color, family: P.family || B.fam });
    },
  };

  TYPES.text = {
    name: 'Static Text', cat: 'Layout', icon: '¶', w: 200, h: 60,
    desc: 'Rules reminders, flavor text, instructions. Wraps to the box.',
    d: { text: 'Rules reminder or flavor text goes here. It wraps to fit the box.', size: 8, align: 'left', valign: 'top', bold: false, family: '', lh: 1.25 },
    props: [area('text', 'Text'), num('size', 'Font size', 3, 72, 0.5), sel('align', 'Align', ['left', 'center', 'right']), sel('valign', 'Vertical', ['top', 'middle', 'bottom']),
      bool('bold', 'Bold'), sel('family', 'Font', ['', 'sans', 'serif', 'mono']), num('lh', 'Line height', 0.8, 3, 0.05)],
    build(el, B) {
      const P = el.props;
      const used = B.text(P.text, 0, 0, el.w, el.h, { size: P.size, bold: P.bold, align: P.align, valign: P.valign, wrap: true, fit: false, lh: P.lh, family: P.family || B.fam });
      if (used > el.h + 0.5) B.out.push({ t: 'warn', msg: 'Text overflows' });
    },
  };

  TYPES.frame = {
    name: 'Section Frame', cat: 'Layout', icon: '▢', w: 260, h: 160,
    desc: 'A titled panel to group other elements. Put it behind them (Send to back).',
    d: { title: 'Section', titleStyle: 'bar', corner: 'rounded', fill: 'none', dashed: false, titleSize: 8, titleAlign: 'left' },
    props: [txt('title', 'Title'), sel('titleStyle', 'Title style', ['bar', 'tab', 'legend', 'inside', 'none']), sel('corner', 'Corners', ['square', 'rounded', 'clipped']),
      sel('fill', 'Fill', ['none', 'tint']), bool('dashed', 'Dashed border'), num('titleSize', 'Title size', 4, 30, 0.5), sel('titleAlign', 'Title align', ['left', 'center', 'right'])],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h;
      const has = P.title && P.titleStyle !== 'none';
      const th = has ? P.titleSize * 1.9 : 0;
      const top = has && (P.titleStyle === 'tab' || P.titleStyle === 'legend') ? th / 2 : 0;
      const r = P.corner === 'rounded' ? Math.max(4, B.T.radius * 2) : 0;
      const c = 8;
      const d = P.corner === 'clipped'
        ? G.poly([[c, top], [w - c, top], [w, top + c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, top + c]])
        : G.rect(0, top, w, h - top, r);
      if (P.fill === 'tint') B.path(d, { fill: B.T.tint, stroke: null });
      B.path(d, { dash: P.dashed ? [4, 3] : null });
      if (!has) return;
      const tw = SS.measure(P.title.toUpperCase(), P.titleSize, B.fam, true);
      const tOpts = { size: P.titleSize, bold: true, upper: true, valign: 'middle', align: P.titleAlign };
      if (P.titleStyle === 'bar') {
        if (P.corner === 'clipped') B.path(G.poly([[c, 0], [w - c, 0], [w, c], [w, th], [0, th], [0, c]]), { fill: B.ink, stroke: null });
        else { B.rect(0, 0, w, th, { fill: B.ink, stroke: null, r }); if (r) B.rect(0, th / 2, w, th / 2, { fill: B.ink, stroke: null }); }
        B.text(P.title, 8, 0, w - 16, th, Object.assign({ color: B.paper }, tOpts));
      } else if (P.titleStyle === 'tab' || P.titleStyle === 'legend') {
        const bw = Math.min(w - 16, tw + 14);
        const bx = P.titleAlign === 'center' ? (w - bw) / 2 : P.titleAlign === 'right' ? w - bw - 10 : 10;
        if (P.titleStyle === 'tab') { B.rect(bx, 0, bw, th, { fill: B.ink, stroke: null, r: 2 }); B.text(P.title, bx, 0, bw, th, Object.assign({}, tOpts, { color: B.paper, align: 'center' })); }
        else { B.rect(bx, 0, bw, th, { fill: B.paper, stroke: null }); B.text(P.title, bx, 0, bw, th, Object.assign({}, tOpts, { align: 'center' })); }
      } else if (P.titleStyle === 'inside') {
        B.text(P.title, 8, 3, w - 16, th, tOpts);
        B.line(6, th + 3, w - 6, th + 3, { lw: B.lw * 0.6 });
      }
    },
  };

  TYPES.divider = {
    name: 'Divider', cat: 'Layout', icon: '—', w: 240, h: 10,
    desc: 'Horizontal or vertical rule (orientation follows the box shape).',
    d: { style: 'solid', weight: 1 },
    props: [sel('style', 'Style', ['solid', 'dashed', 'dotted', 'double', 'ornament']), num('weight', 'Weight', 0.1, 10, 0.1)],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h, horiz = w >= h;
      const lw = P.weight;
      const ln = (a, b, o = {}) => horiz ? B.line(a, h / 2 + (o.off || 0), b, h / 2 + (o.off || 0), Object.assign({ lw }, o)) : B.line(w / 2 + (o.off || 0), a, w / 2 + (o.off || 0), b, Object.assign({ lw }, o));
      const L = horiz ? w : h;
      if (P.style === 'dashed') ln(0, L, { dash: [lw * 5, lw * 3] });
      else if (P.style === 'dotted') ln(0, L, { dash: [lw * 0.01, lw * 2.6], cap: 'round', lw: lw * 1.4 });
      else if (P.style === 'double') { ln(0, L, { off: -lw * 1.4 }); ln(0, L, { off: lw * 1.4, lw: lw * 0.5 }); }
      else if (P.style === 'ornament') {
        const s = Math.min(horiz ? h : w, 10) * 0.9;
        ln(0, L / 2 - s, {}); ln(L / 2 + s, L, {});
        const cx = horiz ? w / 2 : w / 2, cy = horiz ? h / 2 : h / 2;
        B.path(G.poly([[cx, cy - s / 2], [cx + s / 2, cy], [cx, cy + s / 2], [cx - s / 2, cy]]), { fill: B.ink, stroke: null });
      } else ln(0, L);
    },
  };

  TYPES.image = {
    name: 'Image / Portrait', cat: 'Layout', icon: '◩', w: 140, h: 170,
    desc: 'Portrait box, logo, or symbol. Upload an image or leave empty as a drawing space.',
    d: { placeholder: 'Portrait', fit: 'contain', border: 'rect', src: '', iw: 0, ih: 0 },
    props: [{ k: 'src', label: 'Image', type: 'image' }, txt('placeholder', 'Empty label'), sel('fit', 'Fit', ['contain', 'stretch']), sel('border', 'Border', ['none', 'rect', 'rounded', 'clipped'])],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h;
      if (P.border === 'rect') B.rect(0, 0, w, h);
      else if (P.border === 'rounded') B.rect(0, 0, w, h, { r: Math.max(6, B.T.radius * 2) });
      else if (P.border === 'clipped') B.shape('clipped', 0, 0, w, h);
      const pad = P.border === 'none' ? 0 : 4;
      if (P.src) {
        let iw = w - 2 * pad, ih = h - 2 * pad, ix = pad, iy = pad;
        if (P.fit === 'contain' && P.iw && P.ih) {
          const s = Math.min(iw / P.iw, ih / P.ih);
          const nw = P.iw * s, nh = P.ih * s;
          ix += (iw - nw) / 2; iy += (ih - nh) / 2; iw = nw; ih = nh;
        }
        B.image(P.src, ix, iy, iw, ih);
      } else if (P.placeholder) {
        B.label(P.placeholder, 0, h - 16, w, 12, { align: 'center', color: muted(B) });
      }
    },
  };

  TYPES.grid = {
    name: 'Grid Paper', cat: 'Layout', icon: '#', w: 200, h: 160,
    desc: 'Square, dot, or hex grid for maps, ship plans, or sketches.',
    d: { pattern: 'square', cell: 12, border: true },
    props: [sel('pattern', 'Pattern', ['square', 'dot', 'hex']), num('cell', 'Cell size (pt)', 3, 200, 0.5), bool('border', 'Border')],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h, s = Math.max(3, P.cell);
      const col = light(B);
      let d = '';
      if (P.pattern === 'square') {
        for (let x = s; x < w - 0.1; x += s) d += G.line(x, 0, x, h);
        for (let y = s; y < h - 0.1; y += s) d += G.line(0, y, w, y);
        if (d) B.path(d, { lw: 0.4, stroke: col });
      } else if (P.pattern === 'dot') {
        for (let x = s; x < w - 0.1; x += s) for (let y = s; y < h - 0.1; y += s) d += G.ellipse(x, y, 0.7);
        if (d) B.path(d, { fill: SS.mix(B.ink, B.paper, 0.5), stroke: null });
      } else {
        const r = s, hh = Math.sqrt(3) * r;
        for (let c = 0; ; c++) {
          const cx = r + c * 1.5 * r;
          if (cx + r > w + 0.1) break;
          for (let rr = 0; ; rr++) {
            const cy = hh / 2 + rr * hh + (c % 2 ? hh / 2 : 0);
            if (cy + hh / 2 > h + 0.1) break;
            const pts = [];
            for (let i = 0; i < 6; i++) pts.push([cx + r * Math.cos((Math.PI / 3) * i), cy + r * Math.sin((Math.PI / 3) * i)]);
            d += G.poly(pts);
          }
        }
        if (d) B.path(d, { lw: 0.45, stroke: col });
      }
      if (P.border) B.rect(0, 0, w, h);
    },
  };

  /* ======================= FIELDS ======================= */
  TYPES.textline = {
    name: 'Text Field', cat: 'Fields', icon: '_', w: 180, h: 30,
    desc: 'One fillable line with a label (name, class, player, etc.).',
    d: { label: 'Name', labelPos: 'below', line: 'underline', align: 'left', fontSize: 0, labelWidth: 0 },
    props: [txt('label', 'Label'), sel('labelPos', 'Label position', LABELPOS), sel('line', 'Line style', LINES), sel('align', 'Text align', ['left', 'center', 'right']),
      num('fontSize', 'Fill font size (0=auto)', 0, 72, 0.5), num('labelWidth', 'Left label width (0=auto)', 0, 400)],
    build(el, B) {
      const P = el.props;
      lineField(B, 'value', P.label, P.labelPos, P.line, 0, 0, el.w, el.h, { fontSize: P.fontSize, align: P.align, labelWidth: P.labelWidth });
    },
  };

  TYPES.notes = {
    name: 'Notes Box', cat: 'Fields', icon: '≡', w: 220, h: 140,
    desc: 'Multi-line fillable area, optionally ruled. Backstory, notes, features.',
    d: { title: 'Notes', titlePos: 'above', lined: true, spacing: 14, border: 'none', fontSize: 9 },
    props: [txt('title', 'Title'), sel('titlePos', 'Title position', ['above', 'bar', 'inside', 'none']), bool('lined', 'Ruled lines'), num('spacing', 'Line spacing', 6, 60, 0.5),
      sel('border', 'Border', ['none', 'box', 'rounded']), num('fontSize', 'Fill font size', 4, 30, 0.5)],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h;
      let box = { x: 0, y: 0, w, h };
      if (P.title && P.titlePos === 'above') box = SS.placeLabel(B, P.title, 'above', 0, 0, w, h);
      const r = P.border === 'rounded' ? Math.max(4, B.T.radius * 2) : 0;
      if (P.border !== 'none') B.rect(box.x, box.y, box.w, box.h, { r });
      if (P.title && P.titlePos === 'bar') {
        const th = B.T.labelSize * 2.2;
        B.rect(box.x, box.y, box.w, th, { fill: B.ink, stroke: null, r }); if (r) B.rect(box.x, box.y + th / 2, box.w, th / 2, { fill: B.ink, stroke: null });
        B.label(P.title, box.x + 6, box.y, box.w - 12, th, { color: B.paper });
        box = { x: box.x, y: box.y + th, w: box.w, h: box.h - th };
      } else if (P.title && P.titlePos === 'inside') {
        const th = B.T.labelSize * 1.8;
        B.label(P.title, box.x + 4, box.y + 2, box.w - 8, th);
        box = { x: box.x, y: box.y + th + 2, w: box.w, h: box.h - th - 2 };
      }
      const pad = P.border !== 'none' ? 4 : 0;
      const sp = Math.max(6, P.spacing);
      const size = Math.min(P.fontSize, sp * 0.8);
      if (P.lined) {
        let d = '';
        for (let y = box.y + sp; y <= box.y + box.h - 1; y += sp) d += G.line(box.x + pad, y, box.x + box.w - pad, y);
        if (d) B.path(d, { lw: 0.5, stroke: light(B) });
        B.field('value', 'multi', box.x + pad + 1, box.y + 1, box.w - 2 * pad - 2, box.h - 2, { size, lineH: sp, firstBase: sp - Math.max(1.6, sp * 0.16) - 1 });
      } else {
        const lh = size * 1.25;
        B.field('value', 'multi', box.x + pad + 2, box.y + pad + 1, box.w - 2 * pad - 4, box.h - 2 * pad - 2, { size, lineH: lh, firstBase: lh / 2 + size * 0.35 });
      }
    },
  };

  TYPES.fieldGrid = {
    name: 'Field Grid', cat: 'Fields', icon: '⊞', w: 400, h: 60,
    desc: 'Rows of labeled lines, e.g. a character header. One row per line; separate fields with commas; weight with *N (e.g. "Name*3").',
    d: { rows: 'Character Name*3, Player*2\nClass*2, Level, Background*2, Ancestry*2', labelPos: 'below', line: 'underline', gapX: 10, gapY: 4, fontSize: 0 },
    props: [area('rows', 'Rows (comma-separated, *N = width weight)'), sel('labelPos', 'Label position', LABELPOS), sel('line', 'Line style', LINES),
      num('gapX', 'Column gap', 0, 100), num('gapY', 'Row gap', 0, 100), num('fontSize', 'Fill font size (0=auto)', 0, 72, 0.5)],
    build(el, B) {
      const P = el.props, rows = SS.lines(P.rows);
      if (!rows.length) return;
      const rh = (el.h - P.gapY * (rows.length - 1)) / rows.length;
      rows.forEach((row, r) => {
        const items = SS.csv(row).map(SS.weighted);
        const tot = items.reduce((a, b) => a + b.weight, 0) || 1;
        const avail = el.w - P.gapX * (items.length - 1);
        let x = 0;
        items.forEach((it, c) => {
          const iw = (avail * it.weight) / tot;
          lineField(B, `f${r}_${c}`, it.label, P.labelPos, P.line, x, r * (rh + P.gapY), iw, rh, { fontSize: P.fontSize });
          x += iw + P.gapX;
        });
      });
    },
  };

  TYPES.dropdown = {
    name: 'Dropdown', cat: 'Fields', icon: '▾', w: 160, h: 32,
    desc: 'Pick one value from a list (alignment, class, faction). Becomes a combo box in fillable PDFs.',
    d: { label: 'Alignment', labelPos: 'above', line: 'box', options: 'Lawful Good\nNeutral Good\nChaotic Good\nLawful Neutral\nTrue Neutral\nChaotic Neutral\nLawful Evil\nNeutral Evil\nChaotic Evil', fontSize: 0 },
    props: [txt('label', 'Label'), sel('labelPos', 'Label position', LABELPOS), sel('line', 'Line style', LINES), area('options', 'Options (one per line)'), num('fontSize', 'Fill font size (0=auto)', 0, 72, 0.5)],
    build(el, B) {
      const P = el.props;
      lineField(B, 'value', P.label, P.labelPos, P.line, 0, 0, el.w, el.h, { kind: 'choice', options: SS.lines(P.options), fontSize: P.fontSize });
    },
  };

  TYPES.choice = {
    name: 'Choice (pick one)', cat: 'Fields', icon: '◉', w: 200, h: 80,
    desc: 'Radio-button group: only one option can be marked (playbook, stance, heritage).',
    d: { title: 'Choose One', options: 'Option A\nOption B\nOption C\nOption D', cols: 2, shape: 'circle', mark: 'dot', fontSize: 8 },
    props: [txt('title', 'Title (blank = none)'), area('options', 'Options (one per line)'), num('cols', 'Columns', 1, 8), sel('shape', 'Bubble shape', BOXES), sel('mark', 'Mark', MARKS), num('fontSize', 'Font size', 4, 30, 0.5)],
    build(el, B) {
      const P = el.props, opts = SS.lines(P.options);
      const box = SS.placeLabel(B, P.title, P.title ? 'above' : 'none', 0, 0, el.w, el.h);
      const cols = Math.max(1, P.cols), rows = Math.ceil(opts.length / cols) || 1;
      const cw = box.w / cols, rh = box.h / rows;
      const s = Math.min(rh * 0.7, 10);
      opts.forEach((o, i) => {
        const c = Math.floor(i / rows), r = i % rows;
        const x = box.x + c * cw, y = box.y + r * rh;
        B.check(`opt${i}`, x + 1, y + (rh - s) / 2, s, s, { shape: P.shape, mark: P.mark, group: 'choice', value: o });
        B.text(o, x + s + 5, y, cw - s - 7, rh, { size: P.fontSize, valign: 'middle' });
      });
    },
  };

  /* ======================= STATS ======================= */
  TYPES.statBox = {
    name: 'Stat Box', cat: 'Stats', icon: '◈', w: 64, h: 72,
    desc: 'A single big number in a shape: armor class, speed, initiative, defense, refresh.',
    d: { label: 'Armor', shape: 'shield', labelPos: 'top', fontSize: 0, sub: 'none' },
    props: [txt('label', 'Label'), sel('shape', 'Shape', SHAPES), sel('labelPos', 'Label', ['top', 'bottom', 'above', 'below', 'banner', 'none']), num('fontSize', 'Value size (0=auto)', 0, 96, 0.5),
      sel('sub', 'Secondary value', ['none', 'bubble', 'corner'])],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h, lh = B.T.labelSize * 1.6;
      let bx = 0, by = 0, bw = w, bh = h;
      if (P.labelPos === 'above') { B.label(P.label, 0, 0, w, lh, { align: 'center' }); by = lh; bh -= lh; }
      if (P.labelPos === 'below') { B.label(P.label, 0, h - lh, w, lh, { align: 'center' }); bh -= lh; }
      const ban = P.labelPos === 'banner' ? lh * 1.5 : 0;
      if (ban) bh -= ban * 0.5;
      const subH = P.sub === 'bubble' ? Math.min(bh * 0.3, 20) : 0;
      if (subH) bh -= subH * 0.5;
      B.shape(P.shape, bx, by, bw, bh, { fill: null });
      const ir = G.inner(P.shape);
      let ix = bx + bw * ir[0], iy = by + bh * ir[1], iw = bw * ir[2], ih = bh * ir[3];
      if (P.labelPos === 'top') { B.label(P.label, ix, iy, iw, lh, { align: 'center' }); iy += lh * 0.85; ih -= lh * 0.85; }
      if (P.labelPos === 'bottom') { B.label(P.label, ix, iy + ih - lh, iw, lh, { align: 'center' }); ih -= lh * 0.85; }
      const size = P.fontSize || Math.max(6, Math.min(ih * 0.7, iw * 0.55, 30));
      B.field('value', 'text', ix, iy, iw, ih, { size, align: 'center' });
      if (ban) {
        const y = h - ban - (subH ? subH * 0.5 : 0), n = ban * 0.35;
        B.path(G.poly([[0, y], [w, y], [w - n, y + ban / 2], [w, y + ban], [0, y + ban], [n, y + ban / 2]]), { fill: B.ink, stroke: null });
        B.label(P.label, n, y, w - 2 * n, ban, { align: 'center', color: B.paper });
      }
      if (subH) {
        const sw = Math.min(bw * 0.6, subH * 2);
        B.shape('rounded', (w - sw) / 2, h - subH, sw, subH, { fill: B.paper, r: subH / 2 });
        B.field('sub', 'text', (w - sw) / 2 + 2, h - subH + 1, sw - 4, subH - 2, { size: subH * 0.55, align: 'center' });
      } else if (P.sub === 'corner') {
        const s = Math.min(bw, bh) * 0.34;
        B.shape('circle', bw - s * 0.8, by - s * 0.2, s, s, { fill: B.paper });
        B.field('sub', 'text', bw - s * 0.8 + 1, by - s * 0.2 + 1, s - 2, s - 2, { size: s * 0.45, align: 'center' });
      }
    },
  };

  TYPES.abilityScore = {
    name: 'Ability Score', cat: 'Stats', icon: '⬒', w: 62, h: 74,
    desc: 'Score with a modifier bubble. Can auto-calculate the d20-style modifier (also in fillable PDFs).',
    d: { label: 'Strength', layout: 'score-big', autoMod: true, shape: 'rounded', bubble: 'circle' },
    props: [txt('label', 'Label'), sel('layout', 'Layout', ['score-big', 'mod-big']), bool('autoMod', 'Auto-calc modifier (floor((score-10)/2))'),
      sel('shape', 'Main shape', SHAPES), sel('bubble', 'Bubble shape', ['circle', 'rounded', 'square', 'hexagon', 'diamond'])],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h, lh = B.T.labelSize * 1.7;
      const bH = Math.min(h * 0.32, w * 0.42), bW = Math.min(w * 0.66, bH * 1.6);
      const mh = h - bH * 0.55;
      B.shape(P.shape, 0, 0, w, mh);
      const ir = G.inner(P.shape);
      const ix = w * ir[0], iy = mh * ir[1], iw = w * ir[2], ih = mh * ir[3];
      B.label(P.label, ix, iy, iw, lh, { align: 'center' });
      const big = { x: ix, y: iy + lh * 0.8, w: iw, h: ih - lh * 0.8 - bH * 0.4 };
      const bx = (w - bW) / 2, by = h - bH;
      B.shape(P.bubble, bx, by, bW, bH, { fill: B.paper, r: bH * 0.3 });
      const bigSize = Math.max(6, Math.min(big.h * 0.85, big.w * 0.5, 28));
      const smallBox = [bx + 2, by + 1, bW - 4, bH - 2];
      const smallSize = bH * 0.55;
      if (P.layout === 'mod-big') {
        if (P.autoMod) B.field('mod', 'calc', big.x, big.y, big.w, big.h, { size: bigSize, align: 'center', src: 'score', fn: 'mod5e' });
        else B.field('mod', 'text', big.x, big.y, big.w, big.h, { size: bigSize, align: 'center' });
        B.field('score', 'text', ...smallBox, { size: smallSize, align: 'center' });
      } else {
        B.field('score', 'text', big.x, big.y, big.w, big.h, { size: bigSize, align: 'center' });
        if (P.autoMod) B.field('mod', 'calc', ...smallBox, { size: smallSize, align: 'center', src: 'score', fn: 'mod5e' });
        else B.field('mod', 'text', ...smallBox, { size: smallSize, align: 'center' });
      }
    },
  };

  TYPES.percentile = {
    name: 'Stat + Half/Fifth', cat: 'Stats', icon: '%', w: 92, h: 46,
    desc: 'Percentile characteristic with half and fifth values (auto-calculated), as in d100 investigation games.',
    d: { label: 'STR', layout: 'side', autoCalc: true, labelPos: 'left', hints: true },
    props: [txt('label', 'Label'), sel('layout', 'Layout', ['side', 'row']), bool('autoCalc', 'Auto-calc half & fifth'), sel('labelPos', 'Label position', ['left', 'above', 'below', 'none']), bool('hints', 'Show ½ / ⅕ hints')],
    build(el, B) {
      const P = el.props;
      const box = SS.placeLabel(B, P.label, P.labelPos, 0, 0, el.w, el.h, { align: 'center' });
      const kind = P.autoCalc ? 'calc' : 'text';
      const hint = (t, x, y) => P.hints && B.text(t, x + 1.5, y + 0.5, 12, 6, { size: 4.5, color: muted(B), fit: false });
      if (P.layout === 'row') {
        const cw = box.w / 3;
        ['reg', 'half', 'fifth'].forEach((k, i) => {
          const x = box.x + i * cw;
          B.rect(x, box.y, cw, box.h);
          if (i) hint(i === 1 ? '½' : '1/5', x, box.y);
          B.field(k, i ? kind : 'text', x + 2, box.y + 2, cw - 4, box.h - 4, { size: Math.min(box.h * 0.55, cw * 0.45), align: 'center', src: 'reg', fn: k });
        });
      } else {
        const bw = box.w * 0.6, sw = box.w - bw;
        B.rect(box.x, box.y, bw, box.h);
        B.rect(box.x + bw, box.y, sw, box.h / 2); B.rect(box.x + bw, box.y + box.h / 2, sw, box.h / 2);
        hint('½', box.x + bw, box.y); hint('1/5', box.x + bw, box.y + box.h / 2);
        B.field('reg', 'text', box.x + 2, box.y + 2, bw - 4, box.h - 4, { size: Math.min(box.h * 0.55, bw * 0.4), align: 'center' });
        B.field('half', kind, box.x + bw + 2, box.y + 1, sw - 4, box.h / 2 - 2, { size: box.h * 0.3, align: 'center', src: 'reg', fn: 'half' });
        B.field('fifth', kind, box.x + bw + 2, box.y + box.h / 2 + 1, sw - 4, box.h / 2 - 2, { size: box.h * 0.3, align: 'center', src: 'reg', fn: 'fifth' });
      }
    },
  };

  TYPES.statList = {
    name: 'Stat List', cat: 'Stats', icon: '☰', w: 170, h: 100,
    desc: 'List of named stats, each with one or more value boxes (score/mod, max/current, bonus/defense).',
    d: { items: 'Strength\nDexterity\nConstitution\nIntelligence\nWisdom\nCharisma', cols: 1, headers: 'Score, Mod', showHeaders: true, boxShape: 'square', boxW: 28, rowLines: false, fontSize: 8, gap: 10 },
    props: [area('items', 'Stats (one per line)'), num('cols', 'Columns', 1, 6), txt('headers', 'Box headers (comma list; count = boxes per row)'), bool('showHeaders', 'Show headers'),
      sel('boxShape', 'Box shape', ['square', 'rounded', 'circle', 'hexagon', 'underline']), num('boxW', 'Box width', 8, 200), bool('rowLines', 'Row separator lines'), num('fontSize', 'Font size', 4, 30, 0.5), num('gap', 'Column gap', 0, 80)],
    build(el, B) {
      const P = el.props, items = SS.lines(P.items);
      const heads = SS.csv(P.headers); const nb = Math.max(1, heads.length);
      const cols = Math.max(1, P.cols), rpc = Math.ceil(items.length / cols) || 1;
      const hh = P.showHeaders && heads.length ? B.T.labelSize * 1.7 : 0;
      const cw = (el.w - (cols - 1) * P.gap) / cols, rh = (el.h - hh) / rpc;
      const bw = Math.min(P.boxW, (cw * 0.6) / nb);
      for (let c = 0; c < cols; c++) {
        const x0 = c * (cw + P.gap);
        if (hh) heads.forEach((t, j) => B.label(t, x0 + cw - (nb - j) * (bw + 3) + 3, 0, bw, hh, { align: 'center' }));
      }
      items.forEach((it, i) => {
        const c = Math.floor(i / rpc), r = i % rpc;
        const x0 = c * (cw + P.gap), y = hh + r * rh;
        B.text(it, x0, y, cw - nb * (bw + 3) - 2, rh, { size: Math.min(P.fontSize, rh * 0.7), valign: 'middle' });
        for (let j = 0; j < nb; j++) {
          const bx = x0 + cw - (nb - j) * (bw + 3) + 3, by = y + rh * 0.1, bh = rh * 0.8;
          if (P.boxShape === 'underline') B.line(bx, by + bh, bx + bw, by + bh, { lw: B.lw * 0.8 });
          else B.shape(P.boxShape, bx, by, bw, bh, { r: 2 });
          const ir = P.boxShape === 'underline' ? [0, 0, 1, 1] : G.inner(P.boxShape);
          B.field(`r${i}_${j}`, 'text', bx + bw * ir[0], by + bh * ir[1], bw * ir[2], bh * ir[3], { size: Math.min(bh * 0.6, 14), align: 'center' });
        }
        if (P.rowLines && r < rpc - 1) B.line(x0, y + rh, x0 + cw, y + rh, { lw: 0.4, stroke: light(B) });
      });
    },
  };

  TYPES.skillList = {
    name: 'Skill List', cat: 'Stats', icon: '✓', w: 170, h: 220,
    desc: 'Skills with proficiency bubbles and a modifier box. Write "Skill (Attr)" to show the governing attribute. Bubble letters enable rank tracks like T/E/M/L.',
    d: { items: 'Acrobatics (Dex)\nAnimal Handling (Wis)\nArcana (Int)\nAthletics (Str)\nDeception (Cha)\nHistory (Int)\nInsight (Wis)\nIntimidation (Cha)\nInvestigation (Int)\nMedicine (Wis)\nNature (Int)\nPerception (Wis)\nPerformance (Cha)\nPersuasion (Cha)\nReligion (Int)\nSleight of Hand (Dex)\nStealth (Dex)\nSurvival (Wis)',
      cols: 1, bubbles: 1, shape: 'circle', mark: 'fill', letters: '', modBox: true, modPos: 'left', showAttr: true, rowLines: false, fontSize: 7.5, gap: 10 },
    props: [area('items', 'Skills (one per line)'), num('cols', 'Columns', 1, 6), num('bubbles', 'Bubbles per skill', 0, 6), sel('shape', 'Bubble shape', BOXES), sel('mark', 'Mark', MARKS),
      txt('letters', 'Bubble letters (comma list)'), bool('modBox', 'Modifier box'), sel('modPos', 'Modifier position', ['left', 'right']), bool('showAttr', 'Show (Attr) hint'), bool('rowLines', 'Row lines'), num('fontSize', 'Font size', 4, 20, 0.5), num('gap', 'Column gap', 0, 80)],
    build(el, B) {
      const P = el.props, items = SS.lines(P.items);
      const cols = Math.max(1, P.cols), rpc = Math.ceil(items.length / cols) || 1;
      const cw = (el.w - (cols - 1) * P.gap) / cols, rh = el.h / rpc;
      const s = Math.min(rh * 0.66, 9);
      const letters = SS.csv(P.letters);
      const mw = Math.max(14, Math.min(26, rh * 1.7));
      const fs = Math.min(P.fontSize, rh * 0.72);
      items.forEach((it, i) => {
        const c = Math.floor(i / rpc), r = i % rpc;
        let x = c * (cw + P.gap); const y = r * rh, xEnd = x + cw;
        for (let b = 0; b < P.bubbles; b++) {
          if (letters[b]) B.text(letters[b], x, y + (rh - s) / 2, s, s, { size: s * 0.55, align: 'center', valign: 'middle', color: muted(B), bold: true });
          B.check(`p${i}_${b}`, x, y + (rh - s) / 2, s, s, { shape: P.shape, mark: P.mark });
          x += s + 2;
        }
        if (P.bubbles) x += 2;
        let nameEnd = xEnd;
        if (P.modBox) {
          const mx = P.modPos === 'left' ? x : xEnd - mw;
          B.line(mx, y + rh - 1.2, mx + mw, y + rh - 1.2, { lw: B.lw * 0.7 });
          B.field(`m${i}`, 'text', mx, y + 0.5, mw, rh - 2, { size: Math.min(rh * 0.7, 10), align: 'center' });
          if (P.modPos === 'left') x += mw + 4; else nameEnd = xEnd - mw - 4;
        }
        const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(it);
        const name = m ? m[1] : it, attr = m ? m[2] : '';
        const nw = SS.measure(name, fs, B.fam, false);
        B.text(name, x, y, nameEnd - x, rh, { size: fs, valign: 'middle' });
        if (attr && P.showAttr && x + nw + 4 < nameEnd) B.text('(' + attr + ')', x + nw + 3, y, nameEnd - x - nw - 3, rh, { size: fs * 0.82, valign: 'middle', color: muted(B) });
        if (P.rowLines && r < rpc - 1) B.line(c * (cw + P.gap), y + rh, xEnd, y + rh, { lw: 0.4, stroke: light(B) });
      });
    },
  };

  TYPES.dotRating = {
    name: 'Dot Ratings', cat: 'Stats', icon: '•••', w: 170, h: 70,
    desc: 'Traits rated by filled dots (●●●○○). Use split to separate the first dot(s), as in action-rating sheets.',
    d: { items: 'Strength\nDexterity\nStamina', dots: 5, cols: 1, shape: 'circle', mark: 'fill', split: 0, fontSize: 8, gap: 12, dotsLeft: false },
    props: [area('items', 'Traits (one per line)'), num('dots', 'Dots', 1, 15), num('cols', 'Columns', 1, 6), sel('shape', 'Dot shape', BOXES), sel('mark', 'Mark', MARKS),
      num('split', 'Divider after N dots (0=none)', 0, 14), bool('dotsLeft', 'Dots before name'), num('fontSize', 'Font size', 4, 20, 0.5), num('gap', 'Column gap', 0, 80)],
    build(el, B) {
      const P = el.props, items = SS.lines(P.items);
      const cols = Math.max(1, P.cols), rpc = Math.ceil(items.length / cols) || 1;
      const cw = (el.w - (cols - 1) * P.gap) / cols, rh = el.h / rpc;
      const n = Math.max(1, P.dots);
      const sg = P.split > 0 && P.split < n ? 6 : 0;
      const s = Math.min(rh * 0.62, (cw * 0.55 - sg) / (n * 1.3));
      const dw = n * s + (n - 1) * s * 0.3 + sg;
      items.forEach((it, i) => {
        const c = Math.floor(i / rpc), r = i % rpc;
        const x0 = c * (cw + P.gap), y = r * rh;
        const dx0 = P.dotsLeft ? x0 : x0 + cw - dw;
        B.text(it, P.dotsLeft ? x0 + dw + 5 : x0, y, cw - dw - 5, rh, { size: Math.min(P.fontSize, rh * 0.75), valign: 'middle' });
        let x = dx0;
        for (let d = 0; d < n; d++) {
          if (sg && d === P.split) { B.line(x + sg / 2 - s * 0.15, y + rh * 0.2, x + sg / 2 - s * 0.15, y + rh * 0.8, { lw: 0.8 }); x += sg; }
          B.check(`r${i}_${d}`, x, y + (rh - s) / 2, s, s, { shape: P.shape, mark: P.mark });
          x += s * 1.3;
        }
      });
    },
  };

  TYPES.dieTrait = {
    name: 'Die-Type Traits', cat: 'Stats', icon: '⬡', w: 260, h: 64,
    desc: 'Traits rated by die size (d4–d12). The outline reshapes to match the die you write in.',
    d: { items: 'Agility: d6\nSmarts: d6\nSpirit: d6\nStrength: d6\nVigor: d6', layout: 'row', fontSize: 7 },
    props: [area('items', 'Traits ("Name: d6", one per line)'), sel('layout', 'Layout', ['row', 'list']), num('fontSize', 'Label size', 4, 20, 0.5)],
    build(el, B) {
      const P = el.props;
      const items = SS.lines(P.items).map((s) => { const m = /^(.*?)\s*:\s*(\S+)\s*$/.exec(s); return m ? { name: m[1], die: m[2] } : { name: s, die: 'd6' }; });
      if (!items.length) return;
      const lh = P.fontSize * 1.6;
      const draw = (i, x, y, s) => {
        const val = String(V(el, `d${i}`) ?? items[i].die);
        const dm = /d\s*(\d+)/i.exec(val);
        const shape = (dm && G.DIE_SHAPE['d' + dm[1]]) || 'rounded';
        B.shape(shape, x, y, s, s, { r: s * 0.12 });
        const ir = G.inner(shape);
        B.field(`d${i}`, 'text', x + s * ir[0], y + s * ir[1], s * ir[2], s * ir[3], { size: Math.min(s * 0.3, 14), align: 'center', defaultValue: items[i].die, reshape: true });
      };
      if (P.layout === 'list') {
        const rh = el.h / items.length, s = Math.min(rh * 0.92, el.w * 0.4);
        items.forEach((it, i) => { B.text(it.name, 0, i * rh, el.w - s - 6, rh, { size: P.fontSize * 1.15, valign: 'middle' }); draw(i, el.w - s, i * rh + (rh - s) / 2, s); });
      } else {
        const cw = el.w / items.length, s = Math.min(cw * 0.8, el.h - lh - 2);
        items.forEach((it, i) => { draw(i, i * cw + (cw - s) / 2, 0, s); B.label(it.name, i * cw, s + 1, cw, lh, { align: 'center', size: P.fontSize }); });
      }
    },
  };

  /* ======================= TRACKS ======================= */
  TYPES.track = {
    name: 'Box Track', cat: 'Tracks', icon: '☐☐☐', w: 220, h: 26,
    desc: 'A row of boxes or bubbles: stress, XP, luck, ammo, condition monitors. Supports numbering, wrapping, and grouping.',
    d: { label: 'Stress', labelPos: 'left', count: 9, perRow: 0, shape: 'square', mark: 'cross', numbers: 'none', custom: '', numberPos: 'inside', group: 0, groupLabels: '', size: 0, gap: 3, labelWidth: 0 },
    props: [txt('label', 'Label'), sel('labelPos', 'Label position', ['left', 'above', 'below', 'none']), num('labelWidth', 'Left label width (0=auto)', 0, 300), num('count', 'Boxes', 1, 200), num('perRow', 'Per row (0=all)', 0, 100),
      sel('shape', 'Shape', BOXES), sel('mark', 'Mark', MARKS), sel('numbers', 'Numbering', ['none', 'index', 'custom']), txt('custom', 'Custom numbers (comma list)'), sel('numberPos', 'Number position', ['inside', 'above', 'below']),
      num('group', 'Group every N (0=off)', 0, 50), txt('groupLabels', 'Group labels (comma list, e.g. -1,-2,-3)'), num('size', 'Box size (0=auto)', 0, 100, 0.5), num('gap', 'Gap', 0, 40, 0.5)],
    build(el, B) {
      const P = el.props, n = Math.max(1, P.count);
      const box = SS.placeLabel(B, P.label, P.labelPos, 0, 0, el.w, el.h, { labelWidth: P.labelWidth, align: 'center' });
      const per = P.perRow > 0 ? Math.min(P.perRow, n) : n, rows = Math.ceil(n / per);
      const nums = P.numbers === 'index' ? Array.from({ length: n }, (_, i) => String(i + 1)) : P.numbers === 'custom' ? SS.csv(P.custom) : null;
      const ls = B.T.labelSize;
      const numSp = nums && P.numberPos !== 'inside' ? ls * 1.4 : 0;
      const gl = SS.csv(P.groupLabels);
      const glSp = gl.length ? ls * 1.5 : 0;
      const g = P.group > 0 ? P.group : 0, gg = P.gap * 2.5;
      const ngaps = g ? Math.floor((per - 1) / g) : 0;
      let s = P.size || Math.min((box.w - (per - 1) * P.gap - ngaps * gg) / per, (box.h - (rows - 1) * P.gap - rows * (numSp + glSp)) / rows);
      s = Math.max(3, s);
      const rowW = per * s + (per - 1) * P.gap + ngaps * gg;
      const x0 = P.labelPos === 'left' ? box.x : box.x + (box.w - rowW) / 2;
      const rowH = s + numSp + glSp;
      const y0 = box.y + (box.h - (rows * rowH + (rows - 1) * P.gap)) / 2;
      const xs = (c) => x0 + c * (s + P.gap) + (g ? Math.floor(c / g) : 0) * gg;
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / per), c = i % per;
        const x = xs(c), y = y0 + r * (rowH + P.gap) + (P.numberPos === 'above' ? numSp : 0);
        const lab = nums && nums[i] !== undefined ? nums[i] : '';
        if (lab && P.numberPos === 'inside') B.text(lab, x, y, s, s, { size: s * 0.5, align: 'center', valign: 'middle', color: muted(B), bold: true });
        if (lab && P.numberPos === 'above') B.text(lab, x - 2, y - numSp, s + 4, numSp, { size: ls, align: 'center', valign: 'middle', bold: true });
        if (lab && P.numberPos === 'below') B.text(lab, x - 2, y + s, s + 4, numSp, { size: ls, align: 'center', valign: 'middle', bold: true });
        B.check(`b${i}`, x, y, s, s, { shape: P.shape, mark: P.mark });
      }
      if (gl.length && g) {
        let gi = 0;
        for (let r = 0; r < rows; r++) {
          const inRow = Math.min(per, n - r * per);
          for (let c = 0; c < inRow; c += g) {
            const last = Math.min(c + g, inRow) - 1;
            const gx = xs(c), gw = xs(last) + s - gx;
            const y = y0 + r * (rowH + P.gap) + s + numSp;
            if (gl[gi] !== undefined) B.text(gl[gi], gx, y, gw, glSp, { size: ls, align: 'center', valign: 'middle', bold: true, color: muted(B) });
            gi++;
          }
        }
      }
    },
  };

  TYPES.numberGrid = {
    name: 'Number Grid', cat: 'Tracks', icon: '⁰¹²', w: 300, h: 70,
    desc: 'A grid of numbers to strike through (sanity 0–99, luck, magic points). Click a number to mark it.',
    d: { label: 'Sanity', labelPos: 'above', start: 0, end: 99, cols: 20, mark: 'slash', cells: true, fontSize: 0 },
    props: [txt('label', 'Label'), sel('labelPos', 'Label position', ['above', 'left', 'none']), num('start', 'Start', -999, 9999), num('end', 'End', -999, 9999), num('cols', 'Columns', 1, 100),
      sel('mark', 'Mark', ['slash', 'cross', 'circle', 'dot']), bool('cells', 'Cell borders'), num('fontSize', 'Font size (0=auto)', 0, 30, 0.5)],
    build(el, B) {
      const P = el.props;
      const box = SS.placeLabel(B, P.label, P.labelPos, 0, 0, el.w, el.h);
      const a = Math.min(P.start, P.end), b = Math.max(P.start, P.end), n = Math.min(500, b - a + 1);
      const cols = Math.max(1, P.cols), rows = Math.ceil(n / cols);
      const cw = box.w / cols, rh = box.h / rows;
      const fs = P.fontSize || Math.min(rh * 0.55, cw * 0.42);
      if (P.cells) {
        let d = G.rect(box.x, box.y, box.w, box.h);
        for (let c = 1; c < cols; c++) d += G.line(box.x + c * cw, box.y, box.x + c * cw, box.y + box.h);
        for (let r = 1; r < rows; r++) d += G.line(box.x, box.y + r * rh, box.x + box.w, box.y + r * rh);
        B.path(d, { lw: 0.5, stroke: light(B) });
      }
      for (let i = 0; i < n; i++) {
        const x = box.x + (i % cols) * cw, y = box.y + Math.floor(i / cols) * rh;
        B.text(String(a + i), x, y, cw, rh, { size: fs, align: 'center', valign: 'middle' });
        B.check(`n${i}`, x + 1, y + 1, cw - 2, rh - 2, { outline: false, mark: P.mark, markColor: B.T.accent });
      }
    },
  };

  TYPES.resource = {
    name: 'Resource (cur/max)', cat: 'Tracks', icon: '♥', w: 100, h: 70,
    desc: 'Current and maximum value together (HP, mana, strain). Fraction layout uses the first two fields.',
    d: { label: 'Hit Points', fields: 'Current, Max', layout: 'fraction', shape: 'rounded', fontSize: 0 },
    props: [txt('label', 'Label'), txt('fields', 'Fields (comma list)'), sel('layout', 'Layout', ['fraction', 'boxes', 'stacked']), sel('shape', 'Shape (fraction)', SHAPES), num('fontSize', 'Value size (0=auto)', 0, 60, 0.5)],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h, fl = SS.csv(P.fields);
      const lh = B.T.labelSize * 1.7;
      if (P.layout === 'fraction') {
        B.shape(P.shape, 0, 0, w, h);
        const ir = G.inner(P.shape);
        const ix = w * ir[0], iy = h * ir[1], iw = w * ir[2], ih = h * ir[3];
        B.label(P.label, ix, iy, iw, lh, { align: 'center' });
        const top = iy + lh, bh = ih - lh;
        const bigW = iw * 0.58;
        B.field('f0', 'text', ix, top, bigW, bh, { size: P.fontSize || Math.min(bh * 0.7, bigW * 0.5, 30), align: 'center' });
        B.line(ix + bigW + iw * 0.16, top + bh * 0.15, ix + bigW, top + bh * 0.85, { lw: B.lw });
        if (fl[1]) {
          B.label(fl[1], ix + bigW, top + bh - lh, iw - bigW, lh, { align: 'center', size: B.T.labelSize * 0.85 });
          B.field('f1', 'text', ix + bigW + 2, top + bh * 0.3, iw - bigW - 2, bh * 0.45, { size: Math.min(bh * 0.35, 14), align: 'center' });
        }
      } else if (P.layout === 'boxes') {
        const box = SS.placeLabel(B, P.label, 'above', 0, 0, w, h, { align: 'center' });
        const n = Math.max(1, fl.length), cw = (box.w - 4 * (n - 1)) / n;
        fl.forEach((t, i) => {
          const x = box.x + i * (cw + 4);
          B.rect(x, box.y, cw, box.h, { r: B.T.radius });
          B.label(t, x + 2, box.y + 1, cw - 4, lh * 0.9, { align: 'center', size: B.T.labelSize * 0.9 });
          B.field(`f${i}`, 'text', x + 2, box.y + lh * 0.8, cw - 4, box.h - lh * 0.8 - 2, { size: P.fontSize || Math.min((box.h - lh) * 0.65, cw * 0.4, 24), align: 'center' });
        });
      } else {
        const box = SS.placeLabel(B, P.label, 'above', 0, 0, w, h);
        const n = Math.max(1, fl.length), rh = box.h / n;
        fl.forEach((t, i) => lineField(B, `f${i}`, t, 'left', 'underline', box.x, box.y + i * rh, box.w, rh - 2, { fontSize: P.fontSize, align: 'center', labelWidth: box.w * 0.45 }));
      }
    },
  };

  TYPES.clock = {
    name: 'Progress Clock', cat: 'Tracks', icon: '◐', w: 70, h: 84,
    desc: 'Segmented circles for long-term progress or looming danger. Click wedges to fill. Several clocks can share one element.',
    d: { label: 'Clock', segments: 6, count: 1, nameField: true, labelPos: 'below' },
    props: [txt('label', 'Label / default name'), num('segments', 'Segments', 2, 24), num('count', 'Clocks in row', 1, 12), bool('nameField', 'Editable name'), sel('labelPos', 'Name position', ['below', 'above', 'none'])],
    build(el, B) {
      const P = el.props, n = Math.max(2, P.segments), cnt = Math.max(1, P.count);
      const cw = el.w / cnt, lh = B.T.labelSize * 2;
      const nh = P.labelPos !== 'none' ? lh : 0;
      const r = Math.max(4, Math.min(cw * 0.9, el.h - nh) / 2 - 1);
      for (let ci = 0; ci < cnt; ci++) {
        const cx = ci * cw + cw / 2, cy = (P.labelPos === 'above' ? nh : 0) + (el.h - nh) / 2;
        for (let s = 0; s < n; s++) {
          const a0 = -Math.PI / 2 + (s * 2 * Math.PI) / n, a1 = a0 + (2 * Math.PI) / n;
          const d = G.wedge(cx, cy, r, a0, a1);
          const am = (a0 + a1) / 2, ds = Math.min(r * 0.28, (r * Math.PI) / n * 0.6);
          const px = cx + Math.cos(am) * r * 0.58, py = cy + Math.sin(am) * r * 0.58;
          B.out.push({ t: 'field', kind: 'check', k: `c${ci}_${s}`, x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, hit: d, mark: { d, fill: true }, markColor: B.ink,
            pdfAlt: { x: px - ds, y: py - ds, w: 2 * ds, h: 2 * ds, mark: { d: G.ellipse(px, py, ds * 0.7), fill: true } } });
        }
        let spokes = '';
        for (let s = 0; s < n; s++) { const a = -Math.PI / 2 + (s * 2 * Math.PI) / n; spokes += G.line(cx, cy, cx + r * Math.cos(a), cy + r * Math.sin(a)); }
        B.path(spokes, { lw: B.lw * 0.8 });
        B.path(G.ellipse(cx, cy, r), { lw: B.lw * 1.3 });
        if (nh) {
          const ny = P.labelPos === 'above' ? 0 : el.h - nh;
          if (P.nameField) {
            B.line(ci * cw + 3, ny + nh - 1, (ci + 1) * cw - 3, ny + nh - 1, { lw: 0.6 });
            B.field(`name${ci}`, 'text', ci * cw + 3, ny + 1, cw - 6, nh - 2, { size: Math.min(nh * 0.6, 9), align: 'center', defaultValue: cnt > 1 ? '' : P.label, placeholder: P.label });
          } else B.label(P.label, ci * cw, ny, cw, nh, { align: 'center' });
        }
      }
    },
  };

  TYPES.tiered = {
    name: 'Tiered Fields', cat: 'Tracks', icon: '▤', w: 240, h: 66,
    desc: 'Ladders of write-in slots: harm levels, consequences, skill pyramids. Format: "level | note | slots".',
    d: { title: 'Harm', tiers: '3 | Need Help | 1\n2 | -1D | 2\n1 | Less Effect | 2', levelW: 16, noteW: 56, rowLines: false, fontSize: 0, gap: 3 },
    props: [txt('title', 'Title (blank = none)'), area('tiers', 'Tiers ("level | note | slots")'), num('levelW', 'Level badge width', 0, 120), num('noteW', 'Note width', 0, 200), bool('rowLines', 'Underline style (no boxes)'),
      num('fontSize', 'Fill size (0=auto)', 0, 30, 0.5), num('gap', 'Gap', 0, 20, 0.5)],
    build(el, B) {
      const P = el.props;
      const tiers = SS.lines(P.tiers).map((s) => { const p = s.split('|').map((x) => x.trim()); return { lv: p[0] || '', note: p[1] || '', n: Math.max(0, parseInt(p[2] ?? '1', 10) || 0) }; });
      if (!tiers.length) return;
      const box = SS.placeLabel(B, P.title, P.title ? 'above' : 'none', 0, 0, el.w, el.h);
      const rh = (box.h - P.gap * (tiers.length - 1)) / tiers.length;
      tiers.forEach((t, i) => {
        const y = box.y + i * (rh + P.gap);
        let x = box.x;
        if (P.levelW > 0) {
          B.rect(x, y, P.levelW, rh, { fill: B.ink, stroke: null, r: 1.5 });
          B.text(t.lv, x, y, P.levelW, rh, { size: Math.min(rh * 0.6, 12), bold: true, align: 'center', valign: 'middle', color: B.paper });
          x += P.levelW + P.gap;
        }
        const end = box.x + box.w - (P.noteW > 0 ? P.noteW + P.gap : 0);
        if (P.noteW > 0) B.label(t.note, end + P.gap, y, P.noteW, rh, { align: 'left' });
        const fw = t.n ? (end - x - P.gap * (t.n - 1)) / t.n : 0;
        for (let j = 0; j < t.n; j++) {
          const fx = x + j * (fw + P.gap);
          if (P.rowLines) B.line(fx, y + rh - 0.5, fx + fw, y + rh - 0.5, { lw: B.lw * 0.8 });
          else B.rect(fx, y, fw, rh);
          B.field(`t${i}_${j}`, 'text', fx + 2, y + 1, fw - 4, rh - 2, { size: P.fontSize || Math.min(rh * 0.6, 11) });
        }
      });
    },
  };

  TYPES.multiTrack = {
    name: 'Labeled Tracks', cat: 'Tracks', icon: '⋮☐', w: 190, h: 40,
    desc: 'Several short tracks with their own counts: death saves, spell slots, armor uses, wounds/fatigue. Format: "label | count".',
    d: { rows: 'Successes | 3\nFailures | 3', shape: 'circle', mark: 'fill', labelW: 0, pre: false, preLabel: 'Total', size: 0, gap: 3, fontSize: 0 },
    props: [area('rows', 'Rows ("label | count")'), sel('shape', 'Shape', BOXES), sel('mark', 'Mark', MARKS), num('labelW', 'Label width (0=auto)', 0, 300),
      bool('pre', 'Add a write-in box before the bubbles'), txt('preLabel', 'Write-in header'), num('size', 'Bubble size (0=auto)', 0, 60, 0.5), num('gap', 'Gap', 0, 30, 0.5), num('fontSize', 'Label size (0=theme)', 0, 30, 0.5)],
    build(el, B) {
      const P = el.props;
      const rows = SS.lines(P.rows).map((s) => { const p = s.split('|').map((x) => x.trim()); return { label: p[0] || '', n: Math.max(0, Math.min(60, parseInt(p[1] ?? '3', 10) || 0)) }; });
      if (!rows.length) return;
      const ls = P.fontSize || B.T.labelSize;
      const hh = P.pre && P.preLabel ? B.T.labelSize * 1.6 : 0;
      const rh = (el.h - hh) / rows.length;
      const lw = P.labelW || Math.min(el.w * 0.5, Math.max(...rows.map((r) => SS.measure(B.T.labelCase === 'upper' ? r.label.toUpperCase() : r.label, ls, B.fam, B.T.labelBold))) + 8);
      const pw = P.pre ? Math.min(30, rh * 1.8) : 0;
      if (hh) B.label(P.preLabel, lw, 0, pw, hh, { align: 'center', size: B.T.labelSize * 0.85 });
      const maxN = Math.max(1, ...rows.map((r) => r.n));
      const s = P.size || Math.max(3, Math.min(rh * 0.68, (el.w - lw - pw - (pw ? 4 : 0) - (maxN - 1) * P.gap) / maxN));
      rows.forEach((r, i) => {
        const y = hh + i * rh;
        B.label(r.label, 0, y, lw - 4, rh, { size: ls });
        let x = lw;
        if (pw) { B.rect(x, y + rh * 0.1, pw, rh * 0.8, { r: 2 }); B.field(`p${i}`, 'text', x + 1, y + rh * 0.1 + 1, pw - 2, rh * 0.8 - 2, { size: Math.min(rh * 0.5, 10), align: 'center' }); x += pw + 4; }
        for (let j = 0; j < r.n; j++) B.check(`r${i}_${j}`, x + j * (s + P.gap), y + (rh - s) / 2, s, s, { shape: P.shape, mark: P.mark });
      });
    },
  };

  /* ======================= LISTS ======================= */
  TYPES.fieldGroup = {
    name: 'Field Group', cat: 'Lists', icon: '▭▭▭', w: 240, h: 40,
    desc: 'A row or column of small labeled value boxes: currency, saves, stat lines, defenses.',
    d: { items: 'CP, SP, EP, GP, PP', orient: 'row', shape: 'rounded', labelPos: 'above', gap: 6, fontSize: 0 },
    props: [txt('items', 'Fields (comma list)'), sel('orient', 'Orientation', ['row', 'column']), sel('shape', 'Box shape', ['square', 'rounded', 'circle', 'hexagon', 'diamond', 'shield', 'octagon', 'underline']),
      sel('labelPos', 'Label position', ['above', 'below', 'inside', 'left', 'right', 'none']), num('gap', 'Gap', 0, 60, 0.5), num('fontSize', 'Fill size (0=auto)', 0, 40, 0.5)],
    build(el, B) {
      const P = el.props, items = SS.csv(P.items), n = Math.max(1, items.length);
      const row = P.orient === 'row';
      const cw = row ? (el.w - P.gap * (n - 1)) / n : el.w, ch = row ? el.h : (el.h - P.gap * (n - 1)) / n;
      items.forEach((it, i) => {
        const x = row ? i * (cw + P.gap) : 0, y = row ? 0 : i * (ch + P.gap);
        let box = SS.placeLabel(B, it, P.labelPos, x, y, cw, ch, { align: 'center' });
        if (P.shape === 'underline') B.line(box.x, box.y + box.h - 0.5, box.x + box.w, box.y + box.h - 0.5, { lw: B.lw * 0.8 });
        else B.shape(P.shape, box.x, box.y, box.w, box.h, { r: B.T.radius });
        const ir = P.shape === 'underline' ? [0, 0, 1, 1] : G.inner(P.shape);
        let fx = box.x + box.w * ir[0], fy = box.y + box.h * ir[1], fw = box.w * ir[2], fh = box.h * ir[3];
        if (box.inside) { B.label(it, fx, fy, fw, box.lh * 0.9, { align: 'center' }); fy += box.lh * 0.75; fh -= box.lh * 0.75; }
        B.field(`f${i}`, 'text', fx, fy, fw, fh, { size: P.fontSize || Math.max(5, Math.min(fh * 0.62, fw * 0.45, 22)), align: 'center' });
      });
    },
  };

  function checklistBuild(el, B) {
    const P = el.props;
    const items = SS.lines(P.items).map((s) => {
      const m = /^(.*?)(?:\s*\[(\d+)\])?(?:\s*:\s*(.*))?$/.exec(s) || [];
      return { title: (m[1] || s).trim(), n: m[2] ? Math.max(1, Math.min(12, +m[2])) : 1, desc: (m[3] || '').trim() };
    });
    const blanks = Math.max(0, P.blanks | 0);
    const cols = Math.max(1, P.cols), gap = P.gap ?? 10;
    const cw = (el.w - (cols - 1) * gap) / cols;
    const fs = P.fontSize;
    if (!P.desc) {
      const total = items.length + blanks, rpc = Math.ceil(total / cols) || 1, rh = el.h / rpc;
      const s = Math.min(rh * 0.66, 10);
      for (let i = 0; i < total; i++) {
        const c = Math.floor(i / rpc), r = i % rpc;
        const x0 = c * (cw + gap), y = r * rh;
        const it = items[i];
        const nb = it ? it.n : 1;
        for (let j = 0; j < nb; j++) B.check(`i${i}_${j}`, x0 + j * (s + 2), y + (rh - s) / 2, s, s, { shape: P.shape, mark: P.mark });
        const tx = x0 + nb * (s + 2) + 3;
        if (it) B.text(it.title, tx, y, x0 + cw - tx, rh, { size: Math.min(fs, rh * 0.72), valign: 'middle', bold: P.boldTitles && false });
        else { B.line(tx, y + rh - 1.5, x0 + cw, y + rh - 1.5, { lw: 0.5 }); B.field(`b${i}`, 'text', tx, y + 0.5, x0 + cw - tx, rh - 2, { size: Math.min(fs, rh * 0.7) }); }
      }
      return;
    }
    const s = Math.min(fs * 1.15, 10);
    const lh = fs * 1.25, ds = fs * 0.92, dlh = ds * 1.25;
    let c = 0, y = 0, overflow = false;
    const all = items.concat(Array.from({ length: blanks }, () => null));
    all.forEach((it, i) => {
      const nb = it ? it.n : 1;
      const tx = nb * (s + 2) + 3;
      const descLines = it && it.desc ? SS.wrap(it.desc, ds, cw - tx, B.fam, false) : [];
      const ih = it ? lh + descLines.length * dlh : lh * 1.4;
      if (y + ih > el.h + 0.5 && y > 0) { c++; y = 0; }
      if (c >= cols) { overflow = true; return; }
      const x0 = c * (cw + gap);
      for (let j = 0; j < nb; j++) B.check(`i${i}_${j}`, x0 + j * (s + 2), y + (lh - s) / 2, s, s, { shape: P.shape, mark: P.mark });
      if (it) {
        B.text(it.title, x0 + tx, y, cw - tx, lh, { size: fs, bold: P.boldTitles, valign: 'middle', fit: false });
        descLines.forEach((ln, k) => B.text(ln, x0 + tx, y + lh + k * dlh, cw - tx, dlh, { size: ds, valign: 'middle', fit: false }));
      } else {
        B.line(x0 + tx, y + lh * 1.3, x0 + cw, y + lh * 1.3, { lw: 0.5 });
        B.field(`b${i}`, 'text', x0 + tx, y, cw - tx, lh * 1.3, { size: fs });
      }
      y += ih + (P.rowGap ?? 3);
    });
    if (overflow) B.out.push({ t: 'warn', msg: 'Items overflow — enlarge or add columns' });
  }

  TYPES.checklist = {
    name: 'Checklist', cat: 'Lists', icon: '☑', w: 220, h: 90,
    desc: 'Labeled checkboxes: conditions, gear/load, traits, trauma. "Item [2]" gives an item two boxes; "Title: text" adds a description when descriptions are on.',
    d: { items: 'Blinded\nCharmed\nDeafened\nFrightened\nGrappled\nIncapacitated\nInvisible\nParalyzed\nPetrified\nPoisoned\nProne\nRestrained\nStunned\nUnconscious', cols: 2, shape: 'square', mark: 'check', desc: false, blanks: 0, fontSize: 8, boldTitles: true, gap: 10, rowGap: 3 },
    props: [area('items', 'Items (one per line; "Item [2]"; "Title: description")'), num('cols', 'Columns', 1, 8), sel('shape', 'Box shape', BOXES), sel('mark', 'Mark', MARKS), bool('desc', 'Show descriptions'),
      num('blanks', 'Blank write-in rows', 0, 50), num('fontSize', 'Font size', 4, 20, 0.5), bool('boldTitles', 'Bold titles (with descriptions)'), num('gap', 'Column gap', 0, 60), num('rowGap', 'Item spacing (desc mode)', 0, 30, 0.5)],
    build: checklistBuild,
  };

  TYPES.moves = {
    name: 'Moves / Abilities', cat: 'Lists', icon: '✦', w: 260, h: 200,
    desc: 'Pick-list of abilities with bold titles and wrapped rules text, each with a checkbox.',
    d: { items: 'Hard to Kill: When you would be taken out, mark a box here and stay standing instead.\nKeen Eye: When you study a place closely, ask one extra question about it.\nOld Friends: Once per session, name a contact in town who owes you a favor.\nSteady Hands: Take +1 when you work under pressure with tools you trust.', cols: 1, shape: 'circle', mark: 'fill', desc: true, blanks: 1, fontSize: 8, boldTitles: true, gap: 12, rowGap: 4 },
    props: TYPES.checklist.props,
    build: checklistBuild,
  };

  TYPES.table = {
    name: 'Table', cat: 'Lists', icon: '▦', w: 360, h: 120,
    desc: 'Columns of write-in cells: weapons, spells, equipment, contacts. Weight columns with *N.',
    d: { columns: 'Weapon*3, Atk Bonus, Damage*2, Notes*3', rows: 5, header: 'bar', rowStyle: 'lines', checkCol: false, checkLabel: '', fontSize: 0, align: 'auto' },
    props: [txt('columns', 'Columns (comma list, *N = weight)'), num('rows', 'Rows', 1, 100), sel('header', 'Header', ['bar', 'underline', 'plain', 'none']), sel('rowStyle', 'Rows', ['lines', 'grid', 'zebra', 'none']),
      bool('checkCol', 'Leading checkbox column'), txt('checkLabel', 'Checkbox header'), num('fontSize', 'Fill size (0=auto)', 0, 30, 0.5), sel('align', 'Cell align', ['auto', 'left', 'center'])],
    build(el, B) {
      const P = el.props, w = el.w, h = el.h;
      const cols = SS.csv(P.columns).map(SS.weighted);
      if (!cols.length) return;
      const nr = Math.max(1, P.rows);
      const hh = P.header === 'none' ? 0 : Math.max(B.T.labelSize * 2, 11);
      const rh = (h - hh) / nr;
      const cwk = P.checkCol ? Math.max(10, Math.min(rh, 16)) : 0;
      const tot = cols.reduce((a, b) => a + b.weight, 0);
      const xs = [cwk]; cols.forEach((c) => xs.push(xs[xs.length - 1] + ((w - cwk) * c.weight) / tot));
      if (P.rowStyle === 'zebra') for (let r = 1; r < nr; r += 2) B.rect(0, hh + r * rh, w, rh, { fill: B.T.tint, stroke: null });
      if (P.header === 'bar') B.rect(0, 0, w, hh, { fill: B.ink, stroke: null });
      if (P.header !== 'none') {
        const color = P.header === 'bar' ? B.paper : B.labelColor;
        if (P.checkCol && P.checkLabel) B.label(P.checkLabel, 0, 0, cwk, hh, { align: 'center', color });
        cols.forEach((c, i) => B.label(c.label, xs[i] + 3, 0, xs[i + 1] - xs[i] - 6, hh, { align: i === 0 ? 'left' : 'center', color }));
        if (P.header === 'underline') B.line(0, hh, w, hh, { lw: B.lw });
      }
      let d = '';
      if (P.rowStyle === 'lines' || P.rowStyle === 'zebra') for (let r = 1; r <= nr; r++) d += G.line(0, hh + r * rh, w, hh + r * rh);
      if (P.rowStyle === 'grid') {
        d += G.rect(0, hh, w, h - hh);
        for (let r = 1; r < nr; r++) d += G.line(0, hh + r * rh, w, hh + r * rh);
        xs.slice(1, -1).forEach((x) => (d += G.line(x, hh, x, h)));
        if (cwk) d += G.line(cwk, hh, cwk, h);
      }
      if (d) B.path(d, { lw: 0.5, stroke: P.rowStyle === 'grid' ? B.ink : SS.mix(B.ink, B.paper, 0.5) });
      const fs = P.fontSize || Math.min(rh * 0.6, 10);
      for (let r = 0; r < nr; r++) {
        const y = hh + r * rh;
        if (cwk) { const s = Math.min(rh * 0.6, 9); B.check(`r${r}x`, (cwk - s) / 2, y + (rh - s) / 2, s, s, { shape: 'square', mark: 'check' }); }
        cols.forEach((c, i) => B.field(`r${r}c${i}`, 'text', xs[i] + 2, y + 0.5, xs[i + 1] - xs[i] - 4, rh - 1.5, { size: fs, align: P.align === 'auto' ? (i === 0 ? 'left' : 'center') : P.align }));
      }
    },
  };

  TYPES.inventory = {
    name: 'Inventory Slots', cat: 'Lists', icon: '▣', w: 300, h: 130,
    desc: 'Slot-based inventory where each item fills a box, with optional usage dots per slot. Gap-after splits the grid into regions (paws/body vs. pack).',
    d: { rows: 2, cols: 5, labels: 'Main Paw, Body, Pack, Pack, Pack, Off Paw, Body, Pack, Pack, Pack', gapAfter: '2', usage: 3, shape: 'rounded', numbered: false, fontSize: 7.5, gap: 4 },
    props: [num('rows', 'Rows', 1, 20), num('cols', 'Columns', 1, 20), txt('labels', 'Slot labels (comma list, row by row)'), txt('gapAfter', 'Extra gap after columns (e.g. 2)'),
      num('usage', 'Usage dots per slot', 0, 8), sel('shape', 'Slot shape', ['square', 'rounded', 'clipped']), bool('numbered', 'Number the slots'), num('fontSize', 'Fill size', 4, 20, 0.5), num('gap', 'Gap', 0, 30, 0.5)],
    build(el, B) {
      const P = el.props, rows = Math.max(1, P.rows), cols = Math.max(1, P.cols), gap = P.gap;
      const labels = SS.csv(P.labels), extra = SS.csv(P.gapAfter).map((x) => +x).filter((x) => x > 0 && x < cols);
      const eg = gap * 3;
      const cw = (el.w - gap * (cols - 1) - eg * extra.length) / cols, rh = (el.h - gap * (rows - 1)) / rows;
      const ls = B.T.labelSize * 0.9, lh = ls * 1.6;
      const us = Math.min(7, rh * 0.12, cw / (P.usage * 1.6 + 1));
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = c * (cw + gap) + extra.filter((e) => c >= e).length * eg, y = r * (rh + gap);
        B.shape(P.shape, x, y, cw, rh, { r: Math.max(3, B.T.radius * 1.5) });
        const lab = (P.numbered ? i + 1 + (labels[i] ? '  ' : '') : '') + (labels[i] || '');
        if (lab) B.label(lab, x + 4, y + 2, cw - 8, lh, { size: ls, color: muted(B) });
        const top = y + (lab ? lh : 3), bot = y + rh - (P.usage ? us + 6 : 3);
        B.field(`s${i}`, 'multi', x + 4, top, cw - 8, Math.max(6, bot - top), { size: P.fontSize, lineH: P.fontSize * 1.2, firstBase: P.fontSize * 0.95 });
        for (let u = 0; u < P.usage; u++) B.check(`s${i}_u${u}`, x + cw - 4 - (P.usage - u) * us * 1.5 + us * 0.5, y + rh - us - 4, us, us, { shape: 'circle', mark: 'fill' });
      }
    },
  };

  TYPES.hitLocations = {
    name: 'Hit Locations', cat: 'Lists', icon: 'HL', w: 200, h: 240,
    desc: 'Paper-doll body diagram with armor/HP per location (BRP-style locations, mech sections, vehicle facings).',
    d: { parts: 'Head\nLeft Arm\nChest\nRight Arm\nLeft Leg\nRight Leg', fields: 'AP, HP', fontSize: 0 },
    props: [area('parts', 'Locations (up to 6: head, left, center, right, lower-left, lower-right)'), txt('fields', 'Values per location (comma list)'), num('fontSize', 'Fill size (0=auto)', 0, 30, 0.5)],
    build(el, B) {
      const P = el.props, parts = SS.lines(P.parts).slice(0, 6), fl = SS.csv(P.fields);
      const w = el.w, h = el.h;
      const R = [[0.33, 0, 0.34, 0.2], [0, 0.22, 0.29, 0.34], [0.32, 0.22, 0.36, 0.38], [0.71, 0.22, 0.29, 0.34], [0.32, 0.63, 0.17, 0.37], [0.51, 0.63, 0.17, 0.37]];
      const lh = B.T.labelSize * 1.6;
      parts.forEach((p, i) => {
        const [rx, ry, rw, rhh] = R[i];
        const x = rx * w, y = ry * h, bw = rw * w, bh = rhh * h;
        B.rect(x, y, bw, bh, { r: i === 0 ? Math.min(bw, bh) * 0.45 : Math.max(4, B.T.radius * 2) });
        B.label(p, x + 2, y + 2, bw - 4, lh, { align: 'center' });
        const n = Math.max(1, fl.length);
        const fh = (bh - lh - 4) / n;
        fl.forEach((f, j) => {
          const fy = y + lh + 2 + j * fh;
          const fw = Math.min(bw * 0.5, 30);
          B.label(f, x + 3, fy, bw - fw - 8, fh, { size: B.T.labelSize * 0.85, color: muted(B) });
          B.rect(x + bw - fw - 3, fy + fh * 0.1, fw, fh * 0.8, { r: 1.5, lw: B.lw * 0.8 });
          B.field(`l${i}_${j}`, 'text', x + bw - fw - 2, fy + fh * 0.1 + 0.5, fw - 2, fh * 0.8 - 1, { size: P.fontSize || Math.min(fh * 0.5, 12), align: 'center' });
        });
      });
    },
  };

  /* Common props added to every element type */
  SS.COMMON_PROPS = [
    { k: 'name', label: 'Field name (for PDF forms)', type: 'text', help: 'Prefix for this element’s fillable field names, e.g. "str". Leave blank for automatic.' },
    { k: 'tone', label: 'Color', type: 'select', options: ['ink', 'accent', 'muted'] },
    { k: 'lw', label: 'Line weight (0 = theme)', type: 'number', min: 0, max: 10, step: 0.1 },
  ];
  SS.CATEGORIES = [['Layout', 'Layout & Art'], ['Fields', 'Text Fields'], ['Stats', 'Stats & Scores'], ['Tracks', 'Tracks & Resources'], ['Lists', 'Lists & Tables']];
})();
