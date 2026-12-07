// Journal des exécutions (data/updates.json).
import { esc, fmtDate } from '../util.js';
import { STATUSES } from '../data.js';

const TYPES = { quotidien: 'Quotidien', backfill: 'Remplissage initial', correction: 'Correction', objectifs: 'Objectifs', modeles: "Modèles d'IA" };

export function renderJournal(root, data) {
  const advLink = (id) => {
    const a = data.advById.get(id);
    return a ? `<a href="#/avancee/${encodeURIComponent(id)}">${esc(a.title)}</a>` : `<code>${esc(id)}</code>`;
  };
  const goalLink = (id) => {
    const g = data.goalById.get(id);
    return g ? `<a href="#/objectif/${encodeURIComponent(id)}">${esc(g.name)}</a>` : `<code>${esc(id)}</code>`;
  };
  const runs = data.runs.map(r => `
    <li class="run">
      <div class="run-head"><time datetime="${esc(r.date)}">${esc(fmtDate(r.date))}</time><span class="run-type">${esc(TYPES[r.type] || r.type)}</span></div>
      ${r.note ? `<p>${esc(r.note)}</p>` : ''}
      ${(r.added || []).length ? `<details><summary>${r.added.length} avancée${r.added.length > 1 ? 's' : ''} ajoutée${r.added.length > 1 ? 's' : ''}</summary><ul>${r.added.map(id => `<li>${advLink(id)}</li>`).join('')}</ul></details>` : ''}
      ${(r.status_changes || []).length ? `<ul class="run-list">${r.status_changes.map(c => `<li>${advLink(c.id)} : ${esc(STATUSES[c.from]?.short || c.from)} → <b>${esc(STATUSES[c.to]?.short || c.to)}</b></li>`).join('')}</ul>` : ''}
      ${(r.goals_changed || []).length ? `<details><summary>${r.goals_changed.length} objectif${r.goals_changed.length > 1 ? 's' : ''} modifié${r.goals_changed.length > 1 ? 's' : ''}</summary><ul>${r.goals_changed.map(id => `<li>${goalLink(id)}</li>`).join('')}</ul></details>` : ''}
    </li>`).join('');
  root.innerHTML = `
  <section class="page narrow">
    <header class="page-head">
      <p class="eyebrow">Journal</p>
      <h1>Ce qui a changé, et quand</h1>
      <p class="lede">Chaque exécution qui a modifié les données laisse une trace ici. Les jours sans nouveauté majeure n'apparaissent pas.</p>
    </header>
    <ol class="runs">${runs || '<li class="empty">Aucune exécution enregistrée.</li>'}</ol>
  </section>`;
  return 'Journal';
}
