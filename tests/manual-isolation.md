# Manual acceptance tests – tenant isolation

Run after importing `database/schema.sql` and `database/seed.php`. Keep the same PHP session cookie for each sequence.

| Test | Expected result |
|---|---|
| `GET /api/health` | HTTP 200, `status=ok` |
| Login `directeur_a` | HTTP 200, role `admin`, school A ID in session user |
| `GET /api/students` as A | Only A-1 and A-2 |
| Read a B student ID as A | HTTP 404, no B student data |
| Login `directeur_b`; list students | Only B-1 and B-2 |
| Read an A student ID as B | HTTP 404 |
| `GET /api/superadmin/schools` as director | HTTP 403 |
| `GET /api/superadmin/schools` as Super Admin | HTTP 200, both schools |
| Create a class as A | HTTP 201; class has A's school_id on server |
| Create student in A using a B class ID | HTTP 422 |
| Suspend B as Super Admin; login as B director | HTTP 401 |

A successful syntax check is not a substitute for these live MySQL/Apache tests. Record the actual results during local verification.
