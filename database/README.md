# Base MySQL

## Installation

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/create-user.sql
mysql -u root -p < database/seed.sql
```

Pour une base déjà installée, appliquer les migrations dans l'ordre. La migration `007_require-first-login-password-change.sql` marque les nouveaux comptes créés par l'administrateur et impose le remplacement du mot de passe à leur première connexion. Le backend applique automatiquement cette migration au démarrage si la colonne n'existe pas encore.

## Tables

`pastors` contient les informations privees de l'annuaire CBCA :

- `id`
- `nom`
- `degre`
- `poste`
- `telephone`
- `email`
- `date_affectation`

`users` servira au login simple de l'application.

`postes` contient les paroisses, postes ou departements que l'admin ajoute pour organiser l'annuaire.

Le seed cree uniquement le compte administrateur initial :

- utilisateur : `sagelusenge@gmail.com`
- mot de passe : `Bonsoirs`

## Recherche

Les index principaux sont :

- `idx_pastors_nom`
- `idx_pastors_degre`
- `idx_pastors_poste`
- `idx_pastors_degre_poste`
- `ftx_pastors_search`

Le futur backend pourra utiliser `LIKE 'terme%'` pour les recherches rapides prefixees, et `FULLTEXT` pour une recherche plus souple sur plusieurs mots.
