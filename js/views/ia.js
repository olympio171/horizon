// Page IA : l'intelligence des modèles en ordres de grandeur.
import { esc, todayParis } from '../util.js';
import { MODEL_LEVELS } from '../data.js';
import { AdvanceCard } from '../components/cards.js';
import { ModelCard, HorizonChart, ExpectedList, LevelMeter, fmtHorizon, horizonAnalogy, projection } from '../components/ai.js';

const FILTERS = [
  { value: '', label: 'Toutes' },
  { value: 'generaliste', label: 'Généralistes' },
  { value: 'specialiste', label: 'Spécialistes' },
  { value: 'ouverts', label: 'Poids ouverts' }
];

const sect = (n, id, title, more = '') => `<header class="sect-head"><span class="sect-n">§ ${String(n).padStart(2, '0')}</span><h2 id="${id}">${title}</h2>${more}</header>`;

export function renderIa(root, data, { params }) {
  const today = todayParis();
  const { models, expected } = data;
  const recent = models.filter(m => !m.reference);
  const past = models.filter(m => m.reference).sort((a, b) => a.date.localeCompare(b.date));
  const best = models.filter(m => m.horizon_hours != null).reduce((a, b) => (b.horizon_hours > a.horizon_hours ? b : a), { horizon_hours: 0 });
  const proj = projection(models);
  const aiAdvances = data.advances.filter(a => a.ai_involvement === 'centrale');
  let filter = FILTERS.some(f => f.value === params.get('type')) ? params.get('type') : '';

  // Échelle : pour chaque niveau, les modèles qui l'illustrent (les plus récents d'abord).
  const ladder = [6, 5, 4, 3, 2, 1].map(lv => {
    const ex = models.filter(m => m.level === lv).slice(0, 4);
    return `<li class="ladder-step lv-${lv}">
      <span class="ladder-n">N${lv}</span>
      <div><p class="ladder-label">${esc(MODEL_LEVELS[lv].label)}</p><p class="ladder-desc">${esc(MODEL_LEVELS[lv].desc)}</p>
      <p class="ladder-ex">${ex.map(m => `<a href="#/ia?m=${encodeURIComponent(m.id)}">${esc(m.name)}</a>`).join('') || '<span class="muted">aucun modèle suivi</span>'}</p></div>
    </li>`;
  }).join('');

  root.innerHTML = `
  <section class="page ia">
    <header class="page-head">
      <p class="eyebrow">Intelligence artificielle</p>
      <h1>L'IA en ordres de grandeur</h1>
      <p class="lede">Chaque grand modèle situé sur deux échelles simples : combien de temps de travail d'expert il tient seul, et à quel niveau humain il se compare. Pour se rendre compte, même sans rien y connaître.</p>
    </header>

    <div class="ia-key">
      <p class="ia-key-fig"><span class="ia-key-n">${esc(fmtHorizon(best.horizon_hours))}</span><span class="ia-key-l">de tâche d'expert menée seule par la meilleure IA mesurée, ${esc(best.name)}. Soit ${esc(horizonAnalogy(best.horizon_hours))} de travail.</span></p>
      <p class="ia-key-fig"><span class="ia-key-n">3 s</span><span class="ia-key-l">pour GPT-2 en 2019. Un facteur ${Math.round(best.horizon_hours * 3600 / 3).toLocaleString('fr-FR')} en sept ans.</span></p>
      ${proj ? `<p class="ia-key-fig sig"><span class="ia-key-n">${esc(proj.label)}</span><span class="ia-key-l">notre pronostic pour la première IA autonome sur un mois de travail.</span></p>` : ''}
    </div>

    <section class="sect" aria-labelledby="h-curve">
      ${sect(1, 'h-curve', 'Combien de temps une IA travaille seule')}
      ${HorizonChart(models, { today })}
    </section>

    <section class="sect" aria-labelledby="h-ladder">
      ${sect(2, 'h-ladder', 'L\'échelle des niveaux')}
      <p class="panel-note">Le niveau compare le modèle aux humains <em>dans son domaine</em> : un modèle météo peut dépasser tout humain pendant qu'un robot peine encore comme un jeune enfant.</p>
      <ol class="ladder">${ladder}</ol>
    </section>

    <section class="sect" aria-labelledby="h-models">
      ${sect(3, 'h-models', 'Les grandes sorties de 2026', `<span class="count">${recent.length} modèles</span>`)}
      <div class="toggles ia-filter" role="group" aria-label="Filtrer les modèles">${FILTERS.map(f => `<button type="button" class="toggle" data-type="${f.value}" aria-pressed="${f.value === filter}">${esc(f.label)}</button>`).join('')}</div>
      <div class="model-grid" data-models></div>
    </section>

    <section class="sect" aria-labelledby="h-exp">
      ${sect(4, 'h-exp', 'Sorties attendues', '<a class="more" href="#/objectifs">Voir aussi les objectifs →</a>')}
      <p class="panel-note">Annoncées, rumeurs ou simples paris de notre part : des pronostics techno-optimistes, datés au mois, fondés sur le rythme réel des sorties.</p>
      ${ExpectedList(expected, data, { today })}
    </section>

    <section class="sect" aria-labelledby="h-hist">
      ${sect(5, 'h-hist', 'Repères : d\'AlphaGo à GPT-5.2')}
      <div class="model-grid">${past.map(m => ModelCard(m, data, { compact: true })).join('')}</div>
    </section>

    <section class="sect" aria-labelledby="h-done">
      ${sect(6, 'h-done', 'Ce que les IA ont accompli en 2026', '<a class="more" href="#/chronologie">Chronologie →</a>')}
      <p class="panel-note">Les avancées majeures de l'année où l'IA a joué le rôle central.</p>
      <div class="stack">${aiAdvances.map(a => AdvanceCard(a, { compact: true })).join('') || '<p class="empty">Aucune pour l\'instant.</p>'}</div>
    </section>
  </section>`;

  const grid = root.querySelector('[data-models]');
  function update() {
    const list = recent.filter(m => !filter || (filter === 'ouverts' ? m.open_weights : m.kind === filter));
    grid.innerHTML = list.map(m => ModelCard(m, data)).join('') || '<p class="empty">Aucun modèle ne correspond.</p>';
    root.querySelectorAll('.ia-filter .toggle').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.type === filter)));
  }
  root.querySelector('.ia-filter').addEventListener('click', (e) => {
    const b = e.target.closest('.toggle');
    if (!b) return;
    filter = b.dataset.type;
    history.replaceState(null, '', filter ? `#/ia?type=${filter}` : '#/ia');
    update();
  });
  update();

  // Lien direct vers un modèle (#/ia?m=…) : on le fait défiler à l'écran et on le met en valeur.
  const target = params.get('m');
  if (target) {
    requestAnimationFrame(() => {
      const el = document.getElementById(`m-${target}`);
      if (el) { el.classList.add('flash'); el.scrollIntoView({ block: 'center' }); }
    });
  }
  return 'L\'IA en ordres de grandeur';
}
