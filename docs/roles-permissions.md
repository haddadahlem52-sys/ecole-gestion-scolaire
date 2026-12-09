# Roles and permissions implemented in this iteration

- **superadmin:** global school list/create/status management and global dashboard counts. Has no school context for academic CRUD.
- **admin:** school-scoped class/student create and read; school dashboard.
- **teacher:** school-scoped class listing only in this iteration.
- **parent:** reads only students linked to their parent profile; student listing/detail only.
- **accountant:** school-scoped student read and dashboard summary.
- **student:** role exists in the database model but has no API permissions in this iteration.

Every school-level route derives `school_id` from the authenticated session. Adding a role to a route must be deliberate and documented.
