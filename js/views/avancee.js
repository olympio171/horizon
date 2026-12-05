// Fiche avancée.
import { esc, fmtDate, md, hostOf } from '../util.js';
import { SOURCE_TYPES } from '../data.js';
import { StatusBadge, DomainChip, AiChip, ScoreChip } from '../components/badges.js';
import { Timeline } from '../components/charts.js';
import { gaugeRuler } from '../components/gauge.js';

export function renderAvancee(root, data, { arg }) {
  const a = data.advById.get(arg);
  if (!a) {
    root.innerHTML = `<section class="page narrow"><h1>Avancée introuvable</h1><p>Aucune entrée ne porte l'identifiant <code>${esc(arg)}</code>. <a href="#/chronologie">Voir la chronologie</a>.</p></section>`;
    return 'Avancée introuvable';
  }

  const numbers = (a.numbers || []).length ? `
    <section class="panel numbers" aria-labelledby="h-num">
      <h2 id="h-num" class="h-small">Chiffres clés</h2>
      <dl>${a.numbers.map(n => `<div><dt>${esc(n.label)}</dt><dd>${esc(n.value)}</dd></div>`).join('')}</dl>
    </section>` : '';

  const byType = {};
  for (const s of a.sources || []) (byType[s.type] || (byType[s.type] = [])).push(s);
  const sources = Object.keys(SOURCE_TYPES).filter(t => byType[t]).map(t => `
    <div class="src-group">
      <h3>${esc(SOURCE_TYPES[t])}</h3>
      <ul>${byType[t].map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> <span class="host">${esc(hostOf(s.url))}</span></li>`).join('')}</ul>
    </div>`).join('');

  const goals = (a.goals_impacted || []).map(gi => {
    const g = data.goalById.get(gi.goal_id);
    if (!g) return '';
    return `<li class="impact">
      <span class="impact-pct">${Math.round(g.progress_percent)}<small>%</small></span>
      <div><a href="#/objectif/${encodeURIComponent(g.id)}">${esc(g.name)}</a>${gi.note ? `<p>${esc(gi.note)}</p>` : ''}${gaugeRuler(g.progress_percent, { label: g.name })}</div>
    </li>`;
  }).join('');

  root.innerHTML = `
  <article class="page narrow advance">
    <nav class="crumbs" aria-label="Fil d'Ariane"><a href="#/chronologie">Chronologie</a> <span aria-hidden="true">/</span> <time datetime="${esc(a.date)}">${esc(fmtDate(a.date))}</time></nav>
    <header class="adv-header status-edge-${esc(a.status)}">
      <div class="adv-badges">${StatusBadge(a.status, { long: true })}${AiChip(a.ai_involvement)}</div>
      <h1>${esc(a.title)}</h1>
      <div class="chips">${a.domains.map(d => DomainChip(d)).join('')}</div>
      <div class="adv-score-row">${ScoreChip(a.score, { detailed: true })}<span class="muted small">Ajoutée le ${esc(fmtDate(a.added_at))}</span></div>
    </header>

    <section class="prose summary">${md(a.summary)}</section>

    <section class="why">
      <h2 class="h-small">Pourquoi c'est majeur</h2>
      <p>${esc(a.why_major)}</p>
    </section>

    ${numbers}

    <details class="deep">
      <summary><span>Pour aller plus loin</span><span class="muted small">technique, contexte, limites</span></summary>
      <div class="prose">${md(a.deep_dive)}</div>
      <h3 class="h-small">Prudence</h3>
      <div class="prose caveats">${md(a.caveats)}</div>
    </details>

    <section aria-labelledby="h-hist">
      <h2 id="h-hist" class="h-small">Historique du statut</h2>
      ${Timeline(a.status_history)}
    </section>

    ${goals ? `<section aria-labelledby="h-goals"><h2 id="h-goals" class="h-small">Objectifs impactés</h2><ul class="impacts">${goals}</ul></section>` : ''}

    <section class="sources" aria-labelledby="h-src">
      <h2 id="h-src" class="h-small">Sources</h2>
      ${sources}
    </section>

    ${(a.tags || []).length ? `<p class="tags">${a.tags.map(t => `<a class="tag" href="#/chronologie?q=${encodeURIComponent(t)}">#${esc(t)}</a>`).join(' ')}</p>` : ''}
  </article>`;
  return a.title;
}
