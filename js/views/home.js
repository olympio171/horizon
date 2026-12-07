// Accueil : manchette, compteurs, calendrier du futur, objectifs qui bougent, l'IA en un coup d'œil, dernières avancées.
import { esc, todayParis, monthOf, monthsSince, pluralize, etaSplit } from '../util.js';
import { AdvanceCard, GoalCard } from '../components/cards.js';
import { SparkBars } from '../components/charts.js';
import { HorizonChart, ExpectedList, ModelCard } from '../components/ai.js';

// Dernier mouvement d'un objectif (hors valeur initiale) : { date, delta } ou null.
export function lastMove(goal) {
  const h = (goal.history || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  for (let i = h.length - 1; i > 0; i--) {
    const delta = h[i].percent - h[i - 1].percent;
    if (delta !== 0) return { date: h[i].date, delta };
  }
  return null;
}

// Colonnes du calendrier du futur : [début, fin, libellé]. Le reste (après 2100 ou sans année) va dans « Au-delà ».
const CAL_BUCKETS = [
  [2027, 2027, '2027'], [2028, 2028, '2028'], [2029, 2029, '2029'], [2030, 2030, '2030'],
  [2031, 2033, '2031–33'], [2034, 2040, '2034–40'], [2041, 2100, '2041–2100'],
];

function futureCalendar(goals) {
  const cols = CAL_BUCKETS.map(([a, b, label]) => ({ a, b, label, items: [] }));
  const beyond = { a: 2101, b: null, label: 'Au-delà', items: [] };
  for (const g of goals) {
    const { main, qual } = etaSplit(g.eta_estimate);
    const y = /^\d{4}$/.test(main) ? Number(main) : null;
    const col = y && cols.find(c => y >= c.a && y <= c.b);
    (col || beyond).items.push({ g, y, main, qual });
  }
  cols.push(beyond);
  const base = 2026;
  const when = (c) => c.b === null ? 'le temps long'
    : c.a === c.b ? `dans ${c.a - base} an${c.a - base > 1 ? 's' : ''}`
      : `dans ${c.a - base} à ${c.b - base} ans`;
  return cols.filter(c => c.items.length).map(c => {
    const range = c.a !== c.b;
    const items = c.items
      .sort((x, z) => (x.y ?? 1e9) - (z.y ?? 1e9) || z.g.progress_percent - x.g.progress_percent)
      .map(({ g, main, qual }) => `<li class="cal-goal"><a href="#/objectif/${encodeURIComponent(g.id)}" title="${esc(qual ? `${main} ${qual}` : main)} · avancement ${Math.round(g.progress_percent)} %"><span>${esc(g.name)}</span><b>${range ? esc(main) : `${Math.round(g.progress_percent)}&nbsp;%`}</b></a></li>`).join('');
    return `<li class="cal-col${c.b !== null && c.b <= 2030 ? ' near' : ''}"><p class="cal-year">${esc(c.label)}<small>${when(c)} · ${c.items.length}</small></p><ul class="cal-goals">${items}</ul></li>`;
  }).join('');
}

// Dessin de la manchette : ligne d'horizon graduée en années, soleil qui se lève, sol en perspective.
function horizonArt() {
  const Y = 100, SX = 905, R = 62;
  const rays = Array.from({ length: 9 }, (_, i) => {
    const t = Math.PI * (i + 1) / 10;
    const c = Math.cos(t), sn = Math.sin(t);
    return `<line class="ha-ray" x1="${(SX + c * (R + 12)).toFixed(1)}" y1="${(Y - sn * (R + 12)).toFixed(1)}" x2="${(SX + c * (R + 30)).toFixed(1)}" y2="${(Y - sn * (R + 30)).toFixed(1)}" />`;
  }).join('');
  const rays3 = Array.from({ length: 17 }, (_, i) => {
    const xb = SX + (i - 8) * 190;
    return `<line class="ha-ground" x1="${(SX + (xb - SX) * 0.06).toFixed(1)}" y1="${Y + 4}" x2="${xb}" y2="${Y + 70}" />`;
  }).join('');
  // Étoiles : visibles seulement en thème nuit (positions fixes, tirage pseudo-aléatoire reproductible).
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = [];
  while (stars.length < 46) {
    const x = rnd() * 1200, y = 6 + rnd() * (Y - 26), r = 0.7 + rnd() * rnd() * 1.9;
    if (Math.hypot(x - SX, y - Y) < R + 44) continue;
    stars.push(`<circle class="ha-star${stars.length % 5 === 0 ? ' tw' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" style="animation-delay:${(rnd() * 4).toFixed(2)}s" />`);
  }
  const flats = [105, 112, 123, 140, 166].map(y => `<line class="ha-ground" x1="0" x2="1200" y1="${y}" y2="${y}" />`).join('');
  const years = [[0, '2026'], [250, '2030'], [520, '2040'], [700, '2050'], [1196, '2100']].map(([x, y]) =>
    `<line class="ha-tick" x1="${x + 1}" x2="${x + 1}" y1="${Y - 9}" y2="${Y}" /><text class="ha-year" x="${x === 1196 ? x - 6 : x + 7}" y="${Y - 8}"${x === 1196 ? ' text-anchor="end"' : ''}>${y}</text>`).join('');
  return `
  <svg class="horizon-art" viewBox="0 0 1200 170" aria-hidden="true" focusable="false">
    <g class="ha-stars">${stars.join('')}</g>
    <g class="ha-rays">${rays}</g>
    <path class="ha-sun" d="M${SX - R},${Y} a${R},${R} 0 0 1 ${2 * R},0 z" />
    ${flats}${rays3}
    <line class="ha-line" x1="0" x2="1200" y1="${Y}" y2="${Y}" />
    ${years}
  </svg>`;
}

export function renderHome(root, data) {
  const today = todayParis();
  const curMonth = monthOf(today);
  const { advances, goals, advByGoal } = data;
  const since2026 = advances.filter(a => a.date >= '2026-01-01');
  const models2026 = data.models.filter(m => !m.reference);
  const by2030 = goals.filter(g => { const y = Number(etaSplit(g.eta_estimate).main); return y && y <= 2030; });
  const watch = advances.filter(a => a.status === 'revendique' || a.status === 'rumeur');

  const ranked = goals.map(g => ({ g, m: lastMove(g), linked: (advByGoal.get(g.id) || []).length }))
    .sort((a, b) => {
      if (a.m && b.m) return b.m.date.localeCompare(a.m.date) || Math.abs(b.m.delta) - Math.abs(a.m.delta);
      if (a.m || b.m) return a.m ? -1 : 1;
      return b.linked - a.linked || b.g.progress_percent - a.g.progress_percent;
    }).slice(0, 6);

  const months = monthsSince('2026-01', curMonth);
  const [ty, tm, td] = today.split('-').map(Number);
  const dayOfYear = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(ty, 0, 1)) / 86400000) + 1;
  const longDate = new Date(Date.UTC(ty, tm - 1, td, 12)).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const counter = (n, label, href) => `<li><a class="counter" href="${href}"><span class="counter-n">${n}</span><span class="counter-l">${label}</span></a></li>`;
  const sect = (n, id, title, more = '') => `<header class="sect-head"><span class="sect-n">§ ${String(n).padStart(2, '0')}</span><h2 id="${id}">${title}</h2>${more}</header>`;

  root.innerHTML = `
  <section class="page home">
    <header class="masthead">
      <p class="edition"><span>Édition n° <b>${dayOfYear}</b></span><span>${esc(longDate)}</span><span>Observatoire depuis le 1er janvier 2026</span></p>
      <h1 class="mega">Ce qui avance <em>vraiment</em></h1>
      <p class="lede">Les grands objectifs de l'espèce, jalon par jalon, avec notre pari sur la date d'arrivée. L'intelligence artificielle mesurée en ordres de grandeur. Et uniquement les avancées scientifiques majeures, passées au crible d'une grille sévère.</p>
      ${horizonArt()}
    </header>

    <ul class="ticker">
      ${counter(goals.length, 'objectifs de l\'humanité suivis', '#/objectifs')}
      ${counter(by2030.length, 'pronostiqués atteints d\'ici 2030', '#/objectifs')}
      ${counter(models2026.length, 'grands modèles d\'IA sortis en 2026', '#/ia')}
      ${counter(since2026.length, 'avancées majeures depuis janvier 2026', '#/chronologie')}
    </ul>

    <section class="sect" aria-labelledby="h-cal">
      ${sect(1, 'h-cal', 'Le calendrier du futur', '<a class="more" href="#/objectifs">Tous les objectifs →</a>')}
      <ul class="cal">${futureCalendar(goals)}</ul>
      <p class="cal-note">Chaque objectif est rangé à l'année de notre pronostic techno-optimiste. Le chiffre à droite : avancement actuel (années précises dans les colonnes groupées).</p>
    </section>

    <section class="sect" aria-labelledby="h-goals">
      ${sect(2, 'h-goals', 'Objectifs qui bougent', '<a class="more" href="#/objectifs?tri=recent">Tous les mouvements →</a>')}
      <div class="goal-grid">${ranked.map(({ g, m }) => GoalCard(g, { recentDelta: m ? m.delta : null })).join('') || '<p class="empty">Aucun objectif pour l\'instant.</p>'}</div>
    </section>

    <section class="sect" aria-labelledby="h-ia">
      ${sect(3, 'h-ia', 'L\'IA en un coup d\'œil', '<a class="more" href="#/ia">Tous les modèles →</a>')}
      ${HorizonChart(data.models, { today })}
      <div class="ia-home">
        <div>
          <h3 class="h-small">Dernières grandes sorties</h3>
          <div class="model-grid two">${models2026.slice(0, 2).map(m => ModelCard(m, data, { compact: true })).join('')}</div>
        </div>
        <div>
          <h3 class="h-small">Prochaines sorties attendues</h3>
          ${ExpectedList(data.expected, data, { today, limit: 3 })}
        </div>
      </div>
    </section>

    <div class="home-grid">
      <section class="sect home-latest" aria-labelledby="h-latest">
        ${sect(4, 'h-latest', 'Dernières avancées', '<a class="more" href="#/chronologie">Chronologie complète →</a>')}
        <div class="stack">${advances.slice(0, 5).map(a => AdvanceCard(a)).join('') || '<p class="empty">Aucune avancée pour l\'instant.</p>'}</div>
      </section>

      <aside class="home-side">
        <section class="sect" aria-labelledby="h-months">
          ${sect(5, 'h-months', 'Par mois')}
          ${SparkBars(months, since2026, { current: curMonth })}
        </section>

        <section class="sect watch" aria-labelledby="h-watch">
          ${sect(6, 'h-watch', 'À surveiller', `<span class="count">${pluralize(watch.length, 'entrée', 'entrées')}</span>`)}
          <p class="panel-note">Revendiqué ou rumeur : pas encore vérifié de façon indépendante.</p>
          <div class="stack">${watch.map(a => AdvanceCard(a, { compact: true })).join('') || '<p class="empty">Rien en attente de vérification.</p>'}</div>
        </section>
      </aside>
    </div>
  </section>`;
  return '';
}
