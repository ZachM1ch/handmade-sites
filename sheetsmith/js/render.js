/* On-screen renderer: turns primitives into SVG + live HTML form controls. */
(function () {
  'use strict';
  const SS = window.SS;
  const esc = SS.esc;

  SS.fieldValue = function (el, f) {
    const vals = el.values || {};
    switch (f.kind) {
      case 'check': return !!vals[f.k];
      case 'radio': return vals[f.group] === f.value;
      case 'calc': { const c = SS.CALC[f.fn]; const src = vals[f.src]; return c ? c.fn(src === undefined || src === null ? '' : String(src).trim()) : ''; }
      default: { const v = vals[f.k]; return v === undefined || v === null ? (f.defaultValue ?? '') : String(v); }
    }
  };

  function markSvg(f) {
    const m = f.mark;
    if (!m) return '';
    const c = f.markColor || '#000';
    return m.fill
      ? `<path class="mk" d="${m.d}" fill="${c}" stroke="none"/>`
      : `<path class="mk" d="${m.d}" fill="none" stroke="${c}" stroke-width="${m.lw || 1}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  SS.renderElement = function (el, theme, opts = {}) {
    const T = Object.assign({}, SS.DEFAULT_THEME, theme || {});
    const prims = SS.build(el, T);
    const div = document.createElement('div');
    div.className = 'el' + (el.locked ? ' locked' : '');
    div.dataset.id = el.id;
    div.style.cssText = `left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;`;
    let svg = `<svg class="el-svg" width="${el.w}" height="${el.h}" viewBox="0 0 ${el.w} ${el.h}" overflow="visible">`;
    let html = '';
    const warns = [];
    prims.forEach((p, i) => {
      if (p.t === 'path') {
        if (!p.stroke && !p.fill) return;
        svg += `<path d="${p.d}" fill="${p.fill || 'none'}" stroke="${p.stroke || 'none'}"` +
          (p.stroke ? ` stroke-width="${p.lw}"` : '') + (p.dash ? ` stroke-dasharray="${p.dash.join(' ')}"` : '') +
          (p.cap ? ` stroke-linecap="${p.cap}"` : '') + ' stroke-linejoin="miter"/>';
      } else if (p.t === 'text') {
        svg += `<text x="${p.x}" y="${p.y}" font-family="${SS.FONT_STACK[p.family] || SS.FONT_STACK.sans}" font-size="${p.size}"` +
          (p.bold ? ' font-weight="bold"' : '') + ` fill="${p.color}" xml:space="preserve">${esc(p.text)}</text>`;
      } else if (p.t === 'image') {
        svg += `<image href="${p.src}" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" preserveAspectRatio="none"/>`;
      } else if (p.t === 'warn') {
        warns.push(p.msg);
      } else if (p.t === 'field') {
        const v = SS.fieldValue(el, p);
        if (p.kind === 'check' || p.kind === 'radio') {
          const hit = p.hit ? `<path class="hit" d="${p.hit}"/>` : `<rect class="hit" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/>`;
          svg += `<g class="ck${v ? ' on' : ''}" data-k="${esc(p.k)}"${p.group ? ` data-group="${esc(p.group)}" data-value="${esc(p.value)}"` : ''}>${v ? markSvg(p) : ''}${hit}</g>`;
        } else {
          const st = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;font-size:${p.size}px;font-family:${SS.FONT_STACK[p.family] || SS.FONT_STACK.sans};color:${p.color};text-align:${p.align};`;
          if (p.kind === 'multi') {
            const pad = Math.max(0, (p.firstBase ?? p.lineH / 2 + p.size * 0.35) - (p.lineH / 2 + p.size * 0.3465));
            html += `<textarea class="fld" data-k="${esc(p.k)}" spellcheck="false" style="${st}line-height:${p.lineH}px;padding-top:${pad}px;">${esc(v)}</textarea>`;
          } else if (p.kind === 'choice') {
            const opts = (p.options || []).slice();
            if (v && !opts.includes(v)) opts.unshift(v);
            html += `<select class="fld" data-k="${esc(p.k)}" style="${st}"><option value=""></option>${opts.map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
          } else if (p.kind === 'calc') {
            html += `<div class="fld calc" data-k="${esc(p.k)}" data-src="${esc(p.src)}" data-fn="${esc(p.fn)}" title="Calculated from ${esc(p.src)}" style="${st}line-height:${p.h}px;">${esc(v)}</div>`;
          } else {
            html += `<input class="fld" data-k="${esc(p.k)}" type="text" spellcheck="false" autocomplete="off"${p.placeholder ? ` placeholder="${esc(p.placeholder)}"` : ''}${p.reshape ? ' data-reshape="1"' : ''} value="${esc(v)}" style="${st}line-height:${p.h}px;">`;
          }
        }
      }
    });
    svg += '</svg>';
    div.innerHTML = svg + html + (warns.length ? `<div class="warn" title="${esc(warns.join('; '))}">!</div>` : '');
    return div;
  };

  /* Refresh calculated fields inside one element's DOM node. */
  SS.updateCalcs = function (el, node) {
    node.querySelectorAll('.calc').forEach((c) => {
      const fn = SS.CALC[c.dataset.fn];
      const src = (el.values || {})[c.dataset.src];
      c.textContent = fn ? fn.fn(src === undefined ? '' : String(src).trim()) : '';
    });
  };
})();
