// Constantes du projet (SPEC.md §2, §3, §4, §5) et chargement des données.

export const DOMAINS = {
  'ia': { label: 'Intelligence artificielle', short: 'IA', color: '#2a5bd7' },
  'maths-info': { label: 'Mathématiques & informatique théorique', short: 'Maths & info', color: '#7b3fc4' },
  'crypto-securite': { label: 'Cryptographie & cybersécurité', short: 'Crypto & sécu', color: '#c2337a' },
  'physique': { label: 'Physique fondamentale & cosmologie', short: 'Physique', color: '#0b8a94' },
  'quantique': { label: 'Calcul & technologies quantiques', short: 'Quantique', color: '#4b3fb0' },
  'biologie-sante': { label: 'Biologie, médecine, biotech, génétique', short: 'Bio & santé', color: '#16824a' },
  'longevite': { label: 'Vieillissement & longévité', short: 'Longévité', color: '#6a8f00' },
  'neuro': { label: 'Neurosciences & interfaces cerveau-machine', short: 'Neuro', color: '#d4572a' },
  'energie': { label: 'Énergie (fusion, fission, solaire, batteries, réseaux)', short: 'Énergie', color: '#c99300' },
  'espace': { label: 'Spatial & astronomie', short: 'Espace', color: '#1f78b4' },
  'materiaux-chimie': { label: 'Matériaux & chimie', short: 'Matériaux', color: '#9a6024' },
  'climat-environnement': { label: 'Climat & environnement', short: 'Climat', color: '#0d7f66' },
  'robotique': { label: 'Robotique & systèmes autonomes', short: 'Robotique', color: '#b8401c' }
};

// Domaines supplémentaires utilisés uniquement par les objectifs.
export const GOAL_DOMAINS = {
  ...DOMAINS,
  'sante': { label: 'Santé', short: 'Santé', color: '#16824a' },
  'civilisation': { label: 'Civilisation', short: 'Civilisation', color: 'var(--ink)' }
};

export const STATUSES = {
  confirme: { label: 'Confirmé', short: 'Confirmé', desc: 'Revu par les pairs, vérifié indépendamment ou fait mesurable avéré.' },
  revendique: { label: 'Revendiqué, en cours de vérification', short: 'Revendiqué', desc: 'Annoncé avec preprint, données ou preuve publique ; pas encore vérifié indépendamment.' },
  rumeur: { label: 'Rumeur', short: 'Rumeur', desc: 'Rien de publié ; largement couvert par une presse sérieuse et potentiellement historique.' },
  refute: { label: 'Réfuté', short: 'Réfuté', desc: 'Démontré faux ou retiré. L\'entrée reste, avec son historique.' }
};

export const AI_INVOLVEMENT = {
  centrale: 'IA centrale',
  partielle: 'IA partielle',
  aucune: 'Sans IA',
  inconnue: 'IA : inconnue'
};

export const SCORE_PARTS = {
  rupture: { label: 'Rupture', max: 3 },
  ampleur: { label: 'Ampleur', max: 3 },
  solidite: { label: 'Solidité', max: 2 },
  resonance: { label: 'Résonance experte', max: 2 }
};

export const GOAL_CATEGORIES = {
  realiste: { label: 'Réaliste', desc: 'plausible avant 2040' },
  ambitieux: { label: 'Ambitieux', desc: 'plausible ce siècle' },
  fou: { label: 'Fou', desc: 'plusieurs siècles ou plus' },
  ridicule: { label: 'Ridicule', desc: 'peut-être impossible, suivi pour le fun' }
};

export const GOAL_STATUSES = {
  atteint: 'Atteint',
  imminent: 'Imminent',
  'en-progres': 'En progrès',
  lointain: 'Lointain',
  speculatif: 'Spéculatif'
};

