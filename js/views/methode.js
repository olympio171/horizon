// Méthode : grille, statuts, calcul des jauges, modèles d'IA, rôle de l'IA et limites.
import { STATUSES, GOAL_CATEGORIES, GOAL_STATUSES, MODEL_LEVELS, EXPECTED_BASIS } from '../data.js';
import { StatusBadge } from '../components/badges.js';
import { esc } from '../util.js';

export function renderMethode(root) {
  root.innerHTML = `
  <article class="page narrow prose-page">
    <header class="page-head">
      <p class="eyebrow">Méthode</p>
      <h1>Comment HORIZON trie et mesure</h1>
      <p class="lede">Peu d'entrées, mais solides. Le filtre est volontairement sévère : mieux vaut rater une avancée moyenne qu'ajouter un faux positif.</p>
    </header>

    <section>
      <h2>La grille « majeur »</h2>
      <p>Chaque candidat reçoit une note sur 10. Il faut <strong>7 au minimum</strong> pour entrer ; si le mois compte déjà 10 entrées, il faut 9. La cible est de 5 à 10 avancées par mois, tous domaines confondus. Le détail de la note est affiché sur chaque fiche pour pouvoir la contester.</p>
      <table class="grid-table">
        <thead><tr><th>Critère</th><th>Points</th><th>Question</th></tr></thead>
        <tbody>
          <tr><td>Rupture</td><td>0–3</td><td>Problème ouvert de longue date résolu, première mondiale, changement de paradigme ?</td></tr>
          <tr><td>Ampleur</td><td>0–3</td><td>À terme, combien de domaines, de personnes ou de technologies sont touchés ?</td></tr>
          <tr><td>Solidité</td><td>0–2</td><td>Données publiées, preprint, revue par les pairs, réplication ?</td></tr>
          <tr><td>Résonance experte</td><td>0–2</td><td>Des spécialistes reconnus le jugent-ils important ? Le battage médiatique ne compte pas.</td></tr>
        </tbody>
      </table>
      <p><strong>Exclus d'office</strong> : lancements de produits, levées de fonds, partenariats ; gains incrémentaux sur un benchmark ; annonces sans données ; études sur souris présentées comme une « guérison » ; tout ce qui ne repose que sur une source secondaire unique.</p>
      <p>Chaque fiche indique aussi le rôle de l'IA dans le résultat : <em>centrale</em> (l'IA a produit le résultat), <em>partielle</em> (outil important), <em>aucune</em> ou <em>inconnue</em>.</p>
    </section>

    <section>
      <h2>Les statuts de vérification</h2>
      <ul class="status-list">
        ${Object.entries(STATUSES).map(([k, s]) => `<li>${StatusBadge(k, { long: true })}<span>${esc(s.desc)}</span></li>`).join('')}
      </ul>
      <p>Le statut décrit la situation <strong>d'aujourd'hui</strong>, pas celle du jour de l'annonce. Chaque changement est ajouté à un historique visible sur la fiche ; une entrée réfutée n'est jamais supprimée. Les rumeurs ne sont admises que si elles sont largement couvertes par une presse sérieuse et potentiellement historiques (deux par mois au plus).</p>
    </section>

    <section>
      <h2>Le calcul des jauges</h2>
      <p><strong>Par jalons</strong> (cas général) : 4 à 8 jalons factuels, datables et sourcés, du plus accessible au but final, chacun avec un poids. Pourcentage = somme des poids des jalons atteints ÷ somme de tous les poids.</p>
      <p><strong>Par mesure</strong> : quand une grandeur mesurable existe (échelle de Kardashev, CO₂ atmosphérique…), la jauge suit la vraie valeur, affichée en clair. Pour Kardashev, le facteur de puissance restant est toujours indiqué, pour ne pas laisser croire qu'on est presque arrivés.</p>
      <p>Une jauge ne bouge que si une avancée ou un fait daté le justifie ; chaque mouvement est inscrit dans l'historique de l'objectif.</p>
      <p><strong>Catégories</strong> : ${Object.values(GOAL_CATEGORIES).map(c => `${esc(c.label)} (${esc(c.desc)})`).join(' · ')}.</p>
      <p><strong>Statuts d'objectif</strong> : ${Object.values(GOAL_STATUSES).map(esc).join(' · ')} (imminent = plausible dans moins de 5 ans ; spéculatif = on ne sait même pas si c'est possible).</p>
      <p class="callout">Les pourcentages des objectifs sont des estimations, pas des prédictions.</p>
    </section>

    <section id="ia">
      <h2>Les modèles d'IA : deux échelles</h2>
      <p>La page <a href="#/ia">IA</a> recense les grandes sorties de modèles depuis janvier 2026, généralistes (assistants, code) comme spécialistes (biologie, météo, robotique), plus quelques repères historiques. Chaque modèle est situé de deux façons.</p>
      <p><strong>1. L'autonomie, mesurée.</strong> L'institut indépendant METR fait travailler les modèles sur des tâches d'informatique et de recherche dont il connaît la durée pour un expert humain. « L'horizon temporel à 50 % » est la durée des tâches qu'un modèle réussit seul une fois sur deux : 3 secondes pour GPT-2 (2019), 4 minutes pour GPT-4 (2023), environ 40 heures pour les meilleurs modèles de fin 2026. Nous l'affichons tel que publié, avec son équivalent en temps de travail (journée de 8 h, semaine de 40 h). Limites : les tâches sont surtout du logiciel ; les plus longues sont estimées plutôt que chronométrées ; les mesures de fin 2026 utilisent une batterie de tests élargie et ont une marge d'erreur très large.</p>
      <p><strong>2. Le niveau, comparé aux humains de son domaine</strong> (échelle HORIZON, de 1 à 6) :</p>
      <ul>${Object.entries(MODEL_LEVELS).map(([n, l]) => `<li><strong>N${n} · ${esc(l.label)}</strong> : ${esc(l.desc)}</li>`).join('')}</ul>
      <p>Le niveau est <strong>mesuré</strong> quand une comparaison directe avec des humains est publiée (examen, olympiade, classement face à des experts), <strong>estimé</strong> sinon, par analogie avec des modèles mesurés et d'après les résultats chiffrés publiés. Il est jugé dans le domaine du modèle : un modèle météo peut être au-delà de l'humain pendant qu'un robot peine comme un jeune enfant.</p>
      <p><strong>Sorties attendues</strong> : ${Object.values(EXPECTED_BASIS).map(b => `${esc(b.label)} (${esc(b.desc.charAt(0).toLowerCase() + b.desc.slice(1).replace(/\.$/, ''))})`).join(' · ')}. Chaque pronostic est daté au mois, techno-optimiste et motivé. Quand le modèle sort, l'entrée reste avec sa date réelle : on garde la trace de nos paris, réussis ou ratés.</p>
    </section>

    <section>
      <h2>Qui écrit ce site, et ses limites</h2>
      <p>Le contenu est sélectionné et rédigé par une IA, <strong>Claude</strong> (Anthropic), qui suit chaque jour une routine écrite dans le dépôt : recherche web domaine par domaine, notation, vérification sur une source primaire, puis publication. Aucun humain ne relit chaque entrée avant publication.</p>
      <ul>
        <li>La sélection dépend de ce que la recherche web fait remonter : une avancée importante mais peu couverte peut être ratée.</li>
        <li>La notation reste un jugement, même encadré par une grille ; elle est affichée pour être discutée.</li>
        <li>Un résumé peut simplifier à l'excès ou contenir une erreur : les sources primaires font foi, elles sont toujours liées.</li>
        <li>Les domaines où l'IA est elle-même acteur (IA, maths assistées par IA) demandent une vigilance particulière : le site n'est pas neutre par construction.</li>
        <li>Chaque objectif porte <strong>notre pronostic</strong> : une année cible, assumée et techno-optimiste, fondée sur les faits connus. Quand l'incertitude est grande, une fourchette plus large est donnée entre parenthèses. C'est un pari, pas une certitude.</li>
      </ul>
    </section>
  </article>`;
  return 'Méthode';
}
