# SQLite v3 additive migration and recovery

This local migration supports approved staff invitations, private public-contact enquiries/response history, and shared public-content/catalog revisions. No Supabase/PostgreSQL object is involved.

Implementation: `backend/app/database/migrations.py:migrate_v2`, invoked by `initialize_database()` when schema_version is 2. Existing v1 databases first run the previously implemented v1-to-v2 document upgrade, then this additive upgrade. Fresh databases initialize at v3.

Adds only four application tables and their declared indexes/constraints: `staff_invitations`, `contact_messages`, `contact_responses`, `publication_revisions`. Existing User, Product, Fee, document, chunk and account tables/columns are not rebuilt. Reusable publication/document settings use the existing AppSetting JSON store. Invitation tokens are SHA-256 hashes in SQLite; the raw invitation is returned once to the issuing administrator for private delivery, never placed in a URL or log.

Before v2 upgrade, SQLite's consistent backup API writes a private `backend/data/backups/pre-v3-<UTC timestamp>.sqlite3`. The upgrade acquires BEGIN IMMEDIATE, rechecks the version, creates missing tables, runs foreign_key_check and updates schema_version to 3 atomically. Repeated startup at v3 creates no duplicate objects, seed users, documents, invitations or backups. Existing FTS rows are not rebuilt for a v2-to-v3 upgrade. Original six hashes/status/audiences must be checked after active upgrade.

Disposable tests cover v1 preservation/FK/search plus two backup stages, and a direct v2 upgrade retaining a synthetic user and FTS row with exactly one pre-v3 backup and idempotent repeat startup. These test results are separate from active upgrade evidence in the final reports.

Recovery: do not drop the new tables or overwrite a database that has received new enquiries/invitations/revisions. First stop only the verified BankWise backend in its own terminal, preserve a current consistent SQLite backup, record the upgrade error, and obtain explicit owner approval for recovery. If no post-upgrade writes must be retained, restore the matching pre-v3 backup using SQLite backup/restore tooling and the matching v2 application code; keep the displaced v3 database for reconciliation. Never copy a live SQLite file while its WAL is in use or delete WAL/SHM files under a running process. If post-upgrade data exists, reconcile it before recovery rather than discarding it. No destructive rollback is automatically executed.

Active migration is applied only after disposable verification and fresh process/configuration ownership checks. The backend launcher is then restarted once; public document publication and account provisioning are never part of this migration.
