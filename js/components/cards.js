// AdvanceCard et GoalCard.
import { esc, fmtDate, etaSplit } from '../util.js';
import { StatusBadge, DomainChip, AiChip, ScoreChip, CategoryTag, GoalStatusTag } from './badges.js';
import { gaugeRuler } from './gauge.js';
import { GOAL_DOMAINS } from '../data.js';

export function AdvanceCard(a, { compact = false } = {}) {
  const href = `#/avancee/${encodeURIComponent(a.id)}`;
  return `
  <article class="card adv-card status-edge-${esc(a.status)}${compact ? ' compact' : ''}">
    <div class="adv-meta">
      <time datetime="${esc(a.date)}">${esc(fmtDate(a.date))}</time>
      ${StatusBadge(a.status)}
    </div>
    <h3 class="adv-title"><a href="${href}">${esc(a.title)}</a></h3>
    ${compact ? '' : `<p class="adv-why">${esc(a.why_major)}</p>`}
    <div class="adv-foot">
      <span class="chips">${(a.domains || []).map(d => DomainChip(d, { link: false })).join('')}</span>
      <span class="adv-right">${AiChip(a.ai_involvement)}${ScoreChip(a.score)}</span>
    </div>
  </article>`;
}

export function GoalCard(g, { recentDelta = null } = {}) {
  const href = `#/objectif/${encodeURIComponent(g.id)}`;
  const d = GOAL_DOMAINS[g.domain];
  const metric = g.progress_mode === 'metric' && g.metric
    ? `<p class="goal-metric"><b>${esc(fmtNum(g.metric.current_value))}</b> / ${esc(fmtNum(g.metric.target_value))} ${esc(g.metric.unit || '')}${g.metric.remaining ? ` · <span class="remaining">${esc(g.metric.remaining)}</span>` : ''}</p>`
    : '';
  const delta = recentDelta ? `<span class="delta ${recentDelta > 0 ? 'up' : 'down'}">${recentDelta > 0 ? '+' : ''}${recentDelta} pt</span>` : '';
  const eta = etaSplit(g.eta_estimate);
  return `
  <article class="card goal-card">
    <p class="goal-domain"><span class="chip-dot" style="background:${d ? d.color : '#888'}" aria-hidden="true"></span>${esc(d ? d.short : g.domain)}</p>
    <h3 class="goal-name"><a href="${href}">${esc(g.name)}</a></h3>
    <div class="goal-tags">${CategoryTag(g.category)}${GoalStatusTag(g.status)}${delta}</div>
    <div class="gc-figs">
      <span class="gc-pct">${Math.round(g.progress_percent)}<small>%</small></span>
      ${eta.main ? `<span class="gc-eta${eta.main.length > 4 ? ' long' : ''}"><small>pronostic${eta.qual ? ` · ${esc(eta.qual)}` : ''}</small>${esc(eta.main)}</span>` : ''}
    </div>
    ${gaugeRuler(g.progress_percent, { label: g.name })}
    ${metric}
  </article>`;
}

export function fmtNum(n) {
  if (typeof n !== 'number') return String(n ?? '');
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

