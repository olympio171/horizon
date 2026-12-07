# HORIZON

Observatoire privé des **avancées scientifiques majeures** depuis le 1er janvier 2026, avec un statut de vérification pour chaque entrée, et tableau de bord des **grands objectifs de l'humanité** (jauges, jalons sourcés).

- Site : https://olympio171.github.io/horizon/ (non indexé : `noindex` + `robots.txt`)
- Spécification : [`SPEC.md`](SPEC.md) · Routine quotidienne : [`UPDATE.md`](UPDATE.md) · Consignes agent : [`CLAUDE.md`](CLAUDE.md)
- Remplissage initial : [`backfill-progress.md`](backfill-progress.md)

## Lancer en local

```bash
python -m http.server 8000     # Windows : py -m http.server 8000
# puis ouvrir http://localhost:8000
python scripts/validate.py     # validation des données
```

Aucune dépendance : HTML, CSS et JavaScript (modules ES) servis tels quels. Les données sont dans `data/*.json`.

## Fonctionnement

Le contenu est sélectionné et rédigé par une IA (Claude) qui applique la grille « majeur » de `SPEC.md` §3. La routine quotidienne de `UPDATE.md` est prévue pour une tâche planifiée (pas encore configurée au 5 décembre 2026) : chercher les nouveautés, revoir les entrées « revendiqué » et « rumeur », mettre à jour les jauges si un fait le justifie, valider, puis pousser sur `main` (GitHub Pages redéploie).

Les pourcentages des objectifs sont des estimations, pas des prédictions.

## Choix prudents et décisions prises sans demander

Consigne reçue : ne poser aucune question et, en cas de doute, prendre l'option la plus prudente. Décisions notées ici :

