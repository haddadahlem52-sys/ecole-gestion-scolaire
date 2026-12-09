# Architecture SaaS multi-écoles – première itération

## Règle d'isolation

- Les utilisateurs ordinaires ont un `school_id` non nul.
- Le compte `superadmin` est global et son `school_id` est nul.
- Le serveur déduit l'école de `$_SESSION['user']['school_id']`; aucun endpoint métier ne doit accepter le `school_id` du navigateur comme autorité.
- Les requêtes des endpoints métier doivent toujours inclure `WHERE school_id = :session_school_id`.
- Les identifiants de relations reçus du client (classe, parent, enseignant, etc.) doivent être revalidés dans la même école avant insertion ou modification.

## Routes de cette itération

`api/routes.php` fournit les premières routes d'authentification, de gestion des écoles par le Super Admin, de résumé et d'élèves. Les autres tables sont présentes dans le schéma, mais leurs contrôleurs CRUD et politiques d'accès ne sont pas encore implémentés.

## Tests manuels à effectuer

1. Se connecter comme `directeur_a`, appeler `GET /api/students` : uniquement les élèves A.
2. Appeler `GET /api/students/{id}` avec l'identifiant d'un élève B : réponse 404.
3. Se connecter comme `directeur_b` et refaire les vérifications dans l'autre sens.
4. Un parent ne doit obtenir que les élèves rattachés à son compte parent.
5. Un directeur doit recevoir 403 sur `/api/superadmin/schools`.
6. Un Super Admin peut lister et créer des écoles, mais ne peut pas utiliser les routes métier nécessitant un contexte d'école.

## Limites connues

L'isolation est appliquée dans les routes API présentes, pas encore à l'ensemble des futurs endpoints. Il faut également ajouter des clés étrangères composites (incluant `school_id`) ou une validation systématique des relations pour empêcher toute relation inter-écoles au niveau base de données.
