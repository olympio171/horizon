// StatusBadge, DomainChip, ScoreChip, AiChip.
import { esc } from '../util.js';
import { STATUSES, DOMAINS, GOAL_DOMAINS, AI_INVOLVEMENT, SCORE_PARTS, GOAL_CATEGORIES, GOAL_STATUSES } from '../data.js';

export function StatusBadge(status, { long = false } = {}) {
  const s = STATUSES[status];
  if (!s) return '';
  return `<span class="status status-${esc(status)}" title="${esc(s.desc)}"><span class="status-dot" aria-hidden="true"></span>${esc(long ? s.label : s.short)}</span>`;
}

export function DomainChip(id, { link = true, goal = false } = {}) {
  const d = (goal ? GOAL_DOMAINS : DOMAINS)[id];
  if (!d) return '';
  const inner = `<span class="chip-dot" style="background:${d.color}" aria-hidden="true"></span>${esc(d.short)}`;
  if (link && DOMAINS[id]) {
    return `<a class="chip" href="#/chronologie?domaine=${encodeURIComponent(id)}" title="${esc(d.label)}">${inner}</a>`;
  }
  return `<span class="chip" title="${esc(d.label)}">${inner}</span>`;
}

export function AiChip(v) {
  if (!v || !AI_INVOLVEMENT[v]) return '';
  return `<span class="ai ai-${esc(v)}">${esc(AI_INVOLVEMENT[v])}</span>`;
}

// Score avec détail : <details> pour fonctionner au tap comme au clavier.
export function ScoreChip(score, { detailed = false } = {}) {
  if (!score) return '';
  const rows = Object.entries(SCORE_PARTS).map(([k, p]) => {
    const v = score.breakdown?.[k] ?? 0;
    const pips = Array.from({ length: p.max }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('');
    return `<li><span>${esc(p.label)}</span><span class="pips" aria-label="${v} sur ${p.max}">${pips}</span><b>${v}/${p.max}</b></li>`;
  }).join('');
  if (!detailed) {
    return `<span class="score" title="Score « majeur » : ${score.total}/10">${score.total}<small>/10</small></span>`;
  }
  return `<details class="score-detail">
    <summary><span class="score">${score.total}<small>/10</small></span><span class="score-hint">détail de la note</span></summary>
    <ul class="score-rows">${rows}</ul>
  </details>`;
}

export function CategoryTag(cat) {
  const c = GOAL_CATEGORIES[cat];
  if (!c) return '';
  return `<span class="cat cat-${esc(cat)}" title="${esc(c.desc)}">${esc(c.label)}</span>`;
}

export function GoalStatusTag(st) {
  if (!GOAL_STATUSES[st]) return '';
  return `<span class="gstatus gstatus-${esc(st)}">${esc(GOAL_STATUSES[st])}</span>`;
}
