// Thème jour / nuit. Le choix est posé sur <html data-theme> par un petit script dans
// index.html (avant l'affichage, pour éviter un flash) ; ce module gère le bouton.
const KEY = 'horizon-theme';
const BG = { jour: '#efe9dc', nuit: '#0d1017' };

function stored() {
  try { const t = localStorage.getItem(KEY); return t === 'jour' || t === 'nuit' ? t : null; } catch { return null; }
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = BG[theme];
  const btn = document.querySelector('.theme-toggle');
  if (btn) {
    const night = theme === 'nuit';
    btn.setAttribute('aria-pressed', String(night));
    btn.setAttribute('aria-label', night ? 'Passer au thème jour' : 'Passer au thème nuit');
    btn.title = night ? 'Thème jour' : 'Thème nuit';
    btn.querySelector('.tt-label').textContent = night ? 'Jour' : 'Nuit';
  }
}

export function initTheme() {
  const media = matchMedia('(prefers-color-scheme: dark)');
  apply(stored() || (media.matches ? 'nuit' : 'jour'));
  document.querySelector('.theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'nuit' ? 'jour' : 'nuit';
    try { localStorage.setItem(KEY, next); } catch { /* navigation privée : choix non mémorisé */ }
    apply(next);
  });
  // Sans choix explicite, on suit le réglage du téléphone ou de l'ordinateur.
  media.addEventListener?.('change', e => { if (!stored()) apply(e.matches ? 'nuit' : 'jour'); });
}
