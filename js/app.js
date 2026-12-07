// HORIZON — routeur par hash et initialisation.
import { loadData } from './data.js';
import { esc } from './util.js';
import { renderHome } from './views/home.js';
import { renderChronologie } from './views/chronologie.js';
import { renderAvancee } from './views/avancee.js';
import { renderObjectifs } from './views/objectifs.js';
import { renderObjectif } from './views/objectif.js';
import { renderJournal } from './views/journal.js';
import { renderMethode } from './views/methode.js';
import { renderIa } from './views/ia.js';
import { initTheme } from './theme.js';

initTheme();

const main = document.getElementById('main');
let DATA = null;

const ROUTES = [
  { re: /^\/?$/, nav: 'accueil', view: renderHome },
  { re: /^\/chronologie$/, nav: 'chronologie', view: renderChronologie },
  { re: /^\/avancee\/(.+)$/, nav: 'chronologie', view: renderAvancee },
  { re: /^\/objectifs$/, nav: 'objectifs', view: renderObjectifs },
  { re: /^\/objectif\/(.+)$/, nav: 'objectifs', view: renderObjectif },
  { re: /^\/ia$/, nav: 'ia', view: renderIa },
  { re: /^\/journal$/, nav: 'journal', view: renderJournal },
  { re: /^\/methode$/, nav: 'methode', view: renderMethode }
];

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { path, params: new URLSearchParams(query) };
}

let lastPath = null;
function route() {
  const { path, params } = parseHash();
  const r = ROUTES.find(x => x.re.test(path));
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (r && a.dataset.nav === r.nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (!r) {
    main.innerHTML = `<section class="page narrow"><h1>Page introuvable</h1><p>Cette adresse ne correspond à aucune page. <a href="#/">Retour à l'accueil</a>.</p></section>`;
    document.title = 'Page introuvable — HORIZON';
    return;
  }
  const m = path.match(r.re);
  const arg = m[1] ? decodeURIComponent(m[1]) : null;
  try {
    const title = r.view(main, DATA, { arg, params });
    document.title = title ? `${title} — HORIZON` : 'HORIZON — observatoire des avancées majeures';
  } catch (e) {
    console.warn(e);
    showError(`Erreur d'affichage : ${e.message}`);
    return;
  }
  // Nouvelle page : remonter en haut et donner le focus au contenu (lecteurs d'écran).
  if (path !== lastPath) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  lastPath = path;
  // Graphiques larges sur petit écran : on ouvre sur la partie la plus récente (à droite).
  main.querySelectorAll('.chart-scroll').forEach(s => { s.scrollLeft = s.scrollWidth; });
}

function showError(msg) {
  main.innerHTML = `<section class="page narrow"><div class="error-box" role="alert">
    <h1>Données indisponibles</h1><p>${esc(msg)}</p>
    <p class="muted">Réessaie dans un instant. Si le problème persiste, un fichier de <code>data/</code> est probablement mal formé : lance <code>python scripts/validate.py</code>.</p>
    <button type="button" class="btn" onclick="location.reload()">Recharger</button></div></section>`;
}

async function init() {
  try {
    DATA = await loadData();
  } catch (e) {
    showError(e.message);
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}

init();
