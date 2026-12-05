// Petits utilitaires partagés.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!m) return String(y);
  if (!d) return `${MONTHS[m - 1]} ${y}`;
  return `${d === 1 ? '1er' : d} ${MONTHS[m - 1]} ${y}`;
}
export function fmtMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
export function fmtMonthShort(ym) {
  const [, m] = ym.split('-').map(Number);
  return MONTHS_SHORT[m - 1];
}
export const monthOf = (iso) => iso.slice(0, 7);

// Date du jour en Europe/Paris, format AAAA-MM-JJ.
export function todayParis() {
  const parts = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return parts.slice(0, 10);
}

// Liste des mois de 2026-01 jusqu'au mois donné inclus.
export function monthsSince(start, end) {
  const out = [];
  let [y, m] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++; if (m > 12) { m = 1; y++; }
  }
  return out;
}

function safeUrl(u) {
  return /^https:\/\//i.test(u) ? u : null;
}

// Rendu inline : **gras**, *italique*, `code`, [lien](https://…).
function inline(text) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
    const raw = url.replace(/&amp;/g, '&');
    return safeUrl(raw) ? `<a href="${esc(raw)}" target="_blank" rel="noopener noreferrer">${label}</a>` : label;
  });
  return s;
}

// Markdown léger : paragraphes, listes à puces, gras, liens.
export function md(text) {
  if (!text) return '';
  const blocks = String(text).replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks.map(b => {
    const lines = b.split('\n');
    if (lines.every(l => /^\s*[-*]\s+/.test(l))) {
      return '<ul>' + lines.map(l => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
    }
    if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) {
      return '<ol>' + lines.map(l => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>';
    }
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}

export const pluralize = (n, one, many) => `${n} ${n > 1 ? many : one}`;

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

// Normalise pour la recherche (minuscules, sans accents).
export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Partie « année cible » d'un pronostic : tout ce qui précède la fourchette « ( » ou l'explication « — ».
// Ex. « 2032 chez l'humain (2030–2036) ; … » → « 2032 chez l'humain ».
export function etaYear(s) {
  if (!s) return '';
  const cut = s.search(/\s[(—]|\s;/);
  const head = (cut === -1 ? s : s.slice(0, cut)).trim();
  return /\d/.test(head) && head.length <= 40 ? head : '';
}

// Sépare l'année cible de sa précision : « 2032 chez l'humain » → { main: '2032', qual: "chez l'humain" }.
export function etaSplit(s) {
  const head = etaYear(s);
  const m = head.match(/^(\d{4})\s+(.+)$/);
  return m ? { main: m[1], qual: m[2] } : { main: head, qual: '' };
}