// Échelle HORIZON des modèles d'IA : à quel niveau humain le modèle se compare dans son domaine.
export const MODEL_LEVELS = {
  1: { label: 'Jeune enfant', desc: 'Gestes ou phrases simples, erreurs fréquentes.' },
  2: { label: 'Collégien', desc: 'Écrit et répond correctement aux questions courantes, raisonnement fragile.' },
  3: { label: 'Bon étudiant', desc: 'Réussit des examens difficiles, comme celui du barreau.' },
  4: { label: 'Expert', desc: 'Niveau doctorat dans sa spécialité, travail professionnel fiable.' },
  5: { label: 'Élite mondiale', desc: 'Rivalise avec les meilleurs humains et produit des résultats nouveaux.' },
  6: { label: "Au-delà de l'humain", desc: 'Fait mieux que tout humain dans son domaine.' }
};

export const MODEL_KINDS = {
  generaliste: 'Généraliste',
  specialiste: 'Spécialiste'
};

// D'où vient une sortie attendue.
export const EXPECTED_BASIS = {
  annonce: { label: 'Annoncé', desc: 'Le labo a annoncé le modèle, sans date de sortie tenue.' },
  rumeur: { label: 'Rumeur', desc: "Rien d'officiel, mais une presse sérieuse en parle." },
  pari: { label: 'Notre pari', desc: "Rien d'annoncé : pronostic techno-optimiste fondé sur le rythme des sorties." }
};

export const SOURCE_TYPES = {
  primaire: 'Sources primaires',
  presse: 'Presse',
  expert: 'Avis d\'experts'
};

async function fetchJson(path) {
  let res;
  try {
    res = await fetch(path, { cache: 'no-cache' });
  } catch (e) {
    throw new Error(`Impossible de joindre ${path} (réseau indisponible ?).`);
  }
  if (!res.ok) throw new Error(`${path} : réponse HTTP ${res.status}.`);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`${path} n'est pas un JSON valide : ${e.message}`);
  }
}

export async function loadData() {
  const [a, g, u, md] = await Promise.all([
    fetchJson('data/advances.json'),
    fetchJson('data/goals.json'),
    fetchJson('data/updates.json'),
    fetchJson('data/models.json')
  ]);
  const advances = (a.advances || []).slice().sort((x, y) => y.date.localeCompare(x.date) || y.id.localeCompare(x.id));
  const goals = g.goals || [];
  // Plus récent d'abord ; à date égale, la dernière exécution ajoutée passe devant.
  const runs = (u.runs || []).map((r, i) => ({ r, i }))
    .sort((x, y) => y.r.date.localeCompare(x.r.date) || y.i - x.i).map(x => x.r);
  const advById = new Map(advances.map(x => [x.id, x]));
  const goalById = new Map(goals.map(x => [x.id, x]));
  // Index inverse : objectif -> avancées liées.
  const advByGoal = new Map();
  for (const adv of advances) {
    for (const gi of adv.goals_impacted || []) {
      if (!advByGoal.has(gi.goal_id)) advByGoal.set(gi.goal_id, []);
      advByGoal.get(gi.goal_id).push({ advance: adv, note: gi.note });
    }
  }
  // Modèles d'IA : du plus récent au plus ancien ; sorties attendues : de la plus proche à la plus lointaine.
  const models = (md.models || []).slice().sort((x, y) => y.date.localeCompare(x.date) || x.name.localeCompare(y.name));
  const expected = (md.expected || []).slice().sort((x, y) => x.eta.localeCompare(y.eta) || x.name.localeCompare(y.name));
  const modelById = new Map(models.map(x => [x.id, x]));
  // Index inverse : objectif -> modèles et sorties attendues liés.
  const modelsByGoal = new Map();
  for (const m of [...models, ...expected]) {
    for (const gid of m.goal_ids || []) {
      if (!modelsByGoal.has(gid)) modelsByGoal.set(gid, []);
      modelsByGoal.get(gid).push(m);
    }
  }
  return { advances, goals, runs, advById, goalById, advByGoal, models, expected, modelById, modelsByGoal };
}
