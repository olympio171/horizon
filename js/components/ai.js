// Modèles d'IA : niveau (échelle HORIZON), autonomie (horizon METR), carte de modèle,
// courbe de l'autonomie et liste des sorties attendues.
import { esc, fmtDate, hostOf, todayParis } from '../util.js';
import { MODEL_LEVELS, MODEL_KINDS, EXPECTED_BASIS } from '../data.js';

const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// Rythme mesuré par METR fin 2026 : l'horizon double environ tous les 3,6 mois.
export const DOUBLING_MONTHS = 3.61;
export const MONTH_OF_WORK_H = 167;

const num = (n, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });

// Durée d'une tâche d'expert, en clair : « 3 s », « 39 min », « 3,4 h », « 40 h ».
export function fmtHorizon(h) {
  if (h == null) return '';
  const s = h * 3600;
  if (s < 60) return `${Math.max(1, Math.round(s))} s`;
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 10) return `${num(h)} h`;
  return `${Math.round(h)} h`;
}

// Équivalent en temps de travail humain (journée de 8 h, semaine de 40 h).
export function horizonAnalogy(h) {
  if (h == null) return '';
  if (h < 1 / 60) return 'quelques secondes';
  if (h < 0.2) return 'quelques minutes';
  if (h < 1.5) return 'environ une heure';
  if (h < 5) return 'une demi-journée';
  if (h < 10) return 'une journée';
  if (h < 20) return 'deux jours';
  if (h < 30) return 'trois jours';
  if (h < 80) return 'une semaine';
  if (h < 250) return 'un mois';
  return 'plusieurs mois';
}

export function LevelMeter(level, { basis = 'mesure', compact = false } = {}) {
  const L = MODEL_LEVELS[level];
  if (!L) return '';
  const steps = [1, 2, 3, 4, 5, 6].map(i => `<span class="lv-step${i <= level ? ' on' : ''}${i === level ? ' cur' : ''}"></span>`).join('');
  const est = basis === 'estime' ? '<span class="lv-est" title="Placement estimé par analogie (voir Méthode)">estimé</span>' : '';
  return `<span class="lv${compact ? ' lv-compact' : ''}" role="img" aria-label="Niveau ${level} sur 6 : ${esc(L.label)}${basis === 'estime' ? ' (estimé)' : ''}">
    <span class="lv-steps" aria-hidden="true">${steps}</span><span class="lv-n" aria-hidden="true">N${level}</span><span class="lv-label" aria-hidden="true">${esc(L.label)}</span>${est}</span>`;
}

