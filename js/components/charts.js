// SparkBars (histogramme empilé par domaine), StepChart (historique en escalier), Timeline (statuts).
import { esc, fmtMonthShort, fmtMonth, fmtDate } from '../util.js';
import { DOMAINS, STATUSES } from '../data.js';

// months: ['2026-01', …] ; advances: liste. Barres empilées par domaine principal (domains[0]).
export function SparkBars(months, advances) {
  const counts = months.map(m => {
    const per = {};
    for (const a of advances) if (a.date.startsWith(m)) {
      const d = a.domains[0];
      per[d] = (per[d] || 0) + 1;
    }
    return per;
  });
  const totals = counts.map(c => Object.values(c).reduce((s, v) => s + v, 0));
  const max = Math.max(4, ...totals);
  const W = 320, H = 132, padB = 18, padT = 14;
  const bw = W / months.length;
  const barW = Math.min(18, bw * 0.62);
  const scale = (H - padB - padT) / max;
  const order = Object.keys(DOMAINS);
  let bars = '';
  months.forEach((m, i) => {
    const x = i * bw + (bw - barW) / 2;
    let y = H - padB;
    for (const d of order) {
      const v = counts[i][d];
      if (!v) continue;
      const h = v * scale;
      y -= h;
      bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, h - 1).toFixed(1)}" rx="1.5" fill="${DOMAINS[d].color}"><title>${esc(fmtMonth(m))} · ${esc(DOMAINS[d].short)} : ${v}</title></rect>`;
    }
    if (totals[i]) bars += `<text class="sb-total" x="${(x + barW / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle">${totals[i]}</text>`;
    bars += `<a href="#/chronologie?mois=${m}" aria-label="${esc(fmtMonth(m))} : ${totals[i]} avancée(s)"><rect class="sb-hit" x="${(i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" /></a>`;
    bars += `<text class="sb-label" x="${(x + barW / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle">${esc(fmtMonthShort(m).replace('.', ''))}</text>`;
  });
  const used = order.filter(d => counts.some(c => c[d]));
  const legend = used.map(d => `<li><span class="chip-dot" style="background:${DOMAINS[d].color}"></span>${esc(DOMAINS[d].short)}</li>`).join('');
  const total = totals.reduce((s, v) => s + v, 0);
  return `
  <figure class="sparkbars">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Avancées par mois, empilées par domaine : ${total} au total">
      <line class="sb-base" x1="0" x2="${W}" y1="${H - padB + 0.5}" y2="${H - padB + 0.5}" />
      ${bars}
    </svg>
    <figcaption><ul class="legend">${legend}</ul></figcaption>
  </figure>`;
}

// Historique d'un pourcentage : graphique en escalier.
export function StepChart(history, { today }) {
  const pts = (history || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!pts.length) return '';
  const W = 320, H = 110, pl = 30, pr = 8, pt = 10, pb = 20;
  const t0 = Date.parse(pts[0].date);
  const t1 = Math.max(Date.parse(today), t0 + 86400000 * 30);
  const X = (d) => pl + (Date.parse(d) - t0) / (t1 - t0) * (W - pl - pr);
  const Y = (p) => pt + (100 - p) / 100 * (H - pt - pb);
  let d = `M${X(pts[0].date).toFixed(1)},${Y(pts[0].percent).toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` H${X(pts[i].date).toFixed(1)} V${Y(pts[i].percent).toFixed(1)}`;
  }
  d += ` H${X(today).toFixed(1)}`;
  const grid = [0, 50, 100].map(p => `<line class="sc-grid" x1="${pl}" x2="${W - pr}" y1="${Y(p)}" y2="${Y(p)}" /><text class="sc-y" x="${pl - 5}" y="${Y(p) + 3}" text-anchor="end">${p}</text>`).join('');
  const dots = pts.map(p => `<circle class="sc-dot" cx="${X(p.date).toFixed(1)}" cy="${Y(p.percent).toFixed(1)}" r="3"><title>${esc(fmtDate(p.date))} : ${p.percent} % — ${esc(p.reason)}</title></circle>`).join('');
  return `
  <svg class="stepchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Historique du pourcentage, ${pts.length} point(s), dernier : ${pts[pts.length - 1].percent} %">
    ${grid}
    <path class="sc-line" d="${d}" />
    ${dots}
    <text class="sc-x" x="${pl}" y="${H - 5}">${esc(fmtDate(pts[0].date))}</text>
    <text class="sc-x" x="${W - pr}" y="${H - 5}" text-anchor="end">${esc(fmtDate(today))}</text>
  </svg>`;
}

// Mini-frise des statuts d'une avancée.
export function Timeline(history) {
  const items = (history || []).map(h => `
    <li class="tl-item tl-${esc(h.status)}">
      <span class="tl-dot" aria-hidden="true"></span>
      <div class="tl-body">
        <div class="tl-head"><time datetime="${esc(h.date)}">${esc(fmtDate(h.date))}</time> · <b>${esc(STATUSES[h.status]?.short || h.status)}</b></div>
        ${h.note ? `<p>${esc(h.note)}</p>` : ''}
        ${h.source ? `<a class="tl-src" href="${esc(h.source)}" target="_blank" rel="noopener noreferrer">source</a>` : ''}
      </div>
    </li>`).join('');
  return `<ol class="timeline">${items}</ol>`;
}
