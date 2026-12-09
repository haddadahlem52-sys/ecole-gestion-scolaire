# Database overview

`schools` is the tenant registry. `users.school_id` links each school account to one tenant; the Super Admin account is global (`NULL`). Tenant-owned academic/administrative tables include a non-null `school_id`. The currently implemented API applies tenant filtering in SQL and validates incoming class/parent references against the current tenant. See `database/schema.sql` for full DDL and `tests/manual-isolation.md` for required verification.
