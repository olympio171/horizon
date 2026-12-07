# HORIZON — Spécification du projet

Site privé (moi + quelques potes) qui recense **uniquement les avancées scientifiques majeures** depuis le 1er janvier 2026, tous domaines confondus, avec un **statut de vérification** pour chaque entrée et un **tableau de bord des grands objectifs de l'humanité** (jauges, pourcentages, jalons).

Le site est mis à jour **chaque jour automatiquement** par une tâche Claude dans le cloud, qui suit `UPDATE.md`. Toute la logique de sélection est donc écrite dans les fichiers du dépôt, pas dans la tête de l'agent.

Langue du site : **français**. Les termes techniques anglais restent en anglais quand c'est l'usage (ex. "preprint", "benchmark", "Lean").

---

## 1. Stack technique (contraintes fermes)

- **HTML / CSS / JavaScript vanilla**. Aucun framework, aucune étape de build, aucune dépendance npm côté site.
- Les données sont dans des fichiers JSON chargés par `fetch()`.
- Graphiques et jauges en **SVG fait main** (pas de librairie).
- Routage par hash : `#/`, `#/chronologie`, `#/avancee/<id>`, `#/objectifs`, `#/objectif/<id>`, `#/ia`, `#/journal`, `#/methode`.
- Hébergement : **GitHub Pages** (branche `main`, racine du dépôt). Le site doit marcher tel quel depuis un sous-chemin (`https://<user>.github.io/<repo>/`) : uniquement des chemins **relatifs**.
- **Pas d'indexation** : `<meta name="robots" content="noindex, nofollow">` sur toutes les pages + `robots.txt` avec `Disallow: /`.
- Test local : `python -m http.server 8000` à la racine.
- Script de validation en Python : `scripts/validate.py` (stdlib uniquement).

### Arborescence attendue

```
/index.html
/robots.txt
/css/style.css
/js/app.js            (routeur + init)
/js/views/*.js        (une vue par page)
/js/components/*.js   (jauge, badge de statut, carte, filtres…)
/data/advances.json
/data/goals.json
/data/models.json
/data/updates.json
/scripts/validate.py
/backfill-progress.md
/CLAUDE.md
/SPEC.md
/UPDATE.md
/README.md
```

---

## 2. Les domaines (identifiants fixes)

| id | Libellé |
|---|---|
| `ia` | Intelligence artificielle (capacités, architectures, AGI) |
| `maths-info` | Mathématiques & informatique théorique |
| `crypto-securite` | Cryptographie & cybersécurité |
| `physique` | Physique fondamentale & cosmologie |
| `quantique` | Calcul & technologies quantiques |
| `biologie-sante` | Biologie, médecine, biotech, génétique |
| `longevite` | Vieillissement & longévité |
| `neuro` | Neurosciences & interfaces cerveau-machine |
| `energie` | Énergie (fusion, fission, solaire, batteries, réseaux) |
| `espace` | Spatial & astronomie |
| `materiaux-chimie` | Matériaux & chimie |
| `climat-environnement` | Climat & environnement |
| `robotique` | Robotique & systèmes autonomes |

---

## 3. Le filtre « MAJEUR » (le cœur du projet)

**Cible : 5 à 10 avancées par mois, tous domaines confondus.** C'est un filtre très sévère. En cas de doute, on n'ajoute pas.

### Grille de notation (sur 10)

| Critère | Points | Question |
|---|---|---|
| **Rupture** | 0–3 | Résout-il un problème ouvert depuis longtemps, est-ce une première mondiale, ou change-t-il un paradigme ? |
| **Ampleur** | 0–3 | À terme, combien de domaines, de personnes ou de technologies sont touchés ? |
| **Solidité** | 0–2 | Données publiées ? Preprint ? Revue par les pairs ? Réplication ou vérification indépendante ? |
| **Résonance experte** | 0–2 | Des spécialistes reconnus du domaine le jugent-ils important ? (Le battage médiatique ne compte pas.) |

