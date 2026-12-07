/* Sheetsmith editor: state, canvas interactions, inspector, pages, files. */
(function () {
  'use strict';
  const SS = window.SS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STORE_KEY = 'sheetsmith.autosave.v1';

  const S = (SS.state = {
    doc: null, pageIx: 0, sel: [], zoom: 1, preview: false, units: 'in',
    hist: [], hix: -1, clip: null, resizeMode: 'stretch',
  });
  const page = () => S.doc.pages[S.pageIx];
  const byId = (id) => page().elements.find((e) => e.id === id);
  const selected = () => S.sel.map(byId).filter(Boolean);

  /* ---------------- units ---------------- */
  const U = { pt: 1, in: 72, mm: 72 / 25.4 };
  const toU = (pt) => SS.round(pt / U[S.units], S.units === 'pt' ? 1 : S.units === 'mm' ? 1 : 3);
  const fromU = (v) => +v * U[S.units];

  /* ---------------- history & autosave ---------------- */
  let saveTimer = null;
  function commit() {
    const snap = JSON.stringify(S.doc);
    if (S.hist[S.hix] === snap) return;
    S.hist = S.hist.slice(0, S.hix + 1);
    S.hist.push(snap);
    if (S.hist.length > 120) S.hist.shift();
    S.hix = S.hist.length - 1;
    autosave();
    updateUndoButtons();
  }
  function autosave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(S.doc)); } catch (e) { /* storage full or unavailable */ }
    }, 400);
  }
  function restore(ix) {
    if (ix < 0 || ix >= S.hist.length) return;
    S.hix = ix;
    S.doc = JSON.parse(S.hist[ix]);
    S.pageIx = Math.min(S.pageIx, S.doc.pages.length - 1);
    S.sel = S.sel.filter((id) => byId(id));
    renderAll(); autosave(); updateUndoButtons();
  }
  const undo = () => restore(S.hix - 1);
  const redo = () => restore(S.hix + 1);
  function updateUndoButtons() {
    $('#btnUndo').disabled = S.hix <= 0;
    $('#btnRedo').disabled = S.hix >= S.hist.length - 1;
  }

  /* ---------------- toast ---------------- */
  let toastT;
  function toast(msg, ms = 2600) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
  }
  SS.toast = toast;

  /* ---------------- document load ---------------- */
  function normalizeDoc(d) {
    if (!d || d.format !== 'sheetsmith' || !Array.isArray(d.pages)) throw new Error('Not a Sheetsmith .sheet file');
    const base = SS.newDoc(d.name || 'Untitled Sheet');
    d.theme = Object.assign({}, base.theme, d.theme || {});
    d.settings = Object.assign({}, base.settings, d.settings || {});
    if (!d.pages.length) d.pages.push(SS.newPage());
    d.pages.forEach((p) => {
      p.id = p.id || SS.uid(); p.w = +p.w || 612; p.h = +p.h || 792; p.elements = Array.isArray(p.elements) ? p.elements : [];
      p.elements = p.elements.filter((e) => SS.TYPES[e.type]).map((e) => {
        const fresh = SS.newElement(e.type, +e.x || 0, +e.y || 0, e.props || {}, { w: +e.w, h: +e.h });
        fresh.id = e.id || fresh.id; fresh.values = e.values || {}; if (e.locked) fresh.locked = true;
        return fresh;
      });
    });
    return d;
  }
  function loadDoc(d, keepHistory) {
    S.doc = normalizeDoc(d);
    S.pageIx = 0; S.sel = [];
    if (!keepHistory) { S.hist = []; S.hix = -1; }
    $('#docName').value = S.doc.name;
    renderAll(); commit(); fitZoom();
  }

  /* ---------------- rendering ---------------- */
  function renderAll() {
    renderPage(); renderPagebar(); renderInspector();
  }
  function renderPage() {
    const pg = page(), doc = S.doc, st = doc.settings, T = doc.theme;
    const el = $('#page');
    el.style.width = pg.w + 'px'; el.style.height = pg.h + 'px';
    el.style.background = T.paper;
    el.classList.toggle('preview', S.preview);
    el.classList.toggle('hl', !!st.highlightFields && !S.preview);
    const showGrid = st.showGrid && !S.preview;
    const g = Math.max(2, st.grid);
    $('#gridLayer').style.cssText = showGrid
      ? `background-image:linear-gradient(to right, rgba(60,90,160,.13) .5px, transparent .5px),linear-gradient(to bottom, rgba(60,90,160,.13) .5px, transparent .5px);background-size:${g}px ${g}px;`
      : 'display:none';
    const m = st.margin;
    $('#marginGuide').style.cssText = st.guides && !S.preview && m > 0 ? `left:${m}px;top:${m}px;right:${m}px;bottom:${m}px;` : 'display:none';
    const layer = $('#elLayer');
    layer.innerHTML = '';
    pg.elements.forEach((e) => layer.appendChild(SS.renderElement(e, T)));
    applyZoom();
    renderSelection();
  }
  function renderEl(e) {
    const old = $(`#elLayer .el[data-id="${e.id}"]`);
    const n = SS.renderElement(e, S.doc.theme);
    if (old) old.replaceWith(n); else $('#elLayer').appendChild(n);
    renderSelection();
  }
  function applyZoom() {
    const pg = page();
    $('#page').style.transform = `scale(${S.zoom})`;
    $('#pageWrap').style.width = pg.w * S.zoom + 'px';
    $('#pageWrap').style.height = pg.h * S.zoom + 'px';
    $('#zoomLabel').textContent = Math.round(S.zoom * 100) + '%';
    document.documentElement.style.setProperty('--iz', 1 / S.zoom);
  }
  function fitZoom() {
    const st = $('#stage'), pg = page();
    const z = Math.min((st.clientWidth - 48) / pg.w, (st.clientHeight - 48) / pg.h);
    S.zoom = SS.clamp(z || 1, 0.2, 4);
    applyZoom();
  }
  function setZoom(z) { S.zoom = SS.clamp(z, 0.2, 5); applyZoom(); renderSelection(); }

  function renderSelection() {
    const L = $('#selLayer');
    L.innerHTML = '';
    if (S.preview) return;
    const els = selected();
    els.forEach((e) => {
      const b = document.createElement('div');
      b.className = 'selbox' + (e.locked ? ' locked' : '');
      b.style.cssText = `left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;`;
      if (els.length === 1 && !e.locked) {
        b.innerHTML = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((h) => `<div class="handle h-${h}" data-h="${h}"></div>`).join('') +
          `<div class="grip" title="Drag to move">⠿ ${SS.esc(SS.TYPES[e.type].name)}</div>`;
      }
      L.appendChild(b);
    });
    $$('#elLayer .el').forEach((n) => n.classList.toggle('sel', S.sel.includes(n.dataset.id)));
  }

  /* ---------------- pages ---------------- */
  function sizeName(pg) {
    const s = SS.PAGE_SIZES.find((p) => (Math.abs(p.w - pg.w) < 0.6 && Math.abs(p.h - pg.h) < 0.6) || (Math.abs(p.h - pg.w) < 0.6 && Math.abs(p.w - pg.h) < 0.6));
    return s ? s.name.split(' (')[0] + (pg.w > pg.h ? ' ⟷' : '') : `${toU(pg.w)}×${toU(pg.h)} ${S.units}`;
  }
  function renderPagebar() {
    const bar = $('#pageTabs');
    bar.innerHTML = S.doc.pages.map((p, i) => `<button class="ptab${i === S.pageIx ? ' on' : ''}" data-ix="${i}" title="${SS.esc(sizeName(p))}">${SS.esc(p.name || 'Page ' + (i + 1))}<small>${SS.esc(sizeName(p))}</small></button>`).join('');
  }
  function goPage(i) { S.pageIx = SS.clamp(i, 0, S.doc.pages.length - 1); S.sel = []; renderAll(); fitZoom(); }
  function addPage(dup) {
    const cur = page();
    const p = dup ? SS.clone(cur) : SS.newPage(cur.sizeId);
    p.id = SS.uid();
    if (dup) { p.elements.forEach((e) => (e.id = SS.uid())); p.name = (cur.name || 'Page ' + (S.pageIx + 1)) + ' copy'; }
    else { p.w = cur.w; p.h = cur.h; p.sizeId = cur.sizeId; }
    S.doc.pages.splice(S.pageIx + 1, 0, p);
    commit(); goPage(S.pageIx + 1);
  }
  function deletePage() {
    if (S.doc.pages.length < 2) return toast('A sheet needs at least one page');
    S.doc.pages.splice(S.pageIx, 1);
    commit(); goPage(Math.min(S.pageIx, S.doc.pages.length - 1));
    toast('Page deleted — Undo to restore');
  }
  function movePage(d) {
    const i = S.pageIx, j = i + d;
    if (j < 0 || j >= S.doc.pages.length) return;
    const ps = S.doc.pages; [ps[i], ps[j]] = [ps[j], ps[i]];
    S.pageIx = j; commit(); renderPagebar();
  }
  function resizePage(pg, w, h, mode) {
    w = Math.max(36, w); h = Math.max(36, h);
    const sx = w / pg.w, sy = h / pg.h;
    if (mode === 'stretch') pg.elements.forEach((e) => { e.x *= sx; e.y *= sy; e.w *= sx; e.h *= sy; });
    else if (mode === 'fit') {
      const s = Math.min(sx, sy), dx = (w - pg.w * s) / 2, dy = (h - pg.h * s) / 2;
      pg.elements.forEach((e) => { e.x = e.x * s + dx; e.y = e.y * s + dy; e.w *= s; e.h *= s; });
    }
    pg.w = w; pg.h = h;
  }

  /* ---------------- element ops ---------------- */
  function addElement(type, props, size, at) {
    const pg = page();
    let x, y;
    const def = SS.TYPES[type];
    const w = (size && size.w) || def.w, h = (size && size.h) || def.h;
    if (at) { x = at.x - w / 2; y = at.y - h / 2; }
    else {
      const st = $('#stage'), wr = $('#pageWrap').getBoundingClientRect(), sr = st.getBoundingClientRect();
      const cx = (sr.left + sr.width / 2 - wr.left) / S.zoom, cy = (sr.top + sr.height / 2 - wr.top) / S.zoom;
      x = cx - w / 2; y = cy - h / 2;
    }
    const g = S.doc.settings.snap ? S.doc.settings.grid : 1;
    x = SS.clamp(Math.round(x / g) * g, 0, Math.max(0, pg.w - w));
    y = SS.clamp(Math.round(y / g) * g, 0, Math.max(0, pg.h - h));
    const el = SS.newElement(type, x, y, props, { w: Math.min(w, pg.w), h: Math.min(h, pg.h) });
    pg.elements.push(el);
    S.sel = [el.id];
    renderEl(el); renderInspector(); commit();
    closeDrawers();
    return el;
  }
  function deleteSel() {
    if (!S.sel.length) return;
    const pg = page();
    pg.elements = pg.elements.filter((e) => !S.sel.includes(e.id) || e.locked);
    S.sel = []; renderPage(); renderInspector(); commit();
  }
  function duplicateSel() {
    const els = selected(); if (!els.length) return;
    const copies = els.map((e) => { const c = SS.clone(e); c.id = SS.uid(); c.x += 12; c.y += 12; delete c.locked; return c; });
    page().elements.push(...copies);
    S.sel = copies.map((c) => c.id);
    renderPage(); renderInspector(); commit();
  }
  function copySel() { const els = selected(); if (els.length) { S.clip = SS.clone(els); toast(`Copied ${els.length} element${els.length > 1 ? 's' : ''}`); } }
  function paste() {
    if (!S.clip) return;
    const copies = S.clip.map((e) => { const c = SS.clone(e); c.id = SS.uid(); c.x += 12; c.y += 12; return c; });
    S.clip = SS.clone(copies);
    page().elements.push(...copies);
    S.sel = copies.map((c) => c.id);
    renderPage(); renderInspector(); commit();
  }
  function zorder(dir) {
    const pg = page(), ids = S.sel;
    if (!ids.length) return;
    const sel = pg.elements.filter((e) => ids.includes(e.id)), rest = pg.elements.filter((e) => !ids.includes(e.id));
    if (dir === 'front') pg.elements = rest.concat(sel);
    else if (dir === 'back') pg.elements = sel.concat(rest);
    else {
      const arr = pg.elements.slice();
      const order = dir === 'forward' ? [...arr.keys()].reverse() : [...arr.keys()];
      for (const i of order) {
        if (!ids.includes(arr[i].id)) continue;
        const j = dir === 'forward' ? i + 1 : i - 1;
        if (j >= 0 && j < arr.length && !ids.includes(arr[j].id)) [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      pg.elements = arr;
    }
    renderPage(); commit();
  }
  function align(how) {
    const els = selected().filter((e) => !e.locked); if (els.length < 1) return;
    const pg = page();
    const box = els.length === 1 ? { x: 0, y: 0, r: pg.w, b: pg.h } : { x: Math.min(...els.map((e) => e.x)), y: Math.min(...els.map((e) => e.y)), r: Math.max(...els.map((e) => e.x + e.w)), b: Math.max(...els.map((e) => e.y + e.h)) };
    els.forEach((e) => {
      if (how === 'left') e.x = box.x; if (how === 'right') e.x = box.r - e.w; if (how === 'hcenter') e.x = (box.x + box.r) / 2 - e.w / 2;
      if (how === 'top') e.y = box.y; if (how === 'bottom') e.y = box.b - e.h; if (how === 'vcenter') e.y = (box.y + box.b) / 2 - e.h / 2;
    });
    if (how === 'dh' || how === 'dv') {
      const k = how === 'dh' ? 'x' : 'y', s = how === 'dh' ? 'w' : 'h';
      const sorted = els.slice().sort((a, b) => a[k] - b[k]);
      if (sorted.length > 2) {
        const total = sorted.reduce((a, e) => a + e[s], 0);
        const span = sorted[sorted.length - 1][k] + sorted[sorted.length - 1][s] - sorted[0][k];
        const gap = (span - total) / (sorted.length - 1);
        let p = sorted[0][k];
        sorted.forEach((e) => { e[k] = p; p += e[s] + gap; });
      }
    }
    if (how === 'mw' || how === 'mh') { const ref = els[0]; els.forEach((e) => (how === 'mw' ? (e.w = ref.w) : (e.h = ref.h))); }
    renderPage(); renderInspector(); commit();
  }

  /* ---------------- canvas interaction ---------------- */
  function pagePoint(ev) {
    const r = $('#page').getBoundingClientRect();
    return { x: (ev.clientX - r.left) / S.zoom, y: (ev.clientY - r.top) / S.zoom };
  }
  const snapV = (v) => (S.doc.settings.snap ? Math.round(v / S.doc.settings.grid) * S.doc.settings.grid : v);
  let drag = null;

  function guideTargets(excl) {
    const pg = page(), m = S.doc.settings.margin;
    const xs = [0, pg.w / 2, pg.w], ys = [0, pg.h / 2, pg.h];
    if (m > 0) { xs.push(m, pg.w - m); ys.push(m, pg.h - m); }
    pg.elements.forEach((e) => { if (excl.includes(e.id)) return; xs.push(e.x, e.x + e.w / 2, e.x + e.w); ys.push(e.y, e.y + e.h / 2, e.y + e.h); });
    return { xs, ys };
  }
  function showGuides(gx, gy) {
    const L = $('#guideLayer'); L.innerHTML = '';
    if (gx !== null) L.innerHTML += `<div class="gl v" style="left:${gx}px"></div>`;
    if (gy !== null) L.innerHTML += `<div class="gl h" style="top:${gy}px"></div>`;
  }

  function onPointerDown(ev) {
    if (ev.button > 0) return;
    const t = ev.target;
    const elNode = t.closest('.el');
    const pt = pagePoint(ev);
    const fieldNode = t.closest('.fld, .ck');
    if (S.preview) {
      if (t.closest('.ck')) drag = { kind: 'tap', node: t.closest('.ck'), el: elNode && byId(elNode.dataset.id), sx: ev.clientX, sy: ev.clientY };
      return;
    }
    const handle = t.closest('.handle');
    if (handle) {
      const e = selected()[0]; if (!e) return;
      ev.preventDefault();
      drag = { kind: 'resize', h: handle.dataset.h, el: e, start: { x: e.x, y: e.y, w: e.w, h: e.h }, p0: pt, moved: false };
      $('#page').setPointerCapture(ev.pointerId);
      return;
    }
    if (t.closest('.grip')) {
      ev.preventDefault();
      startMove(ev, pt, selected()[0], null);
      return;
    }
    if (elNode) {
      const e = byId(elNode.dataset.id); if (!e) return;
      if (ev.shiftKey || ev.metaKey || ev.ctrlKey) {
        S.sel = S.sel.includes(e.id) ? S.sel.filter((i) => i !== e.id) : S.sel.concat(e.id);
        renderSelection(); renderInspector(); ev.preventDefault(); return;
      }
      const soleSel = S.sel.length === 1 && S.sel[0] === e.id;
      const isInput = fieldNode && fieldNode.classList.contains('fld') && !fieldNode.classList.contains('calc');
      if (isInput && soleSel) return; // let the browser place the caret normally
      if (!S.sel.includes(e.id)) { S.sel = [e.id]; renderSelection(); renderInspector(); }
      ev.preventDefault();
      if (document.activeElement && document.activeElement !== document.body && !document.activeElement.closest('#inspector')) document.activeElement.blur();
      startMove(ev, pt, e, fieldNode);
      return;
    }
    // empty page area → marquee (mouse/pen only so touch can scroll)
    if (ev.pointerType === 'touch') { if (S.sel.length) { S.sel = []; renderSelection(); renderInspector(); } return; }
    if (!ev.shiftKey) S.sel = [];
    drag = { kind: 'marquee', p0: pt, base: S.sel.slice() };
    $('#page').setPointerCapture(ev.pointerId);
    renderSelection(); renderInspector();
  }
  function startMove(ev, pt, primary, fieldNode) {
    if (!primary) return;
    const els = selected().filter((e) => !e.locked);
    drag = { kind: 'move', p0: pt, primary, els, starts: els.map((e) => ({ x: e.x, y: e.y })), fieldNode, moved: false, sx: ev.clientX, sy: ev.clientY };
    $('#page').setPointerCapture(ev.pointerId);
  }
  function onPointerMove(ev) {
    if (!drag) return;
    const pt = pagePoint(ev);
    if (drag.kind === 'tap') return;
    if (drag.kind === 'move') {
      if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
      if (!drag.els.length) return;
      drag.moved = true;
      let dx = pt.x - drag.p0.x, dy = pt.y - drag.p0.y;
      const pi = drag.els.indexOf(drag.primary), p0 = drag.starts[Math.max(0, pi)], P = drag.els[Math.max(0, pi)];
      let nx = snapV(p0.x + dx), ny = snapV(p0.y + dy);
      let gx = null, gy = null;
      if (S.doc.settings.guides && !ev.altKey) {
        const th = 5 / S.zoom, tg = guideTargets(S.sel);
        let best = th;
        for (const [off] of [[0], [P.w / 2], [P.w]]) for (const x of tg.xs) { const d = Math.abs(p0.x + dx + off - x); if (d < best) { best = d; nx = x - off; gx = x; } }
        best = th;
        for (const [off] of [[0], [P.h / 2], [P.h]]) for (const y of tg.ys) { const d = Math.abs(p0.y + dy + off - y); if (d < best) { best = d; ny = y - off; gy = y; } }
      }
      dx = nx - p0.x; dy = ny - p0.y;
      showGuides(gx, gy);
      drag.els.forEach((e, i) => {
        e.x = drag.starts[i].x + dx; e.y = drag.starts[i].y + dy;
        const n = $(`#elLayer .el[data-id="${e.id}"]`); if (n) { n.style.left = e.x + 'px'; n.style.top = e.y + 'px'; }
      });
      renderSelection();
    } else if (drag.kind === 'resize') {
      drag.moved = true;
      const e = drag.el, s = drag.start, h = drag.h;
      let x1 = s.x, y1 = s.y, x2 = s.x + s.w, y2 = s.y + s.h;
      const dx = pt.x - drag.p0.x, dy = pt.y - drag.p0.y;
      if (h.includes('w')) x1 = snapV(s.x + dx); if (h.includes('e')) x2 = snapV(s.x + s.w + dx);
      if (h.includes('n')) y1 = snapV(s.y + dy); if (h.includes('s')) y2 = snapV(s.y + s.h + dy);
      const MIN = 6;
      if (x2 - x1 < MIN) { if (h.includes('w')) x1 = x2 - MIN; else x2 = x1 + MIN; }
      if (y2 - y1 < MIN) { if (h.includes('n')) y1 = y2 - MIN; else y2 = y1 + MIN; }
      if (ev.shiftKey && h.length === 2) {
        const ar = s.w / s.h, nw = x2 - x1, nh = y2 - y1;
        if (nw / nh > ar) { const w2 = nh * ar; if (h.includes('w')) x1 = x2 - w2; else x2 = x1 + w2; }
        else { const h2 = nw / ar; if (h.includes('n')) y1 = y2 - h2; else y2 = y1 + h2; }
      }
      e.x = x1; e.y = y1; e.w = x2 - x1; e.h = y2 - y1;
      renderEl(e);
      updatePosInputs(e);
    } else if (drag.kind === 'marquee') {
      const x = Math.min(pt.x, drag.p0.x), y = Math.min(pt.y, drag.p0.y), w = Math.abs(pt.x - drag.p0.x), h = Math.abs(pt.y - drag.p0.y);
      const m = $('#marquee'); m.style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
      const hit = page().elements.filter((e) => e.x < x + w && e.x + e.w > x && e.y < y + h && e.y + e.h > y).map((e) => e.id);
      S.sel = [...new Set(drag.base.concat(hit))];
      renderSelection();
    }
  }
  function onPointerUp(ev) {
    if (!drag) return;
    const d = drag; drag = null;
    $('#guideLayer').innerHTML = '';
    $('#marquee').style.display = 'none';
    if (d.kind === 'tap') {
      if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 6 && d.el) toggleCheck(d.el, d.node);
      return;
    }
    if (d.kind === 'move') {
      if (d.moved) { commit(); renderInspector(); return; }
      if (d.fieldNode) {
        if (d.fieldNode.classList.contains('ck')) toggleCheck(d.primary, d.fieldNode);
        else if (!d.fieldNode.classList.contains('calc')) { d.fieldNode.focus(); if (d.fieldNode.setSelectionRange && d.fieldNode.value !== undefined) { try { const n = d.fieldNode.value.length; d.fieldNode.setSelectionRange(n, n); } catch (e) { /* select */ } } }
      }
      return;
    }
    if (d.kind === 'resize') { if (d.moved) { commit(); renderInspector(); } return; }
    if (d.kind === 'marquee') renderInspector();
  }
  function toggleCheck(el, node) {
    el.values = el.values || {};
    if (node.dataset.group) {
      const g = node.dataset.group, v = node.dataset.value;
      el.values[g] = el.values[g] === v ? '' : v;
    } else {
      const k = node.dataset.k;
      el.values[k] = !el.values[k];
    }
    renderEl(el); commit();
  }

  /* field typing */
  function onFieldInput(ev) {
    const f = ev.target.closest('.fld'); if (!f) return;
    const node = f.closest('.el'); const el = node && byId(node.dataset.id); if (!el) return;
    el.values = el.values || {};
    el.values[f.dataset.k] = f.value;
    SS.updateCalcs(el, node);
    autosave();
  }
  function onFieldChange(ev) {
    const f = ev.target.closest('.fld'); if (!f) return;
    const node = f.closest('.el'); const el = node && byId(node.dataset.id); if (!el) return;
    el.values[f.dataset.k] = f.value;
    if (f.dataset.reshape) renderEl(el);
    commit();
  }

  /* ---------------- palette ---------------- */
  function renderPalette() {
    const q = $('#palSearch').value.trim().toLowerCase();
    const tab = $('#palette').dataset.tab || 'elements';
    const list = $('#palList');
    const match = (s) => !q || s.toLowerCase().includes(q);
    let html = '';
    if (tab === 'elements') {
      for (const [cat, label] of SS.CATEGORIES) {
        const items = Object.entries(SS.TYPES).filter(([k, d]) => d.cat === cat && match(d.name + ' ' + d.desc + ' ' + k));
        if (!items.length) continue;
        html += `<h4>${label}</h4><div class="pal-grid">` + items.map(([k, d]) =>
          `<button class="pal-item" draggable="true" data-type="${k}" title="${SS.esc(d.desc)}"><span class="pi-icon">${SS.esc(d.icon)}</span><span>${SS.esc(d.name)}</span></button>`).join('') + '</div>';
      }
    } else {
      const items = SS.PRESETS.map((p, i) => [p, i]).filter(([p]) => match(p.name + ' ' + p.games + ' ' + SS.TYPES[p.type].name));
      html += '<div class="pal-presets">' + items.map(([p, i]) =>
        `<button class="pal-preset" draggable="true" data-preset="${i}" title="${SS.esc(SS.TYPES[p.type].desc)}"><b>${SS.esc(p.name)}</b><small>${SS.esc(p.games)}</small></button>`).join('') + '</div>';
    }
    list.innerHTML = html || '<p class="muted">No matches.</p>';
  }
  function paletteAdd(btn, at) {
    if (btn.dataset.type) return addElement(btn.dataset.type, {}, null, at);
    const p = SS.PRESETS[+btn.dataset.preset];
    if (p) return addElement(p.type, SS.clone(p.props), { w: p.w, h: p.h }, at);
  }

  /* ---------------- inspector ---------------- */
  function propInput(p, val, scope) {
    const id = 'pi_' + scope + '_' + p.k;
    const lab = `<label for="${id}">${SS.esc(p.label)}</label>`;
    const help = p.help ? `<div class="help">${SS.esc(p.help)}</div>` : '';
    const data = `data-scope="${scope}" data-k="${p.k}" data-type="${p.type}"`;
    switch (p.type) {
      case 'textarea': return `<div class="row col">${lab}<textarea id="${id}" ${data} rows="${Math.min(10, Math.max(3, String(val || '').split('\n').length + 1))}">${SS.esc(val)}</textarea>${help}</div>`;
      case 'number': return `<div class="row">${lab}<input id="${id}" ${data} type="number" value="${SS.esc(val)}" min="${p.min ?? ''}" max="${p.max ?? ''}" step="${p.step ?? 1}">${help}</div>`;
      case 'select': return `<div class="row">${lab}<select id="${id}" ${data}>${p.options.map((o) => `<option value="${SS.esc(o)}"${String(o) === String(val) ? ' selected' : ''}>${SS.esc(o === '' ? '(theme)' : o)}</option>`).join('')}</select>${help}</div>`;
      case 'bool': return `<div class="row chk"><input id="${id}" ${data} type="checkbox"${val ? ' checked' : ''}><label for="${id}">${SS.esc(p.label)}</label>${help}</div>`;
      case 'color': return `<div class="row">${lab}<input id="${id}" ${data} type="color" value="${SS.esc(val)}">${help}</div>`;
      case 'image': return `<div class="row col">${lab}<div class="btnrow"><button class="btn" data-act="img-upload">Upload image…</button>${val ? '<button class="btn" data-act="img-clear">Remove</button>' : ''}</div><div class="help">Images are stored inside the .sheet file and embedded in PDFs.</div></div>`;
      default: return `<div class="row">${lab}<input id="${id}" ${data} type="text" value="${SS.esc(val)}">${help}</div>`;
    }
  }
  function updatePosInputs(e) {
    ['x', 'y', 'w', 'h'].forEach((k) => { const i = $(`#inspector [data-scope="pos"][data-k="${k}"]`); if (i && document.activeElement !== i) i.value = toU(e[k]); });
  }
  function renderInspector() {
    const box = $('#inspector .insp-body');
    const els = selected();
    let h = '';
    if (els.length === 1) {
      const e = els[0], def = SS.TYPES[e.type];
      h += `<div class="insp-head"><span class="pi-icon">${SS.esc(def.icon)}</span><div><b>${SS.esc(def.name)}</b><p>${SS.esc(def.desc)}</p></div></div>`;
      h += `<section><h5>Position & size <small>(${S.units})</small></h5><div class="grid4">` +
        ['x', 'y', 'w', 'h'].map((k) => `<label>${k.toUpperCase()}<input type="number" step="any" data-scope="pos" data-k="${k}" value="${toU(e[k])}"></label>`).join('') + '</div>' +
        `<div class="btnrow">
          <button class="btn" data-act="front" title="Bring to front">⤒ Front</button><button class="btn" data-act="forward" title="Forward">↑</button>
          <button class="btn" data-act="backward" title="Backward">↓</button><button class="btn" data-act="back" title="Send to back">⤓ Back</button></div>
        <div class="btnrow"><button class="btn" data-act="dup">Duplicate</button><button class="btn" data-act="lock">${e.locked ? 'Unlock' : 'Lock'}</button>
          <button class="btn" data-act="clearvals">Clear values</button><button class="btn danger" data-act="del">Delete</button></div></section>`;
      h += '<section><h5>Settings</h5>' + def.props.map((p) => propInput(p, e.props[p.k], 'prop')).join('') + '</section>';
      h += '<section><h5>Style & form</h5>' + SS.COMMON_PROPS.map((p) => propInput(p, e.props[p.k], 'prop')).join('') + '</section>';
    } else if (els.length > 1) {
      h += `<div class="insp-head"><span class="pi-icon">⧉</span><div><b>${els.length} elements</b><p>Alignment uses the selection's bounding box.</p></div></div>
      <section><h5>Align</h5><div class="btnrow">
        <button class="btn" data-act="al-left">Left</button><button class="btn" data-act="al-hcenter">Center</button><button class="btn" data-act="al-right">Right</button></div>
        <div class="btnrow"><button class="btn" data-act="al-top">Top</button><button class="btn" data-act="al-vcenter">Middle</button><button class="btn" data-act="al-bottom">Bottom</button></div>
        <div class="btnrow"><button class="btn" data-act="al-dh">Distribute ↔</button><button class="btn" data-act="al-dv">Distribute ↕</button></div>
        <div class="btnrow"><button class="btn" data-act="al-mw">Match width</button><button class="btn" data-act="al-mh">Match height</button></div></section>
      <section><h5>Arrange</h5><div class="btnrow"><button class="btn" data-act="front">Front</button><button class="btn" data-act="back">Back</button><button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">Delete</button></div></section>`;
    } else {
      const pg = page(), st = S.doc.settings, T = S.doc.theme;
      const cur = SS.PAGE_SIZES.find((s) => (Math.abs(s.w - pg.w) < 0.6 && Math.abs(s.h - pg.h) < 0.6) || (Math.abs(s.h - pg.w) < 0.6 && Math.abs(s.w - pg.h) < 0.6));
      h += `<section><h5>Page ${S.pageIx + 1}</h5>
        <div class="row"><label>Name</label><input type="text" data-scope="page" data-k="name" value="${SS.esc(pg.name || '')}" placeholder="Page ${S.pageIx + 1}"></div>
        <div class="row"><label>Size</label><select data-scope="page" data-k="size">${SS.PAGE_SIZES.map((s) => `<option value="${s.id}"${(cur ? cur.id : 'custom') === s.id ? ' selected' : ''}>${SS.esc(s.name)}</option>`).join('')}</select></div>
        <div class="grid4 two"><label>Width (${S.units})<input type="number" step="any" data-scope="page" data-k="w" value="${toU(pg.w)}"></label><label>Height (${S.units})<input type="number" step="any" data-scope="page" data-k="h" value="${toU(pg.h)}"></label></div>
        <div class="btnrow"><button class="btn" data-act="orient">${pg.w > pg.h ? '▯ Portrait' : '▭ Landscape'}</button><button class="btn" data-act="size-all">Apply size to all pages</button></div>
        <div class="row"><label>On resize, elements</label><select data-scope="ui" data-k="resizeMode">${[['stretch', 'stretch with page'], ['fit', 'scale to fit (keep proportions)'], ['none', 'stay put']].map(([v, l]) => `<option value="${v}"${S.resizeMode === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="help">Tip: Duplicate the page, then change the copy's size to compare layouts side by side.</div></section>
      <section><h5>Canvas</h5>
        <div class="row"><label>Units</label><select data-scope="ui" data-k="units">${['in', 'mm', 'pt'].map((u) => `<option${S.units === u ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
        <div class="row"><label>Grid (pt)</label><input type="number" min="1" max="72" step="0.5" data-scope="set" data-k="grid" value="${st.grid}"></div>
        <div class="row"><label>Margin guide (pt)</label><input type="number" min="0" max="200" step="1" data-scope="set" data-k="margin" value="${st.margin}"></div>
        <div class="row chk"><input type="checkbox" id="s_snap" data-scope="set" data-k="snap"${st.snap ? ' checked' : ''}><label for="s_snap">Snap to grid</label></div>
        <div class="row chk"><input type="checkbox" id="s_grid" data-scope="set" data-k="showGrid"${st.showGrid ? ' checked' : ''}><label for="s_grid">Show grid</label></div>
        <div class="row chk"><input type="checkbox" id="s_guides" data-scope="set" data-k="guides"${st.guides ? ' checked' : ''}><label for="s_guides">Smart guides & margin (hold Alt to skip)</label></div>
        <div class="row chk"><input type="checkbox" id="s_hl" data-scope="set" data-k="highlightFields"${st.highlightFields ? ' checked' : ''}><label for="s_hl">Highlight fillable fields</label></div></section>
      <section><h5>Theme</h5>
        <div class="btnrow wrap">${Object.keys(THEMES).map((k) => `<button class="btn" data-act="theme" data-theme="${k}">${k}</button>`).join('')}</div>
        <div class="row"><label>Font</label><select data-scope="theme" data-k="font">${[['sans', 'Sans (Helvetica)'], ['serif', 'Serif (Times)'], ['mono', 'Mono (Courier)']].map(([v, l]) => `<option value="${v}"${T.font === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="grid4 two">${[['ink', 'Ink'], ['accent', 'Accent'], ['tint', 'Panel tint'], ['paper', 'Paper'], ['fieldInk', 'Fill-in text']].map(([k, l]) => `<label>${l}<input type="color" data-scope="theme" data-k="${k}" value="${T[k]}"></label>`).join('')}</div>
        <div class="row"><label>Line weight</label><input type="number" min="0.1" max="6" step="0.1" data-scope="theme" data-k="lw" value="${T.lw}"></div>
        <div class="row"><label>Label size</label><input type="number" min="3" max="20" step="0.5" data-scope="theme" data-k="labelSize" value="${T.labelSize}"></div>
        <div class="row"><label>Corner radius</label><input type="number" min="0" max="20" step="0.5" data-scope="theme" data-k="radius" value="${T.radius}"></div>
        <div class="row"><label>Label case</label><select data-scope="theme" data-k="labelCase">${['upper', 'as typed'].map((v) => `<option${(T.labelCase === 'upper' ? 'upper' : 'as typed') === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="row"><label>Label color</label><select data-scope="theme" data-k="labelTone">${['ink', 'accent'].map((v) => `<option${T.labelTone === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="row chk"><input type="checkbox" id="t_lb" data-scope="theme" data-k="labelBold"${T.labelBold ? ' checked' : ''}><label for="t_lb">Bold labels</label></div></section>
      <section><h5>Sheet</h5><p class="help">${S.doc.pages.length} page(s), ${S.doc.pages.reduce((a, p) => a + p.elements.length, 0)} elements. Select an element to edit it; drag on empty space to box-select.</p>
        <div class="btnrow"><button class="btn" data-act="clearall">Clear all filled values</button></div></section>`;
    }
    box.innerHTML = h;
  }
  const THEMES = {
    Classic: { font: 'sans', ink: '#1f1d1a', accent: '#8a2a1f', tint: '#f1ece2', paper: '#ffffff', fieldInk: '#1c3466' },
    Parchment: { font: 'serif', ink: '#3a2a1a', accent: '#6b3a1e', tint: '#eadfc8', paper: '#fbf6ea', fieldInk: '#2a3f6b' },
    Noir: { font: 'sans', ink: '#111111', accent: '#111111', tint: '#e8e8e8', paper: '#ffffff', fieldInk: '#000000' },
    Blueprint: { font: 'mono', ink: '#1d3d6e', accent: '#c2410c', tint: '#e6eef8', paper: '#ffffff', fieldInk: '#111111' },
    'Ink saver': { font: 'sans', ink: '#5b5b5b', accent: '#5b5b5b', tint: '#f4f4f4', paper: '#ffffff', fieldInk: '#1c3466' },
  };

  let propTimer = null;
  function onInspectorInput(ev, final) {
    const t = ev.target;
    const scope = t.dataset.scope, k = t.dataset.k;
    if (!scope) return;
    let v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.type === 'number') { if (t.value === '' || isNaN(+t.value)) return; v = +t.value; }
    if (scope === 'prop') {
      const els = selected(); if (els.length !== 1) return;
      const e = els[0];
      if (t.dataset.type === 'number' && v < 0 && !['start', 'end'].includes(k)) return;
      e.props[k] = v;
      clearTimeout(propTimer);
      const go = () => { renderEl(e); if (final) commit(); };
      if (final || t.type !== 'text' && t.tagName !== 'TEXTAREA') go(); else propTimer = setTimeout(go, 90);
    } else if (scope === 'pos') {
      const e = selected()[0]; if (!e) return;
      e[k] = k === 'w' || k === 'h' ? Math.max(4, fromU(v)) : fromU(v);
      renderEl(e); if (final) commit();
    } else if (scope === 'page') {
      const pg = page();
      if (k === 'name') { pg.name = v; renderPagebar(); if (final) commit(); return; }
      if (!final && t.type === 'number') return;
      if (k === 'size') {
        const s = SS.PAGE_SIZES.find((x) => x.id === v);
        if (!s || !s.w) { renderInspector(); return; }
        const land = pg.w > pg.h;
        resizePage(pg, land ? s.h : s.w, land ? s.w : s.h, S.resizeMode); pg.sizeId = s.id;
      } else if (k === 'w' || k === 'h') {
        resizePage(pg, k === 'w' ? fromU(v) : pg.w, k === 'h' ? fromU(v) : pg.h, S.resizeMode);
      }
      renderPage(); renderPagebar(); renderInspector(); fitZoom(); commit();
    } else if (scope === 'set') {
      S.doc.settings[k] = v; renderPage(); if (final) commit();
    } else if (scope === 'theme') {
      if (k === 'labelCase') v = v === 'upper' ? 'upper' : 'none';
      S.doc.theme[k] = v; renderPage(); if (final) commit();
    } else if (scope === 'ui') {
      if (k === 'units') { S.units = v; try { localStorage.setItem('sheetsmith.units', v); } catch (e) { /* ignore */ } renderPagebar(); renderInspector(); }
      if (k === 'resizeMode') S.resizeMode = v;
    }
  }
  function onInspectorClick(ev) {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    const e = selected()[0];
    if (a.startsWith('al-')) return align(a.slice(3));
    switch (a) {
      case 'front': case 'back': case 'forward': case 'backward': return zorder(a);
      case 'dup': return duplicateSel();
      case 'del': return deleteSel();
      case 'lock': selected().forEach((x) => (x.locked = !x.locked)); renderPage(); renderInspector(); return commit();
      case 'clearvals': selected().forEach((x) => (x.values = {})); renderPage(); return commit();
      case 'clearall': S.doc.pages.forEach((p) => p.elements.forEach((x) => (x.values = {}))); renderPage(); commit(); return toast('All filled values cleared — Undo to restore');
      case 'img-upload': return $('#imgInput').click();
      case 'img-clear': if (e) { e.props.src = ''; e.props.iw = e.props.ih = 0; renderEl(e); renderInspector(); commit(); } return;
      case 'orient': { const pg = page(); resizePage(pg, pg.h, pg.w, S.resizeMode); renderAll(); fitZoom(); return commit(); }
      case 'size-all': { const pg = page(); S.doc.pages.forEach((p) => { if (p !== pg) { resizePage(p, pg.w, pg.h, S.resizeMode); p.sizeId = pg.sizeId; } }); renderPagebar(); commit(); return toast('Size applied to all pages'); }
      case 'theme': Object.assign(S.doc.theme, THEMES[b.dataset.theme]); renderPage(); renderInspector(); return commit();
    }
  }

  /* image upload → normalized data URL */
  function loadImage(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
          const isJpg = /jpe?g/i.test(file.type);
          if (s === 1 && (isJpg || /png/i.test(file.type))) return res({ src: r.result, w: img.width, h: img.height });
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res({ src: isJpg ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png'), w: c.width, h: c.height });
        };
        img.onerror = () => rej(new Error('Unsupported image'));
        img.src = r.result;
      };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }

  /* ---------------- files ---------------- */
  const fileBase = () => (S.doc.name || 'sheet').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, '-') || 'sheet';
  function saveSheet() {
    S.doc.name = $('#docName').value.trim() || 'Untitled Sheet';
    const data = JSON.stringify(Object.assign({ format: 'sheetsmith', version: 1, savedAt: new Date().toISOString() }, S.doc), null, 1);
    SS.download(data, fileBase() + '.sheet', 'application/json');
    toast('Saved ' + fileBase() + '.sheet');
  }
  async function exportPdf(mode) {
    closeMenus();
    const label = { filled: 'PDF', blank: 'blank PDF', fillable: 'fillable PDF' }[mode];
    toast('Building ' + label + '…', 10000);
    try {
      const bytes = await SS.exportPDF(S.doc, mode);
      SS.download(bytes, fileBase() + (mode === 'fillable' ? '-fillable' : mode === 'blank' ? '-blank' : '') + '.pdf', 'application/pdf');
      toast('Exported ' + label);
    } catch (e) { console.error(e); toast('Export failed: ' + e.message, 6000); }
  }
  function openFile(file) {
    const r = new FileReader();
    r.onload = () => {
      try { loadDoc(JSON.parse(r.result)); toast('Opened ' + file.name); }
      catch (e) { toast('Could not open: ' + e.message, 5000); }
    };
    r.readAsText(file);
  }

  /* ---------------- menus, modal, drawers ---------------- */
  function closeMenus() { $$('.menu').forEach((m) => m.classList.remove('open')); }
  function closeDrawers() { if (window.innerWidth < 1100) { $('#palette').classList.remove('open'); $('#inspector').classList.remove('open'); } }
  function showNewDialog() {
    const m = $('#modal');
    m.innerHTML = `<div class="dlg"><h3>New sheet</h3><p class="help">Starting a new sheet replaces the one on screen. Save it as a .sheet file first if you want to keep it.</p>
      <div class="tpl-list">${SS.TEMPLATES.map((t) => `<button class="tpl" data-tpl="${t.id}">${SS.esc(t.name)}</button>`).join('')}</div>
      <div class="btnrow end"><button class="btn" data-act="save-first">Save current first</button><button class="btn" data-act="close">Cancel</button></div></div>`;
    m.classList.add('open');
  }

  /* ---------------- keyboard ---------------- */
  function onKey(ev) {
    const tag = (ev.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || ev.target.isContentEditable;
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && ev.key.toLowerCase() === 's') { ev.preventDefault(); return saveSheet(); }
    if (typing) { if (ev.key === 'Escape') ev.target.blur(); return; }
    if (mod && ev.key.toLowerCase() === 'z') { ev.preventDefault(); return ev.shiftKey ? redo() : undo(); }
    if (mod && ev.key.toLowerCase() === 'y') { ev.preventDefault(); return redo(); }
    if (mod && ev.key.toLowerCase() === 'd') { ev.preventDefault(); return duplicateSel(); }
    if (mod && ev.key.toLowerCase() === 'c') return copySel();
    if (mod && ev.key.toLowerCase() === 'v') return paste();
    if (mod && ev.key.toLowerCase() === 'a') { ev.preventDefault(); S.sel = page().elements.map((e) => e.id); renderSelection(); return renderInspector(); }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); return deleteSel(); }
    if (ev.key === 'Escape') { S.sel = []; renderSelection(); renderInspector(); closeMenus(); $('#modal').classList.remove('open'); return; }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[ev.key] && S.sel.length) {
      ev.preventDefault();
      const step = ev.shiftKey ? S.doc.settings.grid * 2 : 1;
      selected().filter((e) => !e.locked).forEach((e) => { e.x += arrows[ev.key][0] * step; e.y += arrows[ev.key][1] * step; });
      renderPage(); updatePosInputs(selected()[0]);
      clearTimeout(nudgeT); nudgeT = setTimeout(commit, 300);
    }
  }
  let nudgeT;

  /* ---------------- init ---------------- */
  function init() {
    try { S.units = localStorage.getItem('sheetsmith.units') || 'in'; } catch (e) { /* ignore */ }
    const P = $('#page');
    P.addEventListener('pointerdown', onPointerDown);
    P.addEventListener('pointermove', onPointerMove);
    P.addEventListener('pointerup', onPointerUp);
    P.addEventListener('pointercancel', onPointerUp);
    P.addEventListener('input', onFieldInput);
    P.addEventListener('change', onFieldChange);
    P.addEventListener('dragover', (e) => e.preventDefault());
    P.addEventListener('drop', (e) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/x-sheetsmith');
      if (!id) return;
      const [kind, v] = id.split(':');
      paletteAdd(kind === 't' ? { dataset: { type: v } } : { dataset: { preset: v } }, pagePoint(e));
    });

    $('#palSearch').addEventListener('input', renderPalette);
    $$('#palette .tabs button').forEach((b) => b.addEventListener('click', () => {
      $('#palette').dataset.tab = b.dataset.tab;
      $$('#palette .tabs button').forEach((x) => x.classList.toggle('on', x === b));
      renderPalette();
    }));
    $('#palList').addEventListener('click', (e) => { const b = e.target.closest('.pal-item, .pal-preset'); if (b) paletteAdd(b); });
    $('#palList').addEventListener('dragstart', (e) => {
      const b = e.target.closest('.pal-item, .pal-preset'); if (!b) return;
      e.dataTransfer.setData('text/x-sheetsmith', b.dataset.type ? 't:' + b.dataset.type : 'p:' + b.dataset.preset);
      e.dataTransfer.effectAllowed = 'copy';
    });

    const I = $('#inspector');
    I.addEventListener('input', (e) => onInspectorInput(e, false));
    I.addEventListener('change', (e) => onInspectorInput(e, true));
    I.addEventListener('click', onInspectorClick);

    $('#pageTabs').addEventListener('click', (e) => { const b = e.target.closest('.ptab'); if (b) goPage(+b.dataset.ix); });
    $('#btnAddPage').onclick = () => addPage(false);
    $('#btnDupPage').onclick = () => addPage(true);
    $('#btnDelPage').onclick = deletePage;
    $('#btnPageL').onclick = () => movePage(-1);
    $('#btnPageR').onclick = () => movePage(1);

    $('#btnUndo').onclick = undo; $('#btnRedo').onclick = redo;
    $('#btnZoomIn').onclick = () => setZoom(S.zoom * 1.2);
    $('#btnZoomOut').onclick = () => setZoom(S.zoom / 1.2);
    $('#zoomLabel').onclick = fitZoom;
    $('#btnPreview').onclick = () => { S.preview = !S.preview; $('#btnPreview').classList.toggle('on', S.preview); if (S.preview) S.sel = []; renderPage(); renderInspector(); };
    $('#btnSave').onclick = saveSheet;
    $('#btnOpen').onclick = () => $('#fileInput').click();
    $('#fileInput').onchange = (e) => { const f = e.target.files[0]; if (f) openFile(f); e.target.value = ''; };
    $('#imgInput').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = ''; const el = selected()[0]; if (!f || !el) return;
      try { const im = await loadImage(f); el.props.src = im.src; el.props.iw = im.w; el.props.ih = im.h; renderEl(el); renderInspector(); commit(); }
      catch (err) { toast(err.message); }
    };
    $('#btnNew').onclick = showNewDialog;
    $('#modal').addEventListener('click', (e) => {
      const t = e.target.closest('[data-tpl]');
      if (t) { const tpl = SS.TEMPLATES.find((x) => x.id === t.dataset.tpl); loadDoc(tpl.make()); $('#modal').classList.remove('open'); toast('Started: ' + tpl.name); return; }
      const a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'save-first') saveSheet();
      if ((a && a.dataset.act === 'close') || e.target.id === 'modal') $('#modal').classList.remove('open');
    });
    $('#btnExport').onclick = (e) => { e.stopPropagation(); $('#exportMenu').classList.toggle('open'); };
    $('#exportMenu').addEventListener('click', (e) => { const b = e.target.closest('[data-export]'); if (b) exportPdf(b.dataset.export); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.menu-wrap')) closeMenus(); });
    $('#docName').addEventListener('change', () => { S.doc.name = $('#docName').value.trim() || 'Untitled Sheet'; commit(); });
    $('#btnPalette').onclick = () => { $('#palette').classList.toggle('open'); $('#inspector').classList.remove('open'); };
    $('#btnInspector').onclick = () => { $('#inspector').classList.toggle('open'); $('#palette').classList.remove('open'); };
    document.addEventListener('keydown', onKey);
    $('#stage').addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(S.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); } }, { passive: false });
    $('#stage').addEventListener('pointerdown', (e) => { if (e.target.id === 'stage' || e.target.id === 'pageWrap') { if (S.sel.length) { S.sel = []; renderSelection(); renderInspector(); } } });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fitZoom, 150); });
    window.addEventListener('beforeunload', () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S.doc)); } catch (e) { /* ignore */ } });

    renderPalette();
    let doc = null;
    try { const raw = localStorage.getItem(STORE_KEY); if (raw) doc = JSON.parse(raw); } catch (e) { doc = null; }
    try { loadDoc(doc || SS.TEMPLATES.find((t) => t.id === 'showcase').make()); }
    catch (e) { loadDoc(SS.newDoc()); }
    if (!doc) toast('Welcome! This showcase has every element — try a template from New.', 4500);
  }
  SS.app = { loadDoc, exportPdf, saveSheet, addElement, state: S, renderAll, fitZoom, setZoom };
  document.addEventListener('DOMContentLoaded', init);
})();
