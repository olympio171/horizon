// Fiche objectif.
import { esc, fmtDate, md, todayParis, hostOf, etaYear, etaSplit } from '../util.js';

// Met en valeur l'année cible (le début du pronostic), le reste en texte courant.
function etaHtml(s) {
  const y = etaYear(s);
  if (!y) return esc(s);
  const { main, qual } = etaSplit(s);
  return `<b class="eta-year">${esc(main)}</b>${qual ? `<b>${esc(qual)}</b> ` : ''}${esc(s.slice(y.length).trim())}`;
}
import { GOAL_DOMAINS, GOAL_CATEGORIES } from '../data.js';
import { CategoryTag, GoalStatusTag } from '../components/badges.js';
import { gaugeRuler } from '../components/gauge.js';
import { StepChart } from '../components/charts.js';
import { AdvanceCard, fmtNum } from '../components/cards.js';
import { ModelCard, ExpectedList } from '../components/ai.js';

export function renderObjectif(root, data, { arg }) {
  const g = data.goalById.get(arg);
  if (!g) {
    root.innerHTML = `<section class="page narrow"><h1>Objectif introuvable</h1><p>Aucun objectif ne porte l'identifiant <code>${esc(arg)}</code>. <a href="#/objectifs">Voir les objectifs</a>.</p></section>`;
    return 'Objectif introuvable';
  }
  const dom = GOAL_DOMAINS[g.domain];
  const eta = etaSplit(g.eta_estimate);
  const ms = g.milestones || [];
  const totalW = ms.reduce((s, m) => s + (m.weight || 0), 0);

  const metric = g.progress_mode === 'metric' && g.metric ? `
    <div class="metric-box">
      <div class="metric-main"><span class="metric-val">${esc(fmtNum(g.metric.current_value))}</span><span class="metric-unit">${esc(g.metric.unit || '')}</span></div>
      <div class="metric-target">cible : ${esc(fmtNum(g.metric.target_value))} ${esc(g.metric.unit || '')}</div>
      ${g.metric.remaining ? `<div class="metric-remaining">${esc(g.metric.remaining)}</div>` : ''}
      ${g.metric.formula ? `<div class="metric-formula"><code>${esc(g.metric.formula)}</code></div>` : ''}
      ${g.metric.extra ? `<p class="small">${esc(g.metric.extra)}</p>` : ''}
      ${g.metric.source ? `<p class="small"><a href="${esc(g.metric.source)}" target="_blank" rel="noopener noreferrer">source de la mesure</a> <span class="host">${esc(hostOf(g.metric.source))}</span></p>` : ''}
    </div>` : '';

  const milestones = ms.map(m => `
    <li class="ms ${m.done ? 'ms-done' : ''}">
      <span class="ms-check" aria-hidden="true">${m.done ? '<svg viewBox="0 0 16 16"><path d="M3 8.5l3 3 7-7"/></svg>' : ''}</span>
      <div class="ms-body">
        <p class="ms-label"><span class="sr-only">${m.done ? 'Atteint : ' : 'Pas encore atteint : '}</span>${esc(m.label)}</p>
        <p class="ms-meta">${m.date ? `<time>${esc(fmtDate(m.date))}</time> · ` : ''}poids ${m.weight}${totalW && g.progress_mode !== 'metric' ? ` (${Math.round(m.weight / totalW * 100)} %)` : ''}${m.source ? ` · <a href="${esc(m.source)}" target="_blank" rel="noopener noreferrer">source</a> <span class="host">${esc(hostOf(m.source))}</span>` : ''}</p>
      </div>
    </li>`).join('');

  const linked = (data.advByGoal.get(g.id) || []);
  const relModels = (data.modelsByGoal.get(g.id) || []).filter(m => m.date);
  const relExpected = (data.modelsByGoal.get(g.id) || []).filter(m => m.eta);
  const aiBlock = relModels.length || relExpected.length ? `
    <section aria-labelledby="h-models">
      <h2 id="h-models" class="h-small">Modèles d'IA liés</h2>
      ${relModels.length ? `<div class="model-grid two">${relModels.map(m => ModelCard(m, data, { compact: true })).join('')}</div>` : ''}
      ${relExpected.length ? ExpectedList(relExpected, data, { today: todayParis() }) : ''}
    </section>` : '';
  const history = (g.history || []).slice().sort((a, b) => b.date.localeCompare(a.date)).map(h => {
    const adv = h.advance_id ? data.advById.get(h.advance_id) : null;
    return `<li><time>${esc(fmtDate(h.date))}</time> <b>${h.percent} %</b> — ${esc(h.reason)}${adv ? ` <a href="#/avancee/${encodeURIComponent(adv.id)}">(avancée)</a>` : ''}</li>`;
  }).join('');

  root.innerHTML = `
  <article class="page narrow goal">
    <nav class="crumbs" aria-label="Fil d'Ariane"><a href="#/objectifs">Objectifs</a> <span aria-hidden="true">/</span> ${esc(dom ? dom.short : g.domain)}</nav>
    <header class="goal-hero">
      <div class="goal-tags">${CategoryTag(g.category)}${GoalStatusTag(g.status)}</div>
      <h1>${esc(g.name)}</h1>
      <p class="lede">${esc(g.description)}</p>
      <div class="goal-figures">
        <p class="big-pct"><span class="big-pct-l">avancement</span>${Math.round(g.progress_percent)}<small>%</small></p>
        ${eta.main ? `<p class="big-eta${eta.main.length > 4 ? ' long' : ''}"><small>notre pronostic${eta.qual ? ` · ${esc(eta.qual)}` : ''}</small>${esc(eta.main)}</p>` : ''}
      </div>
      ${gaugeRuler(g.progress_percent, { label: g.name, big: true })}
      <p class="muted small">${esc(GOAL_CATEGORIES[g.category]?.desc || '')} · mis à jour le ${esc(fmtDate(g.last_updated))}</p>
    </header>

    ${metric}

    <section aria-labelledby="h-ms">
      <h2 id="h-ms" class="h-small">Jalons ${g.progress_mode === 'metric' ? '(repères, la jauge suit la mesure)' : ''}</h2>
      <ol class="milestones">${milestones || '<li class="empty">Aucun jalon.</li>'}</ol>
    </section>

    <section class="why">
      <h2 class="h-small">Pourquoi ce pourcentage</h2>
      <div class="prose">${md(g.justification)}</div>
    </section>

    <section class="eta">
      <h2 class="h-small">Notre pronostic <span class="subjective">techno-optimiste</span></h2>
      <p class="eta-text">${etaHtml(g.eta_estimate)}</p>
    </section>

    <section aria-labelledby="h-hist">
      <h2 id="h-hist" class="h-small">Historique du pourcentage</h2>
      ${StepChart(g.history, { today: todayParis() })}
      <ul class="ghistory">${history}</ul>
    </section>

    ${aiBlock}

    <section aria-labelledby="h-linked">
      <h2 id="h-linked" class="h-small">Avancées liées</h2>
      ${linked.length ? `<div class="stack">${linked.map(l => AdvanceCard(l.advance, { compact: true }) + (l.note ? `<p class="link-note">${esc(l.note)}</p>` : '')).join('')}</div>` : '<p class="empty">Aucune avancée depuis janvier 2026 ne touche directement cet objectif.</p>'}
    </section>
  </article>`;
  return g.name;
}