- **Seuil d'entrée : score ≥ 7.**
- Si un mois a déjà **10 entrées ou plus**, une nouvelle entrée de ce mois exige un score **≥ 9**.
- Le détail de la note est stocké dans l'entrée (`score.breakdown`) pour qu'on puisse contester.

### Exclusions systématiques

- Lancements de produits, levées de fonds, valorisations, partenariats commerciaux.
- Gains incrémentaux sur un benchmark (+2 points sur un leaderboard n'est pas une avancée majeure).
- Communiqués sans données, annonces « dans les prochains mois ».
- Études sur souris présentées comme « guérison » sans changement de paradigme.
- Tout ce qui n'a qu'une source unique non primaire (un tweet, un agrégateur).

### Implication de l'IA (champ obligatoire)

`centrale` (l'IA a produit le résultat) · `partielle` (outil important) · `aucune` · `inconnue`.

---

## 4. Statuts de vérification

| id | Libellé | Couleur | Critère |
|---|---|---|---|
| `confirme` | Confirmé | vert | Revue par les pairs **et/ou** vérification indépendante par des experts crédibles, **ou** fait mesurable avéré (un lancement a eu lieu, un essai a publié ses résultats). |
| `revendique` | Revendiqué, en cours de vérification | orange | Annoncé par une organisation crédible avec preprint, données ou preuve publique, mais pas encore vérifié indépendamment. |
| `rumeur` | Rumeur | violet | Sources anonymes, rien de publié. **Admis seulement** si c'est largement couvert par une presse sérieuse (FT, NYT, Reuters, Nature News, Science…) **et** potentiellement historique. Maximum 1 à 2 par mois. |
| `refute` | Réfuté | gris barré | Démontré faux ou retiré. **On ne supprime jamais l'entrée** : elle reste, avec son historique. |

Chaque changement de statut ajoute une ligne à `status_history`. Le site affiche cet historique comme une mini-frise.

Exemple de référence (pour calibrer) : la réfutation de l'Exponential Time Hypothesis par OpenAI et Anthropic (annoncée le 26 octobre 2026) est `revendique` tant que le groupe Impagliazzo / Paturi / Williams n'a pas conclu. L'affirmation de Martin Shkreli selon laquelle OpenAI aurait prouvé P = BQP (4 décembre 2026) serait au mieux une `rumeur`, et probablement exclue, car elle n'a qu'une source peu fiable.

---

## 5. Modèle de données

### `data/advances.json`

```json
{
  "schema_version": 1,
  "advances": [
    {
      "id": "2026-10-26-refutation-eth",
      "title": "Réfutation de l'Exponential Time Hypothesis",
      "date": "2026-10-26",
      "added_at": "2026-12-05",
      "domains": ["maths-info", "ia"],
      "status": "revendique",
      "status_history": [
        { "date": "2026-10-26", "status": "revendique", "note": "Preprints + preuves Lean publiés ; revue Impagliazzo/Paturi/Williams en cours." }
      ],
      "ai_involvement": "centrale",
      "score": {
        "total": 9,
        "breakdown": { "rupture": 3, "ampleur": 2, "solidite": 2, "resonance": 2 }
      },
      "summary": "Résumé vulgarisé, 3 à 5 phrases, compréhensible par quelqu'un qui a le bac.",
      "why_major": "1 à 2 phrases : pourquoi ça mérite d'être ici.",
      "deep_dive": "Partie « Pour aller plus loin » : technique, chiffres, contexte historique, limites. Markdown léger (paragraphes, listes, **gras**, liens).",
      "caveats": "Ce qui reste incertain ou ce qui est souvent mal compris.",
      "numbers": [
        { "label": "Seuil où l'algorithme bat la force brute", "value": "≈ 10^126 variables (constante C = 3)" }
      ],
      "sources": [
        { "title": "…", "url": "https://…", "type": "primaire" },
        { "title": "…", "url": "https://…", "type": "presse" },
        { "title": "…", "url": "https://…", "type": "expert" }
      ],
      "goals_impacted": [
        { "goal_id": "p-vs-np", "note": "Ne tranche pas P vs NP, mais montre que les bornes conditionnelles étaient plus fragiles que prévu." }
      ],
      "tags": ["3-SAT", "complexité", "Lean"]
    }
  ]
}
```

Règles :
- `id` = `AAAA-MM-JJ-slug-court`, unique, jamais modifié.
- `date` = date de l'annonce ou de la publication, **pas** la date d'ajout.
- Au moins **1 source `primaire`** (article, preprint, annonce officielle, registre d'essai clinique, dépôt de code ou de preuve). Pour `rumeur`, la source primaire est l'article de presse d'origine.
- Tous les champs texte sont écrits **avec nos propres mots**. Aucune copie d'article ; au plus une citation de moins de 15 mots par source.

### `data/goals.json`

```json
{
  "schema_version": 1,
  "goals": [
    {
      "id": "kardashev-1",
      "name": "Civilisation de type I (Kardashev)",
      "domain": "civilisation",
      "category": "fou",
      "description": "Maîtriser une puissance d'environ 10^16 W, soit l'ordre de grandeur de l'énergie solaire reçue par la Terre.",
      "progress_mode": "metric",
      "metric": {
        "current_value": 0.73,
        "target_value": 1.0,
        "unit": "K (échelle de Sagan)",
        "formula": "K = (log10(P_watts) - 6) / 10",
        "extra": "Consommation actuelle ≈ 19–20 TW ; il faut environ ×500."
      },
      "progress_percent": 73,
      "status": "lointain",
      "milestones": [
        { "label": "…", "done": true, "date": "…", "weight": 1, "source": "https://…" }
      ],
      "justification": "Pourquoi ce pourcentage, en 2 à 4 phrases, avec chiffres.",
      "eta_estimate": "Fourchette subjective, explicitement présentée comme telle.",
      "last_updated": "2026-12-05",
      "history": [
        { "date": "2026-12-05", "percent": 73, "reason": "Valeur initiale." }
      ]
    }
  ]
}
```

#### Comment calculer le pourcentage (pour que ce ne soit pas « au feeling »)

- `progress_mode: "milestones"` (par défaut) : 4 à 8 jalons **factuels et datables**, chacun avec un poids. Pourcentage = somme des poids des jalons atteints / somme totale. Les jalons doivent aller du plus accessible au but final.
- `progress_mode: "metric"` : quand une grandeur mesurable existe (Kardashev, CO₂ atmosphérique, qubits logiques, espérance de vie en bonne santé…). On affiche la vraie valeur **et** la jauge.
  - Kardashev I / II / III : afficher K actuel et le facteur de puissance restant (×500, ×10^13, ×10^23…). La jauge de type I peut être `K / 1` mais l'interface doit afficher en clair le facteur restant, pour ne pas faire croire qu'on est presque arrivés.
- `status` : `atteint` · `imminent` (< 5 ans plausible) · `en-progres` · `lointain` · `speculatif` (on ne sait même pas si c'est possible).
- **Un pourcentage ne bouge que si une avancée ou un fait nouveau le justifie**, et on ajoute alors une ligne dans `history` avec un lien vers l'avancée.

#### Catégories d'objectifs

`realiste` (plausible avant 2040) · `ambitieux` (plausible ce siècle) · `fou` (plusieurs siècles ou plus) · `ridicule` (peut-être impossible, mais on le suit pour le fun).

#### Liste de départ (à compléter si un manque est évident, jamais à réduire)

- **Longévité** : longevity escape velocity (LEV) ; premier médicament approuvé avec le vieillissement comme indication ; reprogrammation épigénétique partielle en essai humain ; +10 ans d'espérance de vie en bonne santé démontrés chez l'humain ; rajeunissement systémique d'un mammifère ; immortalité biologique (`ridicule`).
- **Santé** : guérison de la majorité des cancers ; guérison fonctionnelle du VIH à grande échelle ; Alzheimer stoppé ou inversé ; xénogreffes ou organes bio-imprimés de routine ; éradication du paludisme.
- **IA** : AGI (avec une définition opérationnelle explicite et la source de cette définition) ; IA qui résout un problème du millénaire ; IA chercheuse autonome sur un cycle complet (hypothèse → expérience → publication acceptée) ; superintelligence.
- **Maths & informatique** : P vs NP résolu ; hypothèse de Riemann ; les 6 problèmes du millénaire restants (jauge = n résolus / 6) ; statut de l'ETH.
- **Crypto & quantique** : ordinateur quantique tolérant aux fautes utile ; RSA-2048 cassé en pratique (par n'importe quel moyen) ; migration mondiale vers la crypto post-quantique.
- **Physique** : nature de la matière noire identifiée ; théorie de la gravité quantique confirmée expérimentalement ; théorie du tout.
- **Énergie** : fusion avec gain net à l'échelle centrale ; première centrale à fusion raccordée au réseau ; supraconducteur à température ambiante et pression ambiante ; électricité mondiale à 90 % bas carbone.
- **Espace** : base lunaire habitée en permanence ; premiers humains sur Mars ; colonie autosuffisante sur Mars ; sonde interstellaire lancée ; biosignature extraterrestre confirmée ; premier contact (`ridicule`) ; voyage plus rapide que la lumière (`ridicule`).
- **Neuro** : interface cerveau-machine haut débit grand public ; connectome humain complet ; mind uploading (`ridicule`).
- **Robotique** : robot humanoïde domestique généraliste en vente ; conduite autonome de niveau 5.
- **Climat** : CO₂ atmosphérique en baisse durable ; capture directe du carbone à l'échelle de la gigatonne par an.
- **Civilisation** : Kardashev I ; Kardashev II ; Kardashev III (`ridicule`) ; sphère de Dyson (`ridicule`).

Pour chaque objectif, faire des recherches web pour fixer des jalons **réels** avec sources. Aucun jalon inventé.

### `data/updates.json`

Journal des exécutions qui ont modifié quelque chose :

```json
{
  "runs": [
    {
      "date": "2026-12-06",
      "type": "quotidien",
      "added": ["2026-12-05-…"],
      "status_changes": [{ "id": "…", "from": "revendique", "to": "confirme" }],
      "goals_changed": ["…"],
      "note": "1 à 2 phrases."
    }
  ]
}
```

---

### 5 bis. `data/models.json` : les modèles d'IA

Les sorties de modèles d'IA ne sont **pas** des avancées (`advances.json` les exclut, SPEC §3) : elles ont leur propre fichier, pour que n'importe qui puisse situer « à quel point » une IA est forte.

```json
{
  "schema_version": 1,
  "last_updated": "2026-12-07",
  "models": [
    {
      "id": "gpt-6-astra",
      "name": "GPT-6 Astra",
      "org": "OpenAI",
      "date": "2026-09-03",
      "kind": "generaliste",
      "field": "Langage, code & science",
      "open_weights": false,
      "reference": false,
      "level": 5,
      "level_basis": "mesure",
      "horizon_hours": 40,
      "summary": "1 à 2 phrases.",
      "highlight": "Le fait qui marque, avec un chiffre sourcé.",
      "advance_ids": [],
      "goal_ids": ["ia-autonomie-mois"],
      "sources": [{ "title": "…", "url": "https://…", "type": "primaire" }]
    }
  ],
  "expected": [
    {
      "id": "gpt-7",
      "name": "GPT-7",
      "org": "OpenAI",
      "eta": "2027-09",
      "basis": "pari",
      "expect": "Ce qu'on en attend, en une phrase.",
      "reason": "Pourquoi cette date.",
      "goal_ids": [],
      "sources": [],
      "released": { "date": "2027-09-14", "model_id": "gpt-7" }
    }
  ]
}
```

**Deux échelles, pour les non-spécialistes :**

1. **Horizon temporel** (`horizon_hours`) : durée d'une tâche d'expert humain que le modèle mène seul à bien une fois sur deux, telle que mesurée par METR. Seulement si METR l'a publiée (source METR obligatoire), sinon `null`. Le graphique est logarithmique et projette la tendance (doublement tous les 3,61 mois, rapport METR T4 2026).
2. **Niveau** (`level`, 1 à 6), comparé aux humains **dans le domaine du modèle** : 1 jeune enfant, 2 collégien, 3 bon étudiant, 4 expert, 5 élite mondiale, 6 au-delà de l'humain. `level_basis` vaut `mesure` si un résultat publié le place (ex. médaille d'or aux olympiades, score humain dépassé), sinon `estime` (jugement éditorial, affiché comme tel).

**Règles :**
- On ajoute les modèles **de frontière** (généralistes des grands labos et meilleurs modèles à poids ouverts) et les **spécialistes marquants** (science, météo, robotique, biologie…). Pas les variantes mineures.
- `kind` : `generaliste` ou `specialiste`. `reference: true` pour les repères d'avant 2026 (AlphaGo, GPT-4…).
- **Retrait** : quand un labo retire (ou annonce retirer) un modèle, on ajoute `"retired": { "date", "note", "replaced_by"?, "sources" }` (source primaire obligatoire, date éventuellement future si elle est annoncée). La fiche reste ; l'interface affiche « retrait le … » puis « retiré le … ».
- Chaque modèle a au moins une source `primaire` (annonce du labo, fiche technique, article).
- **Sorties attendues** : `eta` au mois près (`AAAA-MM`), `basis` = `annonce` (date ou existence annoncée par le labo, source obligatoire), `rumeur` (source obligatoire) ou `pari` (notre pronostic techno-optimiste, raison obligatoire). Quand le modèle sort, on remplit `released` et **on garde l'entrée** : on voit si le pari était bon.


## 6. Interface

**Ambiance** : sombre, « tableau de bord d'observatoire / centre de contrôle de mission ». Élégant, lisible, pas de gadget. Typo soignée (Google Fonts autorisé, 2 familles maximum). Le design ne doit pas ressembler à un template générique.

**Thème nuit** : bouton jour / nuit dans la barre du haut. Par défaut, le site suit le réglage clair/sombre de l'appareil ; un choix explicite est mémorisé dans le navigateur (`localStorage`). En nuit, seules les variables de couleur changent (encre claire sur fond bleu nuit, étoiles au-dessus de l'horizon de l'accueil).

**Mobile d'abord** : mes potes le consulteront surtout sur téléphone.

### Pages

1. **Accueil `#/`**
   - Bandeau de compteurs : avancées depuis le 1er janvier 2026, ce mois-ci, nombre de « revendiqué » en attente, objectifs ayant progressé ce mois.
   - Les 5 dernières avancées (cartes).
   - Bloc « **À surveiller** » : toutes les entrées `revendique` et `rumeur`, triées par date.
   - Mini-graphique SVG : nombre d'avancées par mois, empilées par domaine.
   - Aperçu des 6 objectifs qui ont le plus bougé récemment.

2. **Chronologie `#/chronologie`**
   - Liste antichronologique groupée par mois.
   - Filtres combinables : domaine(s), statut(s), implication IA, score minimal. Recherche texte (titre, résumé, tags).
   - Les filtres sont reflétés dans l'URL (`#/chronologie?domaine=energie&statut=confirme`) pour pouvoir partager un lien filtré.

3. **Fiche avancée `#/avancee/<id>`**
   - Titre, date, domaines, badge de statut, score avec détail au survol ou au tap.
   - Résumé vulgarisé, puis « Pourquoi c'est majeur ».
   - Encadré chiffres clés.
   - **« Pour aller plus loin »** : section repliée par défaut (`<details>`), avec `deep_dive` et `caveats`.
   - Historique des statuts en mini-frise.
   - Objectifs impactés (liens).
   - Sources, groupées par type.

4. **Objectifs `#/objectifs`**
   - Grille de cartes avec **jauge** (anneau ou barre SVG animée), pourcentage, statut, catégorie.
   - Filtres par domaine et par catégorie, tri par % / par progression récente / alphabétique.
   - Un en-tête « vue d'ensemble » : jauge moyenne par domaine.

5. **Fiche objectif `#/objectif/<id>`**
   - Grande jauge, valeur métrique s'il y en a une, liste des jalons (cochés ou non, datés, sourcés), justification, estimation d'échéance (affichée clairement comme subjective), historique du pourcentage (petit graphique SVG en escalier), avancées liées.

6. **Journal `#/journal`** : rendu de `updates.json`.

6 bis. **IA `#/ia`** : « L'IA en ordres de grandeur ». Chiffres clés, graphique de l'horizon temporel avec projection, échelle des niveaux, sorties 2026 (filtres généralistes / spécialistes / poids ouverts, lien direct `#/ia?m=<id>`), sorties attendues, repères historiques, avancées liées à l'IA. L'accueil, la page Objectifs et les fiches objectif en reprennent des morceaux (graphique, prochaines sorties, modèles liés).

7. **Méthode `#/methode`** : explique la grille « majeur », les statuts, le calcul des jauges, et le fait que le contenu est sélectionné et rédigé par une IA (Claude), avec ses limites. Ajouter une ligne : « Les pourcentages des objectifs sont des estimations, pas des prédictions. »

### Composants réutilisables

`StatusBadge`, `DomainChip`, `Gauge` (anneau + barre), `AdvanceCard`, `GoalCard`, `Filters`, `SparkBars` (histogramme SVG), `Timeline`.

### Qualité

- Zéro erreur console.
- Gestion propre du chargement et des erreurs de `fetch` (message lisible si un JSON est cassé).
- Accessible : contrastes AA, navigation clavier, `aria-label` sur les jauges (« 73 % »).
- Performance : pas plus de ~150 Ko hors polices.

---

## 7. Remplissage initial (backfill) : du 1er janvier 2026 à aujourd'hui

**Travailler mois par mois** et tenir `backfill-progress.md` à jour, pour pouvoir reprendre après une coupure (limite d'usage, crash) sans rien refaire.

Pour chaque mois :
1. Recherche web par domaine (2 à 3 requêtes par domaine), plus un balayage de sources de référence : Nature News, Science, Quanta Magazine, New Scientist, Ars Technica, MIT Technology Review, blogs de recherche des grands labos IA, NASA/ESA, communiqués FDA/EMA, ITER et entreprises de fusion, arXiv.
2. Lister les candidats, les noter avec la grille, garder les 5 à 10 meilleurs avec un score ≥ 7.
3. **Vérifier chaque candidat sur une source primaire** (WebFetch) : date exacte, chiffres, statut actuel. Le statut doit refléter la situation **d'aujourd'hui**, pas celle du jour de l'annonce : une annonce de mars confirmée en juin est `confirme`, avec les deux lignes dans `status_history`.
4. Écrire les entrées, lancer `python scripts/validate.py`, commit `backfill: 2026-MM (+N)`.
5. Cocher le mois dans `backfill-progress.md`.

Après le dernier mois : construire `goals.json` (recherches pour les jalons), lier les avancées aux objectifs, valider, commit.

**Interdit** : inventer une avancée, une date, un chiffre ou une URL. Si une info n'est pas vérifiable, on baisse le statut ou on exclut.

---

## 8. `scripts/validate.py`

Vérifie au minimum :
- JSON valide pour les trois fichiers.
- `id` uniques ; format `AAAA-MM-JJ-…`.
- Champs obligatoires présents et non vides.
- `status` ∈ {confirme, revendique, rumeur, refute} ; `domains` ⊂ liste fixe ; `ai_involvement` valide.
- `score.total` = somme du `breakdown` ; total ≥ 7.
- Au moins une source `primaire` ; toutes les URL en `https://`.
- Le dernier élément de `status_history` correspond à `status`.
- Chaque `goal_id` référencé existe dans `goals.json`.
- Objectifs : 0 ≤ `progress_percent` ≤ 100 ; en mode `milestones`, le % est cohérent avec les poids des jalons (tolérance ±1).
- Avertissement (pas une erreur) si un mois dépasse 12 entrées ou a moins de 3 entrées.

Code de sortie ≠ 0 en cas d'erreur.
