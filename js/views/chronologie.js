// Chronologie : liste antichronologique groupée par mois, filtres combinables reflétés dans l'URL.
import { esc, fmtMonth, monthOf, norm, pluralize } from '../util.js';
import { DOMAINS, STATUSES, AI_INVOLVEMENT } from '../data.js';
import { AdvanceCard } from '../components/cards.js';
import { ToggleGroup, SelectBox, SearchBox, readParams, writeHash, bindFilters } from '../components/filters.js';

const MULTI = ['domaine', 'statut'];

function matches(a, st) {
  if (st.domaine.length && !a.domains.some(d => st.domaine.includes(d))) return false;
  if (st.statut.length && !st.statut.includes(a.status)) return false;
  if (st.ia && a.ai_involvement !== st.ia) return false;
  if (st.score && a.score.total < Number(st.score)) return false;
  if (st.mois && monthOf(a.date) !== st.mois) return false;
  if (st.q) {
    const hay = norm([a.title, a.summary, a.why_major, (a.tags || []).join(' ')].join(' '));
    if (!norm(st.q).split(/\s+/).every(w => hay.includes(w))) return false;
  }
  return true;
}

function listHtml(advances, st) {
  const list = advances.filter(a => matches(a, st));
  const groups = new Map();
  for (const a of list) {
    const m = monthOf(a.date);
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m).push(a);
  }
  const body = [...groups.entries()].map(([m, items]) => `
    <section class="month" aria-labelledby="m-${m}">
      <h2 class="month-head" id="m-${m}"><span>${esc(fmtMonth(m))}</span><small>${pluralize(items.length, 'avancée', 'avancées')}</small></h2>
      <div class="stack">${items.map(a => AdvanceCard(a)).join('')}</div>
    </section>`).join('');
  return {
    count: list.length,
    html: body || `<p class="empty">Aucune avancée ne correspond à ces filtres. <button type="button" class="linkish" data-reset>Tout effacer</button></p>`
  };
}

export function renderChronologie(root, data, { params }) {
  const st = readParams(params, MULTI);
  st.q = st.q || ''; st.ia = st.ia || ''; st.score = st.score || ''; st.mois = st.mois || '';

  const domainOpts = Object.entries(DOMAINS).map(([v, d]) => ({ value: v, label: d.short, color: d.color }));
  const statusOpts = Object.entries(STATUSES).map(([v, s]) => ({ value: v, label: s.short }));
  const iaOpts = [{ value: '', label: 'Toutes' }, ...Object.entries(AI_INVOLVEMENT).map(([v, l]) => ({ value: v, label: l }))];
  const scoreOpts = [{ value: '', label: '7 et plus' }, { value: '8', label: '8 et plus' }, { value: '9', label: '9 et plus' }, { value: '10', label: '10' }];
  const activeCount = () => st.domaine.length + st.statut.length + (st.ia ? 1 : 0) + (st.score ? 1 : 0) + (st.q ? 1 : 0) + (st.mois ? 1 : 0);

  root.innerHTML = `
  <section class="page">
    <header class="page-head">
      <p class="eyebrow">Chronologie</p>
      <h1>Toutes les avancées</h1>
    </header>
    <div class="filters panel">
      ${SearchBox('q', 'Rechercher (titre, résumé, tags)', st.q)}
      <details class="filters-more"${activeCount() - (st.q ? 1 : 0) > 0 ? ' open' : ''}>
        <summary>Filtres <span class="badge-n" data-active></span></summary>
        <div class="filters-body">
          ${ToggleGroup('domaine', 'Domaines', domainOpts, st.domaine)}
          ${ToggleGroup('statut', 'Statut', statusOpts, st.statut)}
          <div class="frow">
            ${SelectBox('ia', 'Implication de l\'IA', iaOpts, st.ia)}
            ${SelectBox('score', 'Score minimal', scoreOpts, st.score)}
          </div>
          <p class="mois-filter" data-mois-wrap ${st.mois ? '' : 'hidden'}>Mois : <b data-mois>${st.mois ? esc(fmtMonth(st.mois)) : ''}</b> <button type="button" class="linkish" data-clear-mois>retirer</button></p>
        </div>
      </details>
      <div class="filters-status"><span data-count aria-live="polite"></span><button type="button" class="linkish" data-reset>Effacer les filtres</button></div>
    </div>
    <div data-list></div>
  </section>`;

  const listEl = root.querySelector('[data-list]');
  const countEl = root.querySelector('[data-count]');
  const activeEl = root.querySelector('[data-active]');
  const filtersEl = root.querySelector('.filters');

  function update() {
    const { count, html } = listHtml(data.advances, st);
    listEl.innerHTML = html;
    countEl.textContent = pluralize(count, 'avancée affichée', 'avancées affichées');
    const n = activeCount();
    activeEl.textContent = n ? String(n) : '';
    root.querySelectorAll('[data-reset]').forEach(b => { b.hidden = n === 0; });
    writeHash('/chronologie', { domaine: st.domaine, statut: st.statut, ia: st.ia, score: st.score, mois: st.mois, q: st.q });
  }

  bindFilters(filtersEl, st, update);
  // Écouteurs sur la section (et non sur <main>, qui persiste entre les pages).
  root.querySelector('.page').addEventListener('click', (e) => {
    if (e.target.closest('[data-reset]')) {
      location.hash = '#/chronologie';
    } else if (e.target.closest('[data-clear-mois]')) {
      st.mois = '';
      root.querySelector('[data-mois-wrap]').hidden = true;
      update();
    }
  });
  update();
  return 'Chronologie';
}
