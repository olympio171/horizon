// Jauge : règle graduée SVG. aria-label « 73 % ».
import { esc } from '../util.js';

const clamp = (n) => Math.max(0, Math.min(100, Number(n) || 0));
const fmtPct = (n) => `${Math.round(clamp(n))} %`;

// Règle graduée : piste, remplissage encre, graduations tous les 10 %, repère orange au niveau atteint.
export function gaugeRuler(percent, { label = '', big = false } = {}) {
  const p = clamp(percent);
  const aria = `${label ? label + ' : ' : ''}${fmtPct(p)}`;
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const major = i % 5 === 0;
    return `<line class="r-tick${major ? ' r-tick-major' : ''}" x1="${i * 10}" x2="${i * 10}" y1="${major ? 0 : 3}" y2="${major ? 16 : 13}" />`;
  }).join('');
  return `<svg class="ruler${big ? ' ruler-big' : ''}" viewBox="0 0 100 16" preserveAspectRatio="none" role="img" aria-label="${esc(aria)}"><rect class="r-track" x="0" y="6" width="100" height="4" /><rect class="r-fill" x="0" y="5" width="${p}" height="6" />${ticks}<line class="r-mark" x1="${p}" x2="${p}" y1="0" y2="16" /></svg>`;
}
