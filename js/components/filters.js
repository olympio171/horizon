// Filters : groupes de boutons bascule, listes, curseur, recherche. État <-> paramètres d'URL.
import { esc } from '../util.js';

// Groupe de bascules multi-sélection. options: [{value, label, color?}]
export function ToggleGroup(name, legend, options, selected) {
  const sel = new Set(selected);
  const btns = options.map(o => `
    <button type="button" class="toggle" data-name="${esc(name)}" data-value="${esc(o.value)}" aria-pressed="${sel.has(o.value)}">
      ${o.color ? `<span class="chip-dot" style="background:${o.color}" aria-hidden="true"></span>` : ''}${esc(o.label)}
    </button>`).join('');
  return `<fieldset class="fgroup"><legend>${esc(legend)}</legend><div class="toggles">${btns}</div></fieldset>`;
}

export function SelectBox(name, label, options, value) {
  const opts = options.map(o => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
  return `<label class="fselect"><span>${esc(label)}</span><select data-name="${esc(name)}">${opts}</select></label>`;
}

export function SearchBox(name, placeholder, value) {
  return `<label class="fsearch"><span class="sr-only">${esc(placeholder)}</span>
    <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4.5 4.5"/></svg>
    <input type="search" data-name="${esc(name)}" placeholder="${esc(placeholder)}" value="${esc(value || '')}" autocomplete="off" enterkeyhint="search"></label>`;
}

// Lecture/écriture de l'état. multi: noms de paramètres multi-valeurs (séparés par des virgules).
export function readParams(params, multi) {
  const state = {};
  for (const [k, v] of params) state[k] = multi.includes(k) ? v.split(',').filter(Boolean) : v;
  for (const k of multi) if (!state[k]) state[k] = [];
  return state;
}

export function writeHash(path, state) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) {
    if (Array.isArray(v)) { if (v.length) q.set(k, v.join(',')); }
    else if (v !== '' && v != null) q.set(k, v);
  }
  const qs = q.toString().replace(/%2C/g, ',');
  history.replaceState(null, '', `#${path}${qs ? '?' + qs : ''}`);
}

// Branche les événements d'un conteneur de filtres. onChange(state) à chaque modification.
export function bindFilters(root, state, onChange) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button.toggle');
    if (!b) return;
    const name = b.dataset.name, val = b.dataset.value;
    const list = state[name] || (state[name] = []);
    const i = list.indexOf(val);
    if (i >= 0) list.splice(i, 1); else list.push(val);
    b.setAttribute('aria-pressed', String(i < 0));
    onChange(state);
  });
  root.addEventListener('change', (e) => {
    const el = e.target;
    if (el.matches('select[data-name], input[type=range][data-name]')) {
      state[el.dataset.name] = el.value;
      onChange(state);
    }
  });
  let t;
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el.matches('input[type=search][data-name]')) {
      clearTimeout(t);
      t = setTimeout(() => { state[el.dataset.name] = el.value.trim(); onChange(state); }, 150);
    } else if (el.matches('input[type=range][data-name]')) {
      const out = root.querySelector(`output[for="${el.id}"]`);
      if (out) out.textContent = el.value;
    }
  });
}
