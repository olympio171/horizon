// Méthode : grille, statuts, calcul des jauges, rôle de l'IA et limites.
import { STATUSES, GOAL_CATEGORIES, GOAL_STATUSES } from '../data.js';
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
