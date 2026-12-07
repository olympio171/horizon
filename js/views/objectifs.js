// Objectifs : vue d'ensemble par domaine + grille filtrable et triable.
import { esc, norm, etaSplit, todayParis } from '../util.js';
import { GOAL_DOMAINS, GOAL_CATEGORIES } from '../data.js';
import { GoalCard } from '../components/cards.js';
import { gaugeRuler } from '../components/gauge.js';
import { ToggleGroup, SelectBox, readParams, writeHash, bindFilters } from '../components/filters.js';
import { lastMove } from './home.js';
import { ExpectedList } from '../components/ai.js';

const MULTI = ['domaine', 'categorie'];

export function renderObjectifs(root, data, { params }) {
  const st = readParams(params, MULTI);
  st.tri = st.tri || 'pourcent';
  const { goals } = data;

  // Vue d'ensemble : moyenne par domaine.
  const byDomain = new Map();
  for (const g of goals) {
    if (!byDomain.has(g.domain)) byDomain.set(g.domain, []);
    byDomain.get(g.domain).push(g);
  }
  const overview = [...byDomain.entries()]
    .map(([d, list]) => ({ d, n: list.length, avg: list.reduce((s, g) => s + g.progress_percent, 0) / list.length }))
    .sort((a, b) => b.avg - a.avg)
    .map(({ d, n, avg }) => {
      const dom = GOAL_DOMAINS[d];
      return `<li><button type="button" class="ov-row" data-domain="${esc(d)}" aria-label="Filtrer sur ${esc(dom ? dom.short : d)}">
        <span class="ov-name"><span class="chip-dot" style="background:${dom ? dom.color : '#888'}" aria-hidden="true"></span>${esc(dom ? dom.short : d)} <small>${n}</small></span>
        ${gaugeRuler(avg, { label: `Moyenne ${dom ? dom.short : d}` })}
        <span class="ov-pct">${Math.round(avg)} %</span></button></li>`;
    }).join('');

  // Prochaines échéances : les objectifs dont notre pronostic est le plus proche.
  const nextGoals = goals
    .map(g => ({ g, e: etaSplit(g.eta_estimate) }))
    .filter(x => /^\d{4}$/.test(x.e.main))
    .sort((a, b) => Number(a.e.main) - Number(b.e.main) || b.g.progress_percent - a.g.progress_percent)
    .slice(0, 7)
    .map(({ g, e }) => `<li><a href="#/objectif/${encodeURIComponent(g.id)}"><b class="nx-year">${esc(e.main)}</b><span class="nx-name">${esc(g.name)}${e.qual ? ` <small>${esc(e.qual)}</small>` : ''}</span><span class="nx-pct">${Math.round(g.progress_percent)}&nbsp;%</span></a></li>`).join('');

  const domainOpts = [...byDomain.keys()].map(d => ({ value: d, label: GOAL_DOMAINS[d]?.short || d, color: GOAL_DOMAINS[d]?.color }));
  const catOpts = Object.entries(GOAL_CATEGORIES).map(([v, c]) => ({ value: v, label: c.label }));
  const sortOpts = [{ value: 'pourcent', label: 'Pourcentage' }, { value: 'recent', label: 'Progression récente' }, { value: 'alpha', label: 'Alphabétique' }];

  root.innerHTML = `
  <section class="page">
    <header class="page-head">
      <p class="eyebrow">Objectifs de l'humanité</p>
      <h1>Où en est-on ?</h1>
      <p class="lede">Chaque jauge est calculée à partir de jalons datés et sourcés, ou d'une grandeur mesurée. Ce sont des estimations, pas des prédictions.</p>
    </header>
    <div class="upcoming">
      <section class="sect" aria-labelledby="h-next">
        <header class="sect-head"><span class="sect-n">§ 01</span><h2 id="h-next">Prochaines échéances</h2><a class="more" href="#/">Calendrier complet →</a></header>
        <p class="panel-note">Les objectifs que nous voyons atteints le plus tôt (pronostic techno-optimiste) et leur avancement actuel.</p>
        <ol class="next-list">${nextGoals}</ol>
      </section>
      <section class="sect" aria-labelledby="h-exp">
        <header class="sect-head"><span class="sect-n">§ 02</span><h2 id="h-exp">Sorties d'IA attendues</h2><a class="more" href="#/ia">Page IA →</a></header>
        <p class="panel-note">Annoncées, rumeurs ou paris de notre part, datés au mois.</p>
        ${ExpectedList(data.expected, data, { today: todayParis(), limit: 4 })}
      </section>
    </div>

    <section class="panel overview" aria-labelledby="h-ov">
      <header class="panel-head"><h2 id="h-ov">Vue d'ensemble</h2><span class="count">jauge moyenne par domaine</span></header>
      <ul class="ov-list">${overview}</ul>
    </section>
    <div class="filters panel">
      ${ToggleGroup('domaine', 'Domaine', domainOpts, st.domaine)}
      ${ToggleGroup('categorie', 'Catégorie', catOpts, st.categorie)}
      <div class="frow">${SelectBox('tri', 'Trier par', sortOpts, st.tri)}<span class="filters-status" data-count aria-live="polite"></span></div>
    </div>
    <div class="goal-grid" data-grid></div>
  </section>`;

  const grid = root.querySelector('[data-grid]');
  const countEl = root.querySelector('[data-count]');
  const page = root.querySelector('.page');

  function update() {
    let list = goals.filter(g => (!st.domaine.length || st.domaine.includes(g.domain)) && (!st.categorie.length || st.categorie.includes(g.category)));
    const withMove = list.map(g => ({ g, m: lastMove(g) }));
    if (st.tri === 'alpha') withMove.sort((a, b) => norm(a.g.name).localeCompare(norm(b.g.name)));
    else if (st.tri === 'recent') withMove.sort((a, b) => (b.m?.date || '').localeCompare(a.m?.date || '') || b.g.progress_percent - a.g.progress_percent);
    else withMove.sort((a, b) => b.g.progress_percent - a.g.progress_percent || norm(a.g.name).localeCompare(norm(b.g.name)));
    grid.innerHTML = withMove.map(({ g, m }) => GoalCard(g, { recentDelta: m ? m.delta : null })).join('') || '<p class="empty">Aucun objectif ne correspond.</p>';
    countEl.textContent = `${withMove.length} objectif${withMove.length > 1 ? 's' : ''}`;
    writeHash('/objectifs', { domaine: st.domaine, categorie: st.categorie, tri: st.tri === 'pourcent' ? '' : st.tri });
  }

  bindFilters(root.querySelector('.filters'), st, update);
  page.addEventListener('click', (e) => {
    const b = e.target.closest('.ov-row');
    if (!b) return;
    st.domaine = [b.dataset.domain];
    root.querySelectorAll('button.toggle[data-name="domaine"]').forEach(t => t.setAttribute('aria-pressed', String(t.dataset.value === b.dataset.domain)));
    update();
    grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  update();
  return 'Objectifs';
}