export function ModelCard(m, data, { compact = false } = {}) {
  const advs = (m.advance_ids || []).map(id => data.advById.get(id)).filter(Boolean);
  const goals = (m.goal_ids || []).map(id => data.goalById.get(id)).filter(Boolean);
  const links = [
    ...advs.map(a => `<a href="#/avancee/${encodeURIComponent(a.id)}">Avancée : ${esc(a.title)}</a>`),
    ...goals.map(g => `<a href="#/objectif/${encodeURIComponent(g.id)}">Objectif : ${esc(g.name)}</a>`)
  ];
  // Retrait annoncé ou effectif : la fiche reste, on dit seulement si on peut encore s'en servir.
  const ret = m.retired;
  const gone = ret && ret.date <= todayParis();
  const succ = ret && ret.replaced_by ? data.modelById.get(ret.replaced_by) : null;
  const retTag = ret ? `<span class="mc-retired">${gone ? 'retiré' : 'retrait le'} ${esc(fmtDate(ret.date))}</span>` : '';
  const retNote = ret && !compact ? `<p class="mc-retnote">${esc(ret.note)}${succ ? ` <a href="#/ia?m=${encodeURIComponent(succ.id)}">Voir ${esc(succ.name)}</a>.` : ''}</p>` : '';
  const sources = [...m.sources, ...(ret ? ret.sources || [] : [])];
  const horizon = m.horizon_hours != null ? `
    <p class="mc-horizon"><b>${esc(fmtHorizon(m.horizon_hours))}</b><span>de tâche d'expert menée seule<br>≈ ${esc(horizonAnalogy(m.horizon_hours))} de travail</span></p>` : '';
  return `
  <article class="model-card kind-${esc(m.kind)}${compact ? ' compact' : ''}" id="m-${esc(m.id)}">
    <p class="mc-meta"><time datetime="${esc(m.date)}">${esc(fmtDate(m.date))}</time><span>${esc(m.org)}</span></p>
    <h3 class="mc-name">${esc(m.name)}</h3>
    <p class="mc-tags"><span class="mc-kind">${esc(MODEL_KINDS[m.kind] || m.kind)} · ${esc(m.field)}</span>${m.open_weights ? '<span class="mc-open">poids ouverts</span>' : ''}${retTag}</p>
    ${LevelMeter(m.level, { basis: m.level_basis })}
    ${horizon}
    ${compact ? '' : `<p class="mc-summary">${esc(m.summary)}</p>`}
    <p class="mc-highlight">${esc(m.highlight)}</p>
    ${retNote}
    ${!compact && links.length ? `<p class="mc-links">${links.join('')}</p>` : ''}
    ${compact ? '' : `<details class="mc-src"><summary>Sources (${sources.length})</summary><ul>${sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> <span class="host">${esc(hostOf(s.url))}</span></li>`).join('')}</ul></details>`}
  </article>`;
}

// ---------- Courbe : durée des tâches menées seules, échelle logarithmique ----------

const t = (iso) => Date.parse(iso.length === 7 ? `${iso}-15` : iso);
const addMonths = (ms, months) => ms + months * 30.44 * 86400000;

// Projection : à partir du dernier record mesuré, doublement tous les DOUBLING_MONTHS mois.
export function projection(models) {
  const pts = models.filter(m => m.horizon_hours != null);
  if (!pts.length) return null;
  const best = pts.reduce((a, b) => (b.horizon_hours > a.horizon_hours ? b : a));
  const months = Math.log2(MONTH_OF_WORK_H / best.horizon_hours) * DOUBLING_MONTHS;
  const at = new Date(addMonths(t(best.date), Math.max(0, months)));
  return { from: best, monthAt: at, label: `${MONTHS[at.getUTCMonth()]} ${at.getUTCFullYear()}` };
}

const LABELS = {
  'gpt-2': ['GPT-2', 'r'], 'chatgpt-gpt-3-5': ['ChatGPT', 'r'], 'gpt-4': ['GPT-4', 'r'], 'o1': ['o1', 'l'],
  'claude-3-7-sonnet': ['Claude 3.7', 'r'], 'gpt-5': ['GPT-5', 'l'], 'claude-opus-4-6': ['Opus 4.6', 'l'],
  'claude-mythos-preview': ['Mythos Preview', 'r'], 'gpt-6-astra': ['GPT-6 Astra · Opus 5.5', 'l']
};

export function HorizonChart(models, { today }) {
  const pts = models.filter(m => m.horizon_hours != null).sort((a, b) => a.date.localeCompare(b.date));
  if (!pts.length) return '';
  const W = 1000, H = 460, pl = 150, pr = 24, pt = 24, pb = 46;
  const x0 = t('2019-01-01'), x1 = t('2027-10-01');
  const yMin = 0, yMax = 6.15; // log10(secondes) : de 1 s à environ 390 h
  const X = (ms) => pl + (ms - x0) / (x1 - x0) * (W - pl - pr);
  const Y = (h) => pt + (yMax - Math.log10(h * 3600)) / (yMax - yMin) * (H - pt - pb);
  const refs = [[1 / 60, '1 minute'], [1, '1 heure'], [8, '1 journée (8 h)'], [40, '1 semaine (40 h)'], [MONTH_OF_WORK_H, '1 mois (167 h)']];
  const grid = refs.map(([h, l], i) => `<line class="hc-ref${i === refs.length - 1 ? ' hc-goal' : ''}" x1="${pl}" x2="${W - pr}" y1="${Y(h).toFixed(1)}" y2="${Y(h).toFixed(1)}" /><text class="hc-reflabel${i === refs.length - 1 ? ' hc-goal' : ''}" x="${pl - 10}" y="${(Y(h) + 4).toFixed(1)}" text-anchor="end">${l}</text>`).join('');
  const years = [];
  for (let y = 2019; y <= 2027; y++) years.push(`<line class="hc-yt" x1="${X(t(`${y}-01-01`)).toFixed(1)}" x2="${X(t(`${y}-01-01`)).toFixed(1)}" y1="${H - pb}" y2="${H - pb + 6}" /><text class="hc-year" x="${(X(t(`${y}-01-01`)) + 4).toFixed(1)}" y="${H - pb + 22}">${y}</text>`);
  const todayX = X(t(today));
  const proj = projection(models);
  let projSvg = '';
  if (proj) {
    const a = t(proj.from.date);
    const end = addMonths(a, 13);
    const path = [];
    for (let k = 0; k <= 26; k++) {
      const ms = a + (end - a) * k / 26;
      const months = (ms - a) / (30.44 * 86400000);
      const h = proj.from.horizon_hours * 2 ** (months / DOUBLING_MONTHS);
      if (Math.log10(h * 3600) > yMax) break;
      path.push(`${k ? 'L' : 'M'}${X(ms).toFixed(1)},${Y(h).toFixed(1)}`);
    }
    const mx = X(proj.monthAt.getTime()), my = Y(MONTH_OF_WORK_H);
    projSvg = `<path class="hc-proj" d="${path.join(' ')}" /><circle class="hc-target" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7" />
      <text class="hc-projlabel" x="${(mx - 12).toFixed(1)}" y="${(my - 16).toFixed(1)}" text-anchor="end">Notre pronostic : ${esc(proj.label)}</text>`;
  }
  const dots = pts.map(m => {
    const cx = X(t(m.date)), cy = Y(m.horizon_hours);
    const lab = LABELS[m.id];
    const isNew = !m.reference;
    const label = lab ? `<text class="hc-label${isNew ? ' new' : ''}" x="${(cx + (lab[1] === 'r' ? 11 : -11)).toFixed(1)}" y="${(cy + 5).toFixed(1)}" text-anchor="${lab[1] === 'r' ? 'start' : 'end'}">${esc(lab[0])}</text>` : '';
    return `<a href="#/ia?m=${encodeURIComponent(m.id)}" aria-label="${esc(m.name)} : ${esc(fmtHorizon(m.horizon_hours))}"><circle class="hc-dot${isNew ? ' new' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isNew ? 7 : 6}"><title>${esc(m.name)} (${esc(fmtDate(m.date))}) : ${esc(fmtHorizon(m.horizon_hours))}, ≈ ${esc(horizonAnalogy(m.horizon_hours))} de travail</title></circle></a>${label}`;
  }).join('');
  const last = pts[pts.length - 1];
  return `
  <figure class="horizon-chart">
    <div class="chart-scroll">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Durée des tâches d'expert que les meilleures IA mènent seules une fois sur deux, de ${esc(fmtHorizon(pts[0].horizon_hours))} (${esc(pts[0].name)}, ${pts[0].date.slice(0, 4)}) à ${esc(fmtHorizon(last.horizon_hours))} (${esc(last.name)}, ${last.date.slice(0, 4)}).">
        ${grid}
        <line class="hc-axis" x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" />
        ${years.join('')}
        <line class="hc-today" x1="${todayX.toFixed(1)}" x2="${todayX.toFixed(1)}" y1="${pt}" y2="${H - pb}" />
        <text class="hc-todaylabel" x="${(todayX + 6).toFixed(1)}" y="${H - pb - 8}">aujourd'hui</text>
        ${projSvg}
        ${dots}
      </svg>
    </div>
    <figcaption>Durée d'une tâche d'expert humain qu'une IA mène seule à bien une fois sur deux (« horizon temporel », mesuré par METR), échelle logarithmique : chaque ligne vaut 10 à 60 fois la précédente. Points orange : sorties de 2026. Les deux points les plus hauts viennent d'une batterie de tests élargie fin 2026, avec une marge d'erreur très large. Pointillé : notre pronostic au rythme actuel (doublement tous les 3,6 mois).</figcaption>
  </figure>`;
}

// ---------- Sorties attendues ----------

export function monthsUntil(eta, today) {
  const [y, m] = eta.split('-').map(Number);
  const [ty, tm] = today.split('-').map(Number);
  return (y - ty) * 12 + (m - tm);
}

function untilLabel(n) {
  if (n < 0) return 'en retard sur notre pari';
  if (n === 0) return 'ce mois-ci';
  if (n < 12) return `dans ${n} mois`;
  const y = Math.floor(n / 12), r = n % 12;
  return `dans ${y} an${y > 1 ? 's' : ''}${r ? ` et ${r} mois` : ''}`;
}

export function ExpectedList(expected, data, { today, limit = 0 } = {}) {
  const list = expected.filter(e => !e.released);
  const shown = limit ? list.slice(0, limit) : list;
  if (!shown.length) return '<p class="empty">Aucune sortie attendue pour l\'instant.</p>';
  return `<ol class="expected">${shown.map(e => {
    const [y, m] = e.eta.split('-').map(Number);
    const b = EXPECTED_BASIS[e.basis] || { label: e.basis };
    const goals = (e.goal_ids || []).map(id => data.goalById.get(id)).filter(Boolean);
    return `
    <li class="exp exp-${esc(e.basis)}">
      <div class="exp-when"><span class="exp-month">${MONTHS_SHORT[m - 1]}</span><span class="exp-year">${y}</span><small>${esc(untilLabel(monthsUntil(e.eta, today)))}</small></div>
      <div class="exp-body">
        <p class="exp-meta"><span class="exp-basis" title="${esc(b.desc || '')}">${esc(b.label)}</span><span>${esc(e.org)}</span></p>
        <h3>${esc(e.name)}</h3>
        <p class="exp-expect">${esc(e.expect)}</p>
        <p class="exp-reason">${esc(e.reason)}</p>
        ${goals.length || (e.sources || []).length ? `<p class="exp-links">${goals.map(g => `<a href="#/objectif/${encodeURIComponent(g.id)}">Objectif : ${esc(g.name)}</a>`).join('')}${(e.sources || []).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(s.url))}</a>`).join('')}</p>` : ''}
      </div>
    </li>`;
  }).join('')}</ol>`;
}
