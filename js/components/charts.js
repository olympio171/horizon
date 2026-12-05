// SparkBars (histogramme mensuel), StepChart (historique en escalier), Timeline (statuts).
import { esc, fmtMonthShort, fmtMonth, fmtDate } from '../util.js';
import { STATUSES } from '../data.js';

// months: ['2026-01', …] ; advances: liste. Une barre encre par mois, le mois en cours en orange.
export function SparkBars(months, advances, { current = '' } = {}) {
  const totals = months.map(m => advances.filter(a => a.date.startsWith(m)).length);
  const max = Math.max(4, ...totals);
  const W = 320, H = 132, padB = 18, padT = 16;
  const bw = W / months.length;
  const barW = Math.min(16, bw * 0.56);
  const scale = (H - padB - padT) / max;
  let bars = '';
  months.forEach((m, i) => {
    const x = i * bw + (bw - barW) / 2;
    const cx = (x + barW / 2).toFixed(1);
    const n = totals[i];
    if (n) {
      const h = n * scale;
      bars += `<rect class="sb-bar${m === current ? ' sb-cur' : ''}" x="${x.toFixed(1)}" y="${(H - padB - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}"><title>${esc(fmtMonth(m))} : ${n}</title></rect>`;
      bars += `<text class="sb-total" x="${cx}" y="${(H - padB - h - 4).toFixed(1)}" text-anchor="middle">${n}</text>`;
    } else {
      bars += `<line class="sb-zero" x1="${x.toFixed(1)}" x2="${(x + barW).toFixed(1)}" y1="${H - padB - 3}" y2="${H - padB - 3}" />`;
    }
    bars += `<a href="#/chronologie?mois=${m}" aria-label="${esc(fmtMonth(m))} : ${n} avancée(s)"><rect class="sb-hit" x="${(i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" /></a>`;
    bars += `<text class="sb-label" x="${cx}" y="${H - 4}" text-anchor="middle">${esc(fmtMonthShort(m).replace('.', '').slice(0, 4))}</text>`;
  });
  const total = totals.reduce((s, v) => s + v, 0);
  return `
  <figure class="sparkbars">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Avancées par mois : ${total} au total">
      <line class="sb-base" x1="0" x2="${W}" y1="${H - padB + 0.5}" y2="${H - padB + 0.5}" />
      ${bars}
    </svg>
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
