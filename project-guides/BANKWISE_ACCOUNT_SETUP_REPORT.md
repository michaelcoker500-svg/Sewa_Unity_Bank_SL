# BankWise account setup and login sheet

Date: 13 December 2026. Local SQLite only. No cloud accounts, real customers or real funds.

| Role | Login identifier | Account status | Login evidence | Password setup |
|---|---|---|---|---|
| Administrator | michaelcoker500@gmail.com | VERIFIED: existing active administrator preserved; exactly one | NOT TESTED with the owner's password. Administrator login and permissions passed in isolated browser/API fixtures. | Use the password you already chose. Do not recreate or reset this account. |
| Staff | staff@bankwise.test | COMPLETE: created in the active SQLite database | VERIFIED: real FastAPI login/me, staff dashboard 200, admin users 403, private library excludes drafts, no-source answer, logout then me 401 | PENDING private password setup below; generated credential was tested only in memory and discarded. |
| Customer | customer@bankwise.test | COMPLETE: created in the active SQLite database with a zero-balance simulated account | VERIFIED: real FastAPI login/me, staff dashboard 403, admin users 403, private library excludes drafts, no-source answer, logout then me 401 | PENDING private password setup below; generated credential was tested only in memory and discarded. |

The two .test identifiers are synthetic. No plaintext password, recovery code, session cookie or token is recorded here. Do not send passwords in chat. Owner administrator hash/role/active status/identifier were compared privately before and after provisioning and remained unchanged. A consistent private SQLite backup was created first.

## Set your test passwords privately

From the project root, run this command twice, once for each synthetic email listed above:

```powershell
.\backend\.venv\Scripts\python.exe backend/tools/manage.py reset-password
```

At `Account email`, enter `staff@bankwise.test` first; the second time enter `customer@bankwise.test`. Choose each password privately in the hidden prompts (at least 10 characters) and confirm it. This changes only the selected account and revokes its existing sessions. No owner administrator password reset is needed. There is no shared default password, automatic email or retained temporary password. Give each tester their password through a private channel or let them choose it at this terminal.

## Sign in

- Open http://127.0.0.1:5173/login/staff for staff and the existing administrator.
- Open http://127.0.0.1:5173/login/customer for the customer.
- `/portal` routes by server-resolved role to `/admin`, `/staff` or `/dashboard`.
- Sign out between roles. Verify profile identity before testing. Do not create another administrator merely to repeat bootstrap.

## Operator implementation and repeat safety

`backend/tools/prepare_test_accounts.py --create` was executed once in the active database. It reuses `CreateUser`/`create_user()` from the existing administration API as an authorized local OS-operator operation, records operator provenance, and performs actual HTTP session checks without overriding authentication. It does not know or use the owner's password. It never provisions administrators, changes existing account passwords or silently fixes conflicting role assignments. Repeated runs leave existing accounts unchanged and do not claim to verify their unknown passwords. Its plain invocation is a non-provisioning account check; it writes only a private status report.

Evidence: `backend/data/test-account-setup.json` and `history/USER_TESTING_ACCOUNT_EVIDENCE.json`. Private runtime files/backups are Git-ignored. Do not share database backups as part of this login sheet.

Real owner-admin browser login and final tester-chosen passwords remain NOT TESTED until you sign in locally. Active synthetic API sessions are distinct from isolated Chrome sessions; the report does not claim Chrome used the owner's credentials.
