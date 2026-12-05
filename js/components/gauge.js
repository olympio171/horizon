// Gauge : anneau ou barre SVG animés. aria-label « 73 % ».
import { esc } from '../util.js';

const clamp = (n) => Math.max(0, Math.min(100, Number(n) || 0));
const fmtPct = (n) => `${Math.round(clamp(n))} %`;

export function gaugeRing(percent, { size = 96, stroke = 8, label = '', tone = '' } = {}) {
  const p = clamp(percent);
  const r = (size - stroke) / 2;
  const c = size / 2;
  const aria = `${label ? label + ' : ' : ''}${fmtPct(p)}`;
  return `
  <svg class="gauge-ring ${tone}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(aria)}" style="--p:${p}">
    <circle class="g-track" cx="${c}" cy="${c}" r="${r}" stroke-width="${stroke}" pathLength="100" />
    <circle class="g-ticks" cx="${c}" cy="${c}" r="${r + stroke / 2 + 3}" pathLength="100" />
    <circle class="g-value" cx="${c}" cy="${c}" r="${r}" stroke-width="${stroke}" pathLength="100"
      transform="rotate(-90 ${c} ${c})" style="stroke-dashoffset:${100 - p}" />
    <text class="g-text" x="50%" y="50%" dy="0.36em" text-anchor="middle" aria-hidden="true">${Math.round(p)}<tspan class="g-unit" dx="1">%</tspan></text>
  </svg>`;
}

export function gaugeBar(percent, { label = '', tone = '' } = {}) {
  const p = clamp(percent);
  const aria = `${label ? label + ' : ' : ''}${fmtPct(p)}`;
  return `
  <svg class="gauge-bar ${tone}" viewBox="0 0 100 8" preserveAspectRatio="none" role="img" aria-label="${esc(aria)}">
    <rect class="b-track" x="0" y="0" width="100" height="8" rx="4" />
    <rect class="b-value" x="0" y="0" width="${p}" height="8" rx="4" style="--w:${p}" />
  </svg>`;
}

// Teinte selon le pourcentage (lecture rapide sur la grille).
export function toneFor(percent) {
  const p = clamp(percent);
  if (p >= 100) return 'tone-done';
  if (p >= 60) return 'tone-high';
  if (p >= 25) return 'tone-mid';
  return 'tone-low';
}