- **Identité git** : commits signés `olympio171` avec l'adresse *noreply* GitHub (aucune adresse e-mail personnelle publiée dans l'historique d'un dépôt public).
- **Dépôt public, site non indexé** : le dépôt est public comme demandé (nécessaire pour GitHub Pages gratuit). Le site porte `noindex, nofollow` et `robots.txt` interdit tout ; cela n'empêche pas quelqu'un qui a le lien de le lire. Rien de privé n'y figure.
- **Filtre strict, mois maigres** : la grille de `SPEC.md` §3 a été appliquée telle quelle (score ≥ 7, et « en cas de doute, on n'ajoute pas »). Résultat : 24 avancées pour 2026, souvent 1 à 3 par mois, et aucune en août ni du 1er au 5 décembre. Plutôt que d'atteindre la cible de 5 à 10 par mois avec des entrées faibles, nous avons préféré des mois maigres ; `validate.py` le signale en avertissement, pas en erreur. Les candidats écartés sont notés mois par mois dans le journal (`data/updates.json`).
- **Exclusions notables** : résultats chez la souris ou précliniques (CAR-T GPNMB…), essais de phase 1 ou sur un seul patient (pont neuronal de Feinstein, rein de porc de 271 jours), lancements et produits (télescope Roman, modèles d'IA), autorisations de mise sur le marché (le daraxonrasib, déjà couvert en mai), prix et distinctions (Nobel, médaille Fields), publications de données (Gaia DR4). L'essai PM359 d'édition primaire (NEJM) a été écarté car publié en décembre 2025.
- **Revendications non vérifiées** : la preuve de la double couverture par cycles, Navier–Stokes et la réfutation de l'ETH restent « revendiqué » tant que des experts indépendants n'ont pas conclu (pour l'ETH, comme le prévoit l'exemple de `SPEC.md`). La revendication P = BQP de Martin Shkreli (4 décembre) est exclue : ni données vérifiables ni examen d'experts.
- **Hypothèse de Riemann « confirmée »** : la preuve n'a pas de version lisible ni de relecture par les pairs, mais elle est certifiée par la Lean FRO et la Mathlib Initiative et acceptée par plusieurs vérificateurs indépendants ; cela correspond à « vérification indépendante d'experts » (`SPEC.md` §4). Les limites sont écrites dans l'entrée. La jauge « problèmes du millénaire » la compte comme résolue (1/6) ; le Clay Institute, lui, ne s'est pas prononcé.
- **Dates incertaines** : quand les sources divergent d'un jour (ex. conjecture jacobienne annoncée le 19 ou le 20 juillet), nous retenons la date de la source primaire la plus directe et signalons l'écart dans l'entrée.
- **Historique des jauges** : les objectifs ont été créés le 5 décembre 2026. Leur point de départ au 1er janvier 2026 est reconstitué à partir des jalons datés, puis chaque jalon atteint en 2026 ajoute une ligne d'historique, reliée à l'avancée correspondante quand elle existe.
- **Sources des jalons** : chaque jalon atteint a une source vérifiée en ligne (article, communiqué officiel, ou à défaut une page Wikipédia pour des faits historiques bien établis). Les jalons futurs (critères) n'ont souvent pas de source ; `validate.py` les résume en un avertissement.
- **AGI** : définition opérationnelle de Hendrycks et al. (« A Definition of AGI », 2025) ; la jauge reprend le dernier score publié (57 %, GPT-5) et ne bougera qu'avec une nouvelle évaluation publiée selon cette méthode.
- **Pronostics assumés** (demande du 5 décembre 2026) : chaque objectif affiche une année cible techno-optimiste, avec une fourchette entre parenthèses quand l'incertitude est grande. Ce sont des paris fondés sur les faits ; les statuts des avancées et les pourcentages des jauges restent, eux, stricts et sourcés.
- **Kardashev II et III** : la jauge suit K / cible comme pour le type I, mais l'interface affiche en clair le facteur de puissance restant (≈ ×5·10¹² et ×5·10²²) pour ne pas suggérer une proximité trompeuse.
- **CO₂ en baisse durable** : suivi par jalons plutôt que par une grandeur, car une jauge « taux de croissance → 0 » n'a pas de borne naturelle ; la concentration actuelle est donnée dans la justification.
- **Modèles d'IA séparés des avancées** (demande du 7 décembre 2026) : une sortie de modèle n'est pas une « avancée majeure » au sens de la grille ; les modèles ont donc leur propre fichier (`data/models.json`) et leur page `#/ia`. Une avancée faite *avec* un modèle (problème d'Erdős, conjecture jacobienne…) reste une avancée, reliée au modèle.
- **Niveau d'intelligence** : l'échelle 1 à 6 est un repère pour le grand public, pas une mesure scientifique. Il est marqué « mesuré » seulement si un résultat publié le place ; sinon « estimé » (jugement éditorial, affiché comme tel). On juge le modèle dans son propre domaine : un modèle météo de niveau 6 n'est pas « plus intelligent » qu'un généraliste de niveau 5.
- **Horizon METR** : on n'affiche que les valeurs publiées par METR. Les mesures de fin 2026 (GPT-6 Astra, Opus 5.5 ≈ 40 h) viennent d'une batterie de tests élargie avec une marge d'erreur énorme (de 12 h à plus de 1 000 h) ; c'est écrit sous le graphique. Les modèles sans mesure METR n'ont pas d'horizon.
- **Sorties attendues** : seul Grok 5 est annoncé par son labo ; les autres sont nos paris, présentés comme tels, au mois près. Une entrée n'est jamais supprimée quand le modèle sort, pour qu'on voie si le pari était bon.
- **Objectif « IA autonome sur un mois de travail »** : créé le 7 décembre 2026, historique reconstitué depuis les mesures METR datées (1 minute, 1 heure, 8 heures, 40 heures).
- **Thème nuit** (demande du 7 décembre 2026) : par défaut, le site suit le réglage clair/sombre du téléphone ou de l'ordinateur ; le bouton « Nuit / Jour » impose un choix, mémorisé sur cet appareil seulement (aucun cookie, rien n'est envoyé).
- **Liens 403** : certains éditeurs (Science, NEJM, PNAS, Wiley, APS) bloquent les robots. `validate.py --check-urls` les signale en avertissement ; leurs DOI ont été vérifiés via l'API de doi.org et Crossref.

## Ce qui reste à faire

- Configurer la tâche planifiée qui exécute `UPDATE.md` chaque jour.
- Suivre les revendications en attente : ETH (groupe Impagliazzo–Paturi–Williams), Navier–Stokes (Clay Institute, critique de la formalisation), double couverture par cycles, architecture Pinnacle pour RSA-2048.
- Sourcer davantage de jalons futurs et réévaluer les poids des jalons au fil des faits.

