# School SaaS – multi-school foundation

This delivery keeps the existing French school-management frontend and adds a PHP 8.1+ / MySQL multi-tenant backend foundation. It is an academic prototype, not a production-ready SaaS.

## What is implemented

- **Tenant model:** `schools` is the tenant registry. Each ordinary user belongs to one school through `users.school_id`; the global Super Admin has a `NULL` school.
- **Tenant-owned data:** classes, students, teachers, parents, subjects, rooms, timetable slots, assessments, grades, payments, attendance, homework and messages all carry `school_id`.
- **Authentication:** PHP sessions, `password_hash()` / `password_verify()`, session ID regeneration, role checks and suspended-school login blocking.
- **Super Admin:** list schools, create a school together with its director account, and change a school's status (`trial`, `active`, `suspended`).
- **School portal API:** school-scoped class and student listing/creation, student detail, parent restriction to linked children, and tenant-scoped dashboard summary.
- **Audit trail:** login/logout and key school/student/class actions are written to `audit_logs`.
- **Demo data:** two independent demo schools with different directors and student records.

## Important architecture decision

The server takes the tenant ID from the authenticated PHP session. It does **not** trust a `school_id` sent by the browser. Student/class/parent references are checked against the current school before inserting a student. A Super Admin is not allowed to call school-scoped endpoints without selecting a tenant context. Do not add a new tenant-owned endpoint without repeating these checks.

The existing `public/index.html` and its JavaScript are retained, but the old school portal still uses browser `localStorage`; it has **not** yet been migrated to these API endpoints. The separate `public/superadmin.html` is connected to the backend. Other academic modules have database tables but not complete CRUD APIs/UI integration yet.

## XAMPP installation

1. Extract the ZIP. Copy the `ecole-gestion-scolaire` folder into `C:\xampp\htdocs\`.
2. Start Apache and MySQL in XAMPP.
3. Open `http://localhost/phpmyadmin`, choose **Import**, and import `database/schema.sql`.
4. Check `api/config/database.php`. Default XAMPP settings are host `127.0.0.1`, database `ecole_saas`, user `root`, empty password.
5. Open Command Prompt and run:

   ```bat
   C:\xampp\php\php.exe C:\xampp\htdocs\ecole-gestion-scolaire\database\seed.php
   ```

6. Test the API: `http://localhost/ecole-gestion-scolaire/api/health`.
7. Open the Super Admin panel: `http://localhost/ecole-gestion-scolaire/public/superadmin.html`.

## Demo accounts

| Role | Username | Password |
|---|---|---|
| Super Admin | `superadmin` | `ChangeMe!2026` |
| Director – School A | `directeur_a` | `EcoleA!2026Demo` |
| Director – School B | `directeur_b` | `EcoleB!2026Demo` |

Demo schools are seeded as active. Newly created schools start in `trial`; trial accounts can sign in. Suspended schools cannot sign in. Change demo passwords before any public deployment.

## API routes

| Method | Route | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |
| POST | `/api/auth/logout` | Authenticated |
| GET / POST | `/api/superadmin/schools` | Super Admin |
| PATCH | `/api/superadmin/schools/{id}/status` | Super Admin |
| GET / POST | `/api/classes` | School user / school admin |
| GET / POST | `/api/students` | Admin, parent/accountant read; admin create |
| GET | `/api/students/{id}` | Admin, parent, accountant |
| GET | `/api/dashboard/summary` | Admin, accountant, Super Admin |

## Manual isolation test (required before presentation)

1. Sign in as `directeur_a`; `GET /api/students` should show only A students.
2. Copy an ID from a B student and request `GET /api/students/{B_ID}` while signed in as A. It must return 404.
3. Sign in as `directeur_b`; the inverse test must also return 404.
4. Try `GET /api/superadmin/schools` as a director. It must return 403.
5. Try `POST /api/students` with a `class_id` belonging to the other school. It must return 422.
6. Suspend a school as Super Admin, then try logging in as its director. Login must be rejected.

For API tests, use Postman/Thunder Client or browser devtools. Keep cookies enabled between login and the following request.

## Known limitations – do not present these as completed

- The legacy school portal is not yet connected to MySQL; it still uses `localStorage`.
- Only the routes listed above are implemented. Other tables are schema groundwork, not finished modules.
- No production deployment, cloud hosting, payment gateway, automated backup, full BI dashboard, full CSRF strategy, automated integration suite or independent security audit is included.
- The current database uses application-level tenant checks on implemented routes. Before production, add composite foreign keys that include `school_id` to every tenant-owned relationship, robust CSRF protection, rate limiting, password reset, secrets management, HTTPS, backups and full cross-tenant penetration tests.

Use only fictitious student information in this academic prototype.

## Lancement avec Docker (recommandé)

```bash
docker compose up --build
```

- Application : http://localhost:8080/public/index.html
- Panneau Super Admin : http://localhost:8080/public/superadmin.html
- Santé de l'API : http://localhost:8080/api/health

Au premier démarrage, MySQL importe `database/schema.sql` puis le conteneur `app` exécute `database/seed.php` (comptes démo ci-dessus). Pour repartir de zéro : `docker compose down -v`.
Variables modifiables : copier `.env.example` en `.env`.
Après `docker compose up -d --build`, créer les comptes démo :
docker compose exec app php database/seed.php
