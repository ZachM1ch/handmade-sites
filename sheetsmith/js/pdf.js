/* PDF export (flat and AcroForm-fillable) using the vendored pdf-lib. */
(function () {
  'use strict';
  const SS = window.SS;
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');

  function ensurePdfLib() {
    if (window.PDFLib) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = BASE + 'vendor/pdf-lib.min.js';
      s.onload = () => res();
      s.onerror = () => rej(new Error('Could not load js/vendor/pdf-lib.min.js'));
      document.head.appendChild(s);
    });
  }

  function dataUrlBytes(url) {
    const b64 = url.split(',')[1] || '';
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  const safeName = (s) => String(s || '').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');

  /* mode: 'filled' | 'blank' | 'fillable' */
  SS.exportPDF = async function (doc, mode) {
    await ensurePdfLib();
    const L = window.PDFLib;
    const { PDFDocument, StandardFonts, rgb, TextAlignment, PDFName, PDFHexString, LineCapStyle } = L;
    const T = Object.assign({}, SS.DEFAULT_THEME, doc.theme || {});
    const pdf = await PDFDocument.create();
    pdf.setTitle(doc.name || 'Character Sheet');
    pdf.setCreator('Sheetsmith');
    pdf.setProducer('Sheetsmith + pdf-lib');
    const FONT_IDS = { sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold], serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold], mono: [StandardFonts.Courier, StandardFonts.CourierBold] };
    const fonts = {};
    const font = async (fam, bold) => {
      const key = (FONT_IDS[fam] ? fam : 'sans') + (bold ? 'B' : '');
      if (!fonts[key]) fonts[key] = await pdf.embedFont(FONT_IDS[FONT_IDS[fam] ? fam : 'sans'][bold ? 1 : 0]);
      return fonts[key];
    };
    const col = (hex) => rgb(...SS.hexToRgb(hex));
    const fillable = mode === 'fillable';
    const blank = mode === 'blank';
    const form = fillable ? pdf.getForm() : null;
    const used = new Set();
    const uniq = (n) => { let s = n, i = 2; while (used.has(s)) s = n + '_' + i++; used.add(s); return s; };
    const images = {};
    const calcs = [];
    const fieldFont = await font(T.font, false);

    const drawPath = (page, d, ox, oy, o) => {
      const opts = { x: ox, y: oy };
      if (o.fill) opts.color = col(o.fill);
      if (o.stroke) { opts.borderColor = col(o.stroke); opts.borderWidth = o.lw || 1; }
      else opts.borderWidth = 0;
      if (o.dash) opts.borderDashArray = o.dash;
      if (o.cap === 'round') opts.borderLineCap = LineCapStyle.Round;
      page.drawSvgPath(d, opts);
    };
    const markOps = (mark, color, dx, dy) => {
      const o = { x: dx, y: dy };
      if (mark.fill) { o.color = color; o.borderWidth = 0; }
      else { o.borderColor = color; o.borderWidth = mark.lw || 1; o.borderLineCap = LineCapStyle.Round; }
      return L.drawSvgPath(mark.d, o);
    };

    for (let pi = 0; pi < doc.pages.length; pi++) {
      const pg = doc.pages[pi];
      const page = pdf.addPage([pg.w, pg.h]);
      if (T.paper && T.paper.toLowerCase() !== '#ffffff') page.drawRectangle({ x: 0, y: 0, width: pg.w, height: pg.h, color: col(T.paper) });
      for (let ei = 0; ei < pg.elements.length; ei++) {
        const el = pg.elements[ei];
        const prims = SS.build(el, T);
        const ox = el.x, oy = pg.h - el.y;
        const prefix = safeName(el.props && el.props.name) || `${el.type}_p${pi + 1}_${ei + 1}`;
        const names = {};
        const radios = {};
        const fname = (k) => (names[k] = names[k] || uniq(prefix + '_' + safeName(k)));
        for (const p of prims) {
          if (p.t === 'path') {
            if (p.stroke || p.fill) drawPath(page, p.d, ox, oy, p);
          } else if (p.t === 'text') {
            page.drawText(p.text, { x: ox + p.x, y: oy - p.y, size: p.size, font: await font(p.family, p.bold), color: col(p.color) });
          } else if (p.t === 'image') {
            try {
              if (!images[p.src]) images[p.src] = /^data:image\/jpe?g/i.test(p.src) ? await pdf.embedJpg(dataUrlBytes(p.src)) : await pdf.embedPng(dataUrlBytes(p.src));
              page.drawImage(images[p.src], { x: ox + p.x, y: oy - p.y - p.h, width: p.w, height: p.h });
            } catch (e) { console.warn('Image skipped', e); }
          } else if (p.t === 'field') {
            const val = blank ? (p.kind === 'check' || p.kind === 'radio' ? false : p.kind === 'calc' ? '' : (p.defaultValue ?? '')) : SS.fieldValue(el, p);
            if (!fillable) {
              if (p.kind === 'check' || p.kind === 'radio') {
                if (val && p.mark) drawPath(page, p.mark.d, ox, oy, p.mark.fill ? { fill: p.markColor } : { stroke: p.markColor, lw: p.mark.lw, cap: 'round' });
              } else if (val !== '') {
                const f = await font(p.family, false);
                if (p.kind === 'multi') {
                  const lines = SS.wrap(val, p.size, p.w - 2, p.family);
                  lines.forEach((ln, i) => {
                    const by = p.y + p.firstBase + i * p.lineH;
                    if (by > p.y + p.h + 1 || !ln) return;
                    page.drawText(ln, { x: ox + p.x + 1, y: oy - by, size: p.size, font: f, color: col(p.color) });
                  });
                } else {
                  let s = SS.sanitize(val), size = p.size;
                  const tw = SS.measure(s, size, p.family);
                  if (tw > p.w - 2) size = Math.max(3, (size * (p.w - 2)) / tw);
                  const w2 = SS.measure(s, size, p.family);
                  const tx = p.align === 'center' ? p.x + (p.w - w2) / 2 : p.align === 'right' ? p.x + p.w - w2 - 1 : p.x + 1;
                  page.drawText(s, { x: ox + tx, y: oy - (p.y + p.h / 2 + size * 0.35), size, font: f, color: col(p.color) });
                }
              }
              continue;
            }
            /* ---- fillable form fields ---- */
            const rect = p.pdfAlt || p;
            const wx = ox + rect.x, wy = oy - rect.y - rect.h;
            const wopts = { x: wx, y: wy, width: Math.max(1, rect.w), height: Math.max(1, rect.h), borderWidth: 0, borderColor: undefined, backgroundColor: undefined };
            if (p.kind === 'check') {
              const cb = form.createCheckBox(fname(p.k));
              cb.addToPage(page, wopts);
              const mark = (p.pdfAlt && p.pdfAlt.mark) || p.mark;
              const ops = markOps(mark, col(p.markColor || T.ink), -rect.x, rect.y + rect.h);
              cb.updateAppearances(() => ({ normal: { on: ops, off: [] } }));
              if (val) cb.check();
            } else if (p.kind === 'radio') {
              const gname = p.group;
              if (!radios[gname]) radios[gname] = { rg: form.createRadioGroup(fname(gname)), opts: [], sel: null, seen: new Set() };
              const R = radios[gname];
              let ov = SS.sanitize(p.value || 'opt').replace(/[()\\]/g, '') || 'opt';
              while (R.seen.has(ov)) ov += '_';
              R.seen.add(ov);
              R.rg.addOptionToPage(ov, page, wopts);
              R.opts.push({ x: wx, y: wy, ops: markOps(p.mark, col(p.markColor || T.ink), -rect.x, rect.y + rect.h) });
              if (val) R.sel = ov;
            } else if (p.kind === 'choice') {
              const dd = form.createDropdown(fname(p.k));
              const opts = (p.options || []).map(SS.sanitize).filter(Boolean);
              const v = SS.sanitize(val);
              if (v && !opts.includes(v)) opts.unshift(v);
              if (opts.length) dd.addOptions(opts);
              dd.enableEditing();
              if (v) dd.select(v);
              dd.addToPage(page, Object.assign({ font: fieldFont, textColor: col(p.color) }, wopts));
              dd.setFontSize(p.size);
              dd.updateAppearances(fieldFont);
            } else {
              const tf = form.createTextField(fname(p.k));
              if (p.kind === 'multi') tf.enableMultiline();
              tf.setText(SS.sanitize(val));
              tf.addToPage(page, Object.assign({ font: fieldFont, textColor: col(p.color) }, wopts));
              tf.setFontSize(p.size);
              if (p.align === 'center') tf.setAlignment(TextAlignment.Center);
              else if (p.align === 'right') tf.setAlignment(TextAlignment.Right);
              if (p.kind === 'calc') { tf.enableReadOnly(); calcs.push({ tf, src: () => names[p.src], fn: p.fn }); }
              if (p.kind === 'multi') {
                // Initial appearance laid out on the same baselines as print/screen (ruled lines).
                const lines = SS.wrap(SS.sanitize(val), p.size, p.w - 2, T.font).map((ln) => fieldFont.encodeText(ln));
                const maxLines = Math.max(0, Math.floor((p.h - p.firstBase) / p.lineH) + 1);
                const ops = [L.beginMarkedContent('Tx'), L.pushGraphicsState(),
                  ...(lines.length ? L.drawLinesOfText(lines.slice(0, maxLines), { color: col(p.color), font: fieldFont.name, size: p.size, lineHeight: p.lineH, x: 1, y: p.h - p.firstBase, rotate: L.degrees(0), xSkew: L.degrees(0), ySkew: L.degrees(0) }) : []),
                  L.popGraphicsState(), L.endMarkedContent()];
                tf.updateAppearances(fieldFont, () => ops);
              } else tf.updateAppearances(fieldFont);
            }
          }
        }
        for (const g of Object.values(radios)) {
          g.rg.updateAppearances((rg, widget) => {
            const r = widget.getRectangle();
            const hit = g.opts.find((o) => Math.abs(o.x - r.x) < 0.01 && Math.abs(o.y - r.y) < 0.01);
            return { normal: { on: hit ? hit.ops : [], off: [] } };
          });
          if (g.sel) g.rg.select(g.sel);
        }
      }
    }

    if (fillable && calcs.length) {
      const ctx = pdf.context;
      const order = [];
      for (const c of calcs) {
        const src = c.src();
        if (!src || !SS.CALC[c.fn]) continue;
        const action = ctx.obj({ Type: 'Action', S: 'JavaScript', JS: PDFHexString.fromText(SS.CALC[c.fn].js(src)) });
        c.tf.acroField.dict.set(PDFName.of('AA'), ctx.obj({ C: ctx.register(action) }));
        order.push(c.tf.ref);
      }
      if (order.length) form.acroForm.dict.set(PDFName.of('CO'), ctx.obj(order));
    }
    if (fillable) {
      // Default resources so viewers can regenerate field appearances with the right fonts.
      const ctx = pdf.context;
      const helv = await font('sans', false);
      const fontDict = {};
      Object.values(fonts).forEach((f) => (fontDict[f.name] = f.ref));
      form.acroForm.dict.set(PDFName.of('DR'), ctx.obj({ Font: ctx.obj(fontDict) }));
      form.acroForm.dict.set(PDFName.of('DA'), L.PDFString.of('/' + helv.name + ' 0 Tf 0 g'));
    }
    return pdf.save({ updateFieldAppearances: false });
  };

  SS.download = function (data, filename, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
})();
