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

Le contenu est sélectionné et rédigé par une IA (Claude) qui applique la grille « majeur » de `SPEC.md` §3. Une tâche Claude dans le cloud suit `UPDATE.md` chaque jour : elle cherche les nouveautés, revoit les entrées « revendiqué » et « rumeur », met à jour les jauges si un fait le justifie, valide, puis pousse sur `main` (GitHub Pages redéploie).

Les pourcentages des objectifs sont des estimations, pas des prédictions.

## Choix prudents et décisions prises sans demander

Consigne reçue : ne poser aucune question et, en cas de doute, prendre l'option la plus prudente. Décisions notées ici :

- **Identité git** : commits signés `olympio171` avec l'adresse *noreply* GitHub (aucune adresse e-mail personnelle publiée dans l'historique d'un dépôt public).
- **Dépôt public, site non indexé** : le dépôt est public comme demandé (nécessaire pour GitHub Pages gratuit). Le site porte `noindex, nofollow` et `robots.txt` interdit tout ; cela n'empêche pas quelqu'un qui a le lien de le lire. Rien de privé n'y figure.
