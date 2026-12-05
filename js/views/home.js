// Accueil : compteurs, dernières avancées, à surveiller, histogramme, objectifs qui bougent.
import { esc, todayParis, monthOf, monthsSince, fmtMonth, pluralize } from '../util.js';
import { AdvanceCard, GoalCard } from '../components/cards.js';
import { SparkBars } from '../components/charts.js';

// Dernier mouvement d'un objectif (hors valeur initiale) : { date, delta } ou null.
export function lastMove(goal) {
  const h = (goal.history || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  for (let i = h.length - 1; i > 0; i--) {
    const delta = h[i].percent - h[i - 1].percent;
    if (delta !== 0) return { date: h[i].date, delta };
  }
  return null;
}

export function renderHome(root, data) {
  const today = todayParis();
  const curMonth = monthOf(today);
  const { advances, goals, advByGoal } = data;
  const since2026 = advances.filter(a => a.date >= '2026-01-01');
  const thisMonth = advances.filter(a => monthOf(a.date) === curMonth);
  const claimed = advances.filter(a => a.status === 'revendique');
  const watch = advances.filter(a => a.status === 'revendique' || a.status === 'rumeur');
  const movedThisMonth = goals.filter(g => { const m = lastMove(g); return m && monthOf(m.date) === curMonth; });

  const ranked = goals.map(g => ({ g, m: lastMove(g), linked: (advByGoal.get(g.id) || []).length }))
    .sort((a, b) => {
      if (a.m && b.m) return b.m.date.localeCompare(a.m.date) || Math.abs(b.m.delta) - Math.abs(a.m.delta);
      if (a.m || b.m) return a.m ? -1 : 1;
      return b.linked - a.linked || b.g.progress_percent - a.g.progress_percent;
    }).slice(0, 6);

  const months = monthsSince('2026-01', curMonth);
  const counter = (n, label, href) => `<a class="counter" href="${href}"><span class="counter-n">${n}</span><span class="counter-l">${label}</span></a>`;

  root.innerHTML = `
  <section class="page">
    <div class="hero">
      <p class="eyebrow">Observatoire · depuis le 1er janvier 2026</p>
      <h1>Ce qui fait vraiment avancer l'humanité</h1>
      <p class="lede">Uniquement les avancées scientifiques majeures, filtrées par une grille sévère, avec leur statut de vérification. Et les grands objectifs de l'espèce, jalon par jalon.</p>
    </div>

    <div class="counters" role="list">
      <div role="listitem">${counter(since2026.length, 'avancées depuis janvier 2026', '#/chronologie')}</div>
      <div role="listitem">${counter(thisMonth.length, `en ${esc(fmtMonth(curMonth))}`, `#/chronologie?mois=${curMonth}`)}</div>
      <div role="listitem">${counter(claimed.length, '« revendiqué » en attente', '#/chronologie?statut=revendique')}</div>
      <div role="listitem">${counter(movedThisMonth.length, 'objectifs ayant progressé ce mois', '#/objectifs?tri=recent')}</div>
    </div>

    <div class="home-grid">
      <section class="panel home-latest" aria-labelledby="h-latest">
        <header class="panel-head"><h2 id="h-latest">Dernières avancées</h2><a class="more" href="#/chronologie">Chronologie complète →</a></header>
        <div class="stack">${advances.slice(0, 5).map(a => AdvanceCard(a)).join('') || '<p class="empty">Aucune avancée pour l\'instant.</p>'}</div>
      </section>

      <aside class="home-side">
        <section class="panel" aria-labelledby="h-months">
          <header class="panel-head"><h2 id="h-months">Avancées par mois</h2></header>
          ${SparkBars(months, since2026)}
        </section>

        <section class="panel watch" aria-labelledby="h-watch">
          <header class="panel-head"><h2 id="h-watch">À surveiller</h2><span class="count">${pluralize(watch.length, 'entrée', 'entrées')}</span></header>
          <p class="panel-note">Revendiqué ou rumeur : pas encore vérifié indépendamment.</p>
          <div class="stack">${watch.map(a => AdvanceCard(a, { compact: true })).join('') || '<p class="empty">Rien en attente de vérification.</p>'}</div>
        </section>
      </aside>
    </div>

    <section class="panel" aria-labelledby="h-goals">
      <header class="panel-head"><h2 id="h-goals">Objectifs qui bougent</h2><a class="more" href="#/objectifs">Tous les objectifs →</a></header>
      <div class="goal-grid">${ranked.map(({ g, m }) => GoalCard(g, { recentDelta: m ? m.delta : null })).join('') || '<p class="empty">Aucun objectif pour l\'instant.</p>'}</div>
    </section>
  </section>`;
  return '';
}
