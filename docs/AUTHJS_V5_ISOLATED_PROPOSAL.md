# Auth.js v5 Credentials Provider Isolated Proposal

## Status

This branch provides a functional isolated Auth.js v5 candidate. It does not replace the application's current production authentication implementation.

## Implemented

- Auth.js v5 Credentials Provider with bcrypt verification for existing password hashes.
- Registration, login, logout, JWT sessions, and Auth.js-protected pages and API routes.
- User IDs in Auth.js JWT/session callbacks; product and supplier operations remain scoped by user.
- Generic invalid-credentials response and a dummy bcrypt comparison for unknown email addresses.
- Persistent PostgreSQL login-attempt limiting: five attempts per email per 15-minute window. A transaction-scoped advisory lock serializes concurrent attempts.
- `pg.Pool` uses parameterized SQL, bounded connection counts/timeouts, local non-TLS PostgreSQL for QA, and certificate-verified TLS for non-local hosts.
- Session cookies are HttpOnly, SameSite=Lax, and Secure in production; JWT and cookie lifetime are seven days.
- Reproducible local QA scripts for auth/session/CRUD/isolation and browser-based contrast verification.

## Not Verified or Configured

- Connection and certificate verification against an authorized Neon QA branch.
- Vercel Preview/Production `AUTH_SECRET` presence or configuration. The accessible Vercel account did not expose this project, so no secret was read or changed.
- Production cookie behavior, Vercel runtime pooling, deployment, or migration.
- Official Chrome DevTools CSS Overview; the local contrast report is a computed-style alternative.
- Human review and integration authorization.

## Existing-User Compatibility

Existing users can remain in PostgreSQL if their `password_hash` values are bcrypt hashes. The proposal reuses that format and does not require password migration.

Existing `sbm_session` cookies and rows in the `sessions` table are not valid Auth.js JWT sessions. They must expire or be deliberately migrated. Existing product and supplier `user_id` authorization must remain unchanged.

## Integration Requirements

- Set a unique `AUTH_SECRET` through the authorized Vercel environment-variable UI before enabling Auth.js in any deployment. Do not copy it into source, logs, PRs, or evidence.
- Verify the project uses an authorized Neon pooled connection string and the `login_attempts` table exists in the target database. No Neon connection was attempted during QA.
- Obtain team review and explicit integration authorization. Existing sessions will not carry over; users will need to sign in again after an authorized switch.
- Keep the current custom-auth deployment available for rollback. Do not migrate users or delete the legacy session tables.

## Validation

PR #32 carries the local hardening and reproducible browser QA. The following reflects checks executed on this branch; combined PR testing and any later revisions must be reported separately.

- Clean `npm ci`: PASS; zero npm audit vulnerabilities.
- Auth.js E2E against isolated Docker PostgreSQL: PASS in development and production modes for registration, invalid credentials/enumeration response, sixth-attempt lockout, seven-day JWT/cookie expiry, HttpOnly/SameSite cookie settings, protected pages/API, logout, dashboard, product/supplier CRUD, and cross-user read/update/delete denial.
- Persistent/concurrent rate-limit test: PASS for the 15-minute window and concurrent attempts.
- Production-mode local E2E verifies `Secure=true` on the Auth.js cookie; development mode verifies `Secure=false`. The combined PR candidate still needs a production-mode rerun.
- Local Docker PostgreSQL only. No production database, user, session, or business data was used or changed.

## Integration Status

PR #32 remains open and unapproved, with review requested from Kelvin Gonzalez. The current production deployment still uses the existing custom session authentication. Do not merge or deploy this candidate until team review, explicit authorization, and the remaining Neon/Vercel configuration checks are complete.

Reference documentation:

- [Neon Node.js connection guide](https://neon.com/docs/guides/node)
- [Vercel Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js)
- [node-postgres pooling](https://node-postgres.com/features/pooling)
- [node-postgres SSL](https://node-postgres.com/features/ssl)
