/* Sheetsmith core: utilities, font metrics, geometry, and the primitive builder.
   Every element type turns its settings into a list of primitives (paths, text,
   images, fields). The on-screen renderer and the PDF exporter both draw from the
   same list, so what you see while designing is what prints. Units are PostScript
   points (72 per inch), origin top-left of the element. */
(function () {
  'use strict';
  const SS = (window.SS = window.SS || {});

  /* ---------------- utils ---------------- */
  SS.uid = () => Math.random().toString(36).slice(2, 10);
  SS.clone = (o) => JSON.parse(JSON.stringify(o));
  SS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  SS.round = (n, p = 2) => Math.round(n * 10 ** p) / 10 ** p;
  SS.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  SS.lines = (s) => String(s ?? '').split('\n').map((x) => x.trim()).filter((x) => x.length);
  SS.csv = (s) => String(s ?? '').split(',').map((x) => x.trim()).filter((x) => x.length);
  /* "Name*3" → {label:'Name', weight:3} */
  SS.weighted = (s) => {
    const m = /^(.*?)\*\s*(\d+(?:\.\d+)?)$/.exec(s.trim());
    return m ? { label: m[1].trim(), weight: Math.max(0.1, +m[2]) } : { label: s.trim(), weight: 1 };
  };
  SS.hexToRgb = (hex) => {
    let h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  SS.mix = (a, b, t) => {
    const A = SS.hexToRgb(a), B = SS.hexToRgb(b);
    return '#' + A.map((v, i) => Math.round((v * (1 - t) + B[i] * t) * 255).toString(16).padStart(2, '0')).join('');
  };

  /* ---------------- font metrics ---------------- */
  const RAW = SS.METRICS_RAW;
  const CHAR_IX = {};
  [...RAW.chars].forEach((ch, i) => (CHAR_IX[ch] = i));
  SS.FONT_STACK = {
    sans: "Helvetica, Arial, 'Liberation Sans', 'Nimbus Sans', sans-serif",
    serif: "'Times New Roman', Times, 'Liberation Serif', 'Nimbus Roman', serif",
    mono: "'Courier New', Courier, 'Liberation Mono', 'Nimbus Mono PS', monospace",
  };
  /* Map text to what the PDF standard fonts can encode (WinAnsi). */
  const SUBS = { '−': '-', '‐': '-', '‑': '-', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', '●': '•', '○': 'o', '☐': '[ ]', '☑': '[x]', '→': '->', '←': '<-', '½': '½', '⅓': '1/3', '⅕': '1/5' };
  SS.sanitize = (str) => {
    let out = '';
    for (const ch of String(str ?? '')) {
      if (ch === '\n') { out += ch; continue; }
      if (ch === '\t') { out += '  '; continue; }
      if (CHAR_IX[ch] !== undefined) { out += ch; continue; }
      if (SUBS[ch]) { out += SUBS[ch]; continue; }
      const base = ch.normalize('NFKD').replace(/[̀-ͯ]/g, '');
      out += [...base].every((c) => CHAR_IX[c] !== undefined) && base ? base : '?';
    }
    return out;
  };
  SS.measure = (str, size, family = 'sans', bold = false) => {
    const arr = RAW[family + (bold ? 'B' : '')] || RAW.sans;
    let w = 0;
    for (const ch of SS.sanitize(str)) {
      const i = CHAR_IX[ch];
      w += i === undefined ? arr[CHAR_IX['?']] : arr[i];
    }
    return (w * size) / 1000;
  };
  SS.wrap = (text, size, width, family = 'sans', bold = false) => {
    const out = [];
    const paras = SS.sanitize(text).split('\n');
    for (const p of paras) {
      if (!p.trim()) { out.push(''); continue; }
      const words = p.split(/ +/);
      let line = '';
      for (let w of words) {
        const cand = line ? line + ' ' + w : w;
        if (SS.measure(cand, size, family, bold) <= width || !line) {
          if (!line && SS.measure(w, size, family, bold) > width) {
            // hard-break a long word
            let chunk = '';
            for (const ch of w) {
              if (SS.measure(chunk + ch, size, family, bold) > width && chunk) { out.push(chunk); chunk = ''; }
              chunk += ch;
            }
            line = chunk;
          } else line = cand;
        } else { out.push(line); line = w; }
      }
      out.push(line);
    }
    return out;
  };

  /* ---------------- geometry (SVG path strings, y-down) ---------------- */
  const f = (n) => +(+n).toFixed(2);
  const K = 0.5523;
  const G = (SS.G = {});
  G.rect = (x, y, w, h, r = 0) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (!r) return `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
    const k = r * K;
    return `M${f(x + r)} ${f(y)}H${f(x + w - r)}C${f(x + w - r + k)} ${f(y)} ${f(x + w)} ${f(y + r - k)} ${f(x + w)} ${f(y + r)}` +
      `V${f(y + h - r)}C${f(x + w)} ${f(y + h - r + k)} ${f(x + w - r + k)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}` +
      `H${f(x + r)}C${f(x + r - k)} ${f(y + h)} ${f(x)} ${f(y + h - r + k)} ${f(x)} ${f(y + h - r)}` +
      `V${f(y + r)}C${f(x)} ${f(y + r - k)} ${f(x + r - k)} ${f(y)} ${f(x + r)} ${f(y)}Z`;
  };
  G.ellipse = (cx, cy, rx, ry = rx) => {
    const kx = rx * K, ky = ry * K;
    return `M${f(cx - rx)} ${f(cy)}C${f(cx - rx)} ${f(cy - ky)} ${f(cx - kx)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)}` +
      `C${f(cx + kx)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - ky)} ${f(cx + rx)} ${f(cy)}` +
      `C${f(cx + rx)} ${f(cy + ky)} ${f(cx + kx)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)}` +
      `C${f(cx - kx)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + ky)} ${f(cx - rx)} ${f(cy)}Z`;
  };
  G.poly = (pts, closed = true) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + (closed ? 'Z' : '');
  G.line = (x1, y1, x2, y2) => `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
  G.wedge = (cx, cy, r, a0, a1) => {
    const pts = [[cx, cy]];
    const steps = Math.max(2, Math.ceil(((a1 - a0) * 180) / Math.PI / 6));
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return G.poly(pts);
  };
  G.SHAPES = ['square', 'rounded', 'circle', 'diamond', 'hexagon', 'octagon', 'shield', 'heart', 'triangle', 'pentagon', 'kite', 'clipped', 'star'];
  G.shape = (name, x, y, w, h, r = 3) => {
    const cx = x + w / 2, cy = y + h / 2;
    switch (name) {
      case 'rounded': return G.rect(x, y, w, h, Math.max(r, Math.min(w, h) * 0.18));
      case 'circle': return G.ellipse(cx, cy, w / 2, h / 2);
      case 'diamond': return G.poly([[cx, y], [x + w, cy], [cx, y + h], [x, cy]]);
      case 'hexagon': return G.poly([[x + w * 0.25, y], [x + w * 0.75, y], [x + w, cy], [x + w * 0.75, y + h], [x + w * 0.25, y + h], [x, cy]]);
      case 'octagon': { const c = Math.min(w, h) * 0.29; return G.poly([[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]); }
      case 'clipped': { const c = Math.min(w, h) * 0.16; return G.poly([[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]); }
      case 'triangle': return G.poly([[cx, y], [x + w, y + h], [x, y + h]]);
      case 'pentagon': return G.poly([[cx, y], [x + w, y + h * 0.38], [x + w * 0.81, y + h], [x + w * 0.19, y + h], [x, y + h * 0.38]]);
      case 'kite': return G.poly([[cx, y], [x + w, y + h * 0.6], [cx, y + h], [x, y + h * 0.6]]);
      case 'shield':
        return `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h * 0.42)}C${f(x + w)} ${f(y + h * 0.78)} ${f(x + w * 0.62)} ${f(y + h * 0.9)} ${f(cx)} ${f(y + h)}` +
          `C${f(x + w * 0.38)} ${f(y + h * 0.9)} ${f(x)} ${f(y + h * 0.78)} ${f(x)} ${f(y + h * 0.42)}Z`;
      case 'heart':
        return `M${f(cx)} ${f(y + h)}C${f(x + w * 0.2)} ${f(y + h * 0.72)} ${f(x)} ${f(y + h * 0.5)} ${f(x)} ${f(y + h * 0.28)}` +
          `C${f(x)} ${f(y + h * 0.06)} ${f(x + w * 0.2)} ${f(y)} ${f(x + w * 0.28)} ${f(y)}C${f(x + w * 0.4)} ${f(y)} ${f(cx)} ${f(y + h * 0.1)} ${f(cx)} ${f(y + h * 0.2)}` +
          `C${f(cx)} ${f(y + h * 0.1)} ${f(x + w * 0.6)} ${f(y)} ${f(x + w * 0.72)} ${f(y)}C${f(x + w * 0.8)} ${f(y)} ${f(x + w)} ${f(y + h * 0.06)} ${f(x + w)} ${f(y + h * 0.28)}` +
          `C${f(x + w)} ${f(y + h * 0.5)} ${f(x + w * 0.8)} ${f(y + h * 0.72)} ${f(cx)} ${f(y + h)}Z`;
      case 'star': {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.45 : 1;
          pts.push([cx + (w / 2) * rr * Math.cos(a), cy + 0.05 * h + (h / 2) * rr * Math.sin(a)]);
        }
        return G.poly(pts);
      }
      case 'square': default: return G.rect(x, y, w, h, 0);
    }
  };
  /* Inner "safe" text box for a shape, as fractions [x,y,w,h]. */
  G.inner = (name) => ({ shield: [0.12, 0.08, 0.76, 0.62], heart: [0.2, 0.18, 0.6, 0.5], triangle: [0.28, 0.42, 0.44, 0.5], diamond: [0.22, 0.25, 0.56, 0.5], kite: [0.22, 0.2, 0.56, 0.5], pentagon: [0.18, 0.25, 0.64, 0.6], star: [0.3, 0.32, 0.4, 0.4], circle: [0.15, 0.15, 0.7, 0.7], hexagon: [0.15, 0.1, 0.7, 0.8], octagon: [0.1, 0.1, 0.8, 0.8] }[name] || [0.06, 0.06, 0.88, 0.88]);
  G.DIE_SHAPE = { d4: 'triangle', d6: 'square', d8: 'diamond', d10: 'kite', d12: 'pentagon', d20: 'hexagon', d100: 'circle', d2: 'circle' };

  /* Mark drawn inside a checkbox when it is ticked. */
  G.mark = (style, shape, x, y, w, h, lw) => {
    const s = Math.min(w, h);
    const cx = x + w / 2, cy = y + h / 2;
    switch (style) {
      case 'check': return { d: G.poly([[x + w * 0.2, y + h * 0.52], [x + w * 0.42, y + h * 0.76], [x + w * 0.82, y + h * 0.24]], false), fill: false, lw: Math.max(0.8, s * 0.12) };
      case 'cross': return { d: G.line(x + w * 0.2, y + h * 0.2, x + w * 0.8, y + h * 0.8) + G.line(x + w * 0.8, y + h * 0.2, x + w * 0.2, y + h * 0.8), fill: false, lw: Math.max(0.7, s * 0.1) };
      case 'slash': return { d: G.line(x + w * 0.82, y + h * 0.12, x + w * 0.18, y + h * 0.88), fill: false, lw: Math.max(0.8, s * 0.12) };
      case 'dot': return { d: G.ellipse(cx, cy, s * 0.22, s * 0.22), fill: true };
      case 'circle': return { d: G.ellipse(cx, cy, w * 0.46, h * 0.46), fill: false, lw: Math.max(0.7, s * 0.08) };
      case 'fill': default: {
        const i = Math.max(lw * 0.9, s * 0.14);
        if (shape === 'wedge') return null; // caller supplies the wedge itself
        return { d: G.shape(shape || 'square', x + i, y + i, w - 2 * i, h - 2 * i, 1), fill: true };
      }
    }
  };

  /* ---------------- calculated fields ---------------- */
  SS.CALC = {
    mod5e: { label: 'Ability modifier', fn: (v) => (v === '' || isNaN(+v) ? '' : (Math.floor((+v - 10) / 2) >= 0 ? '+' : '') + Math.floor((+v - 10) / 2)),
      js: (src) => `var s=this.getField(${JSON.stringify(src)}).valueAsString;var v=Number(s);event.value=(s===''||isNaN(v))?'':((Math.floor((v-10)/2)>=0?'+':'')+Math.floor((v-10)/2));` },
    half: { label: 'Half', fn: (v) => (v === '' || isNaN(+v) ? '' : String(Math.floor(+v / 2))),
      js: (src) => `var s=this.getField(${JSON.stringify(src)}).valueAsString;var v=Number(s);event.value=(s===''||isNaN(v))?'':String(Math.floor(v/2));` },
    fifth: { label: 'Fifth', fn: (v) => (v === '' || isNaN(+v) ? '' : String(Math.floor(+v / 5))),
      js: (src) => `var s=this.getField(${JSON.stringify(src)}).valueAsString;var v=Number(s);event.value=(s===''||isNaN(v))?'':String(Math.floor(v/5));` },
  };

  /* ---------------- theme ---------------- */
  SS.DEFAULT_THEME = {
    font: 'sans', ink: '#1f1d1a', accent: '#8a2a1f', tint: '#f1ece2', paper: '#ffffff', fieldInk: '#1c3466',
    lw: 1, labelSize: 6.5, labelCase: 'upper', labelBold: true, labelTone: 'ink', radius: 3,
  };

  /* ---------------- primitive builder ---------------- */
  SS.makeBuilder = function (el, theme) {
    const T = Object.assign({}, SS.DEFAULT_THEME, theme || {});
    const P = el.props || {};
    const tone = P.tone === 'accent' ? T.accent : P.tone === 'muted' ? SS.mix(T.ink, T.paper, 0.45) : T.ink;
    const out = [];
    const B = {
      out, T, P, el, w: el.w, h: el.h, ink: tone, fam: T.font, paper: T.paper,
      lw: P.lw > 0 ? +P.lw : T.lw,
      labelColor: T.labelTone === 'accent' ? T.accent : tone,
      path(d, o = {}) {
        out.push({ t: 'path', d, stroke: o.stroke === undefined ? tone : o.stroke, fill: o.fill || null, lw: o.lw ?? B.lw, dash: o.dash || null, cap: o.cap || null });
      },
      rect(x, y, w, h, o = {}) { B.path(G.rect(x, y, w, h, o.r || 0), o); },
      line(x1, y1, x2, y2, o = {}) { B.path(G.line(x1, y1, x2, y2), o); },
      shape(name, x, y, w, h, o = {}) { B.path(G.shape(name, x, y, w, h, o.r ?? T.radius), o); },
      /* Box text with alignment, wrapping, shrink-to-fit. Returns used height. */
      text(str, x, y, w, h, o = {}) {
        let size = o.size || 8;
        const fam = o.family || B.fam, bold = !!o.bold;
        let s = String(str ?? '');
        if (o.upper) s = s.toUpperCase();
        let lines;
        if (o.wrap) {
          lines = SS.wrap(s, size, w, fam, bold);
        } else {
          lines = SS.sanitize(s).split('\n');
          if (o.fit !== false) {
            const widest = Math.max(...lines.map((l) => SS.measure(l, size, fam, bold)), 0.01);
            if (widest > w) size = Math.max(3, (size * w) / widest);
          }
        }
        const lh = (o.lh || 1.2) * size;
        if (o.fit !== false && !o.wrap && lines.length * lh > h && h > 0) size = Math.max(3, size * (h / (lines.length * lh)));
        const LH = (o.lh || 1.2) * size;
        const total = lines.length * LH;
        let top = y;
        if (o.valign === 'middle') top = y + (h - total) / 2;
        else if (o.valign === 'bottom') top = y + h - total;
        lines.forEach((ln, i) => {
          const tw = SS.measure(ln, size, fam, bold);
          let tx = x;
          if (o.align === 'center') tx = x + (w - tw) / 2;
          else if (o.align === 'right') tx = x + w - tw;
          const base = top + i * LH + LH / 2 + size * 0.35;
          if (ln) out.push({ t: 'text', x: tx, y: base, text: ln, size, family: fam, bold, color: o.color || tone, italic: !!o.italic });
        });
        return total;
      },
      label(str, x, y, w, h, o = {}) {
        if (!str) return;
        return B.text(str, x, y, w, h, Object.assign({ size: T.labelSize, bold: T.labelBold, upper: T.labelCase === 'upper', color: B.labelColor, valign: 'middle', align: 'left' }, o));
      },
      field(k, kind, x, y, w, h, o = {}) {
        out.push(Object.assign({ t: 'field', kind, k, x, y, w, h, size: o.size || Math.max(5, Math.min(12, h * 0.62)), align: o.align || 'left', family: o.family || B.fam, color: T.fieldInk }, o));
      },
      /* checkbox/bubble: outline + toggleable field */
      check(k, x, y, w, h, o = {}) {
        const shape = o.shape || 'square';
        if (o.outline !== false) B.shape(shape, x, y, w, h, { r: Math.min(w, h) * 0.2, lw: o.lw ?? Math.min(B.lw, Math.max(0.5, Math.min(w, h) * 0.09)), fill: o.bg || null });
        const mk = G.mark(o.mark || 'fill', shape, x, y, w, h, B.lw);
        out.push({ t: 'field', kind: o.group ? 'radio' : 'check', k, group: o.group, value: o.value, x, y, w, h, mark: mk, markColor: o.markColor || tone, def: !!o.def });
      },
      image(src, x, y, w, h, o = {}) { out.push({ t: 'image', src, x, y, w, h }); },
    };
    return B;
  };

  /* Label placement helper: reserves space for a label and returns the remaining box. */
  SS.placeLabel = function (B, label, pos, x, y, w, h, o = {}) {
    const ls = B.T.labelSize;
    const lh = ls * 1.6;
    if (!label || pos === 'none' || pos === 'placeholder') return { x, y, w, h };
    switch (pos) {
      case 'above': B.label(label, x, y, w, lh, { align: o.align || 'left' }); return { x, y: y + lh, w, h: h - lh };
      case 'below': B.label(label, x, y + h - lh, w, lh, { align: o.align || 'left' }); return { x, y, w, h: h - lh };
      case 'left': {
        const lw = o.labelWidth || Math.min(w * 0.45, SS.measure(B.T.labelCase === 'upper' ? label.toUpperCase() : label, ls, B.fam, B.T.labelBold) + 6);
        B.label(label, x, y, lw - 4, h, { align: 'left' });
        return { x: x + lw, y, w: w - lw, h };
      }
      case 'right': {
        const lw = o.labelWidth || Math.min(w * 0.45, SS.measure(B.T.labelCase === 'upper' ? label.toUpperCase() : label, ls, B.fam, B.T.labelBold) + 6);
        B.label(label, x + w - lw + 4, y, lw - 4, h, { align: 'left' });
        return { x, y, w: w - lw, h };
      }
      case 'inside': default: return { x, y, w, h, inside: true, lh };
    }
  };

  SS.build = function (el, theme) {
    const def = SS.TYPES[el.type];
    const B = SS.makeBuilder(el, theme);
    if (!def) { B.rect(0, 0, el.w, el.h, { dash: [3, 2] }); B.text('Unknown: ' + el.type, 0, 0, el.w, el.h, { align: 'center', valign: 'middle' }); return B.out; }
    try { def.build(el, B); } catch (e) {
      console.error(e);
      B.out.length = 0;
      B.rect(0, 0, el.w, el.h, { dash: [3, 2], stroke: '#c00' });
      B.text('Render error', 0, 0, el.w, el.h, { align: 'center', valign: 'middle', color: '#c00' });
    }
    return B.out;
  };
})();
