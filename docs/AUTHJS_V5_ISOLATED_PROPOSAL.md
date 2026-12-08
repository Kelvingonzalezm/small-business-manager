# Auth.js v5 Credentials Provider Isolated Proposal

## Status

This branch provides a functional isolated Auth.js v5 candidate. It does not replace the application's current production authentication implementation.

## Implemented

- Auth.js v5 beta package.
- PostgreSQL user lookup through the `pg` driver and Neon-compatible `DATABASE_URL`.
- Existing bcrypt password verification with `bcryptjs`.
- JWT session strategy.
- Standard route: `/api/auth/[...nextauth]`.
- Auth.js login server action.
- Auth.js registration API integration.
- Auth.js logout server action.
- Auth.js protection on Dashboard, Products, Suppliers, Product Details, product APIs, and supplier APIs.
- User ID included in the JWT and session callbacks.
- Explicit seven-day session and secure cookie options.

## Not Implemented

- Production UI deployment.
- Existing custom session migration in production.
- Database adapter-backed sessions.
- Production deployment.

## Existing-User Compatibility

Existing users can remain in PostgreSQL if their `password_hash` values are bcrypt hashes. The proposal reuses that format and does not require password migration.

Existing `sbm_session` cookies and rows in the `sessions` table are not valid Auth.js JWT sessions. They must expire or be deliberately migrated. Existing product and supplier `user_id` authorization must remain unchanged.

## Required Integration Decisions

- Confirm that Auth.js v5 beta is acceptable or pin an approved stable release.
- Configure `AUTH_SECRET` through Vercel.
- Decide whether to retain JWT sessions or add the Auth.js PostgreSQL adapter.
- Migrate login, logout, and protected-page checks consistently.
- Test registration, invalid credentials, logout, protected routes, and user isolation in a dedicated test database.
- Obtain team review and authorization before deployment.

## Validation

- `npx next typegen`: PASS
- `npx tsc --noEmit`: PASS
- `npm run lint`: PASS
- `npm run build`: PASS with placeholder build environment
- Runtime test database registration: PASS
- Runtime test database login: PASS
- Invalid credentials: PASS
- Logout: PASS
- Protected routes: PASS
- Product create/read/update/delete: PASS
- Supplier create/read/update/delete: PASS
- Cross-user product read/update/delete isolation: PASS
- Cross-user supplier read/update/delete isolation: PASS

## Production Readiness Review (2026-12-08)

### Dependency and build verification

- A clean install initially exposed the missing `@types/pg` declaration package. It has been added to `devDependencies` and the lockfile; a clean install must be repeated against the updated PR commit before approval.
- Local ESLint, Next.js route type generation, TypeScript, all 18 tests, and a production build pass with the updated dependency.
- The PR's Vercel check is currently failed. The available check metadata does not identify the cause; do not treat the local build as a substitute for a passing PR deployment.
- `npm audit --omit=dev` reports no production dependency advisories. The full audit reports eight development dependency advisories, including one critical `cross-spawn` advisory; review and resolve or explicitly accept these before merging.

### Deployment, database, and authentication blockers

- Vercel's Node.js runtime supports Node APIs, and Neon documents `pg`/node-postgres as a supported Node connection option. This establishes technical compatibility only; no Neon QA database or Vercel runtime connection test was performed.
- Use an authorized Neon pooled connection string and explicitly size the process-level pool for the deployment. The current `pg.Pool` uses the default maximum of 10 connections per warm instance, which has not been validated against the project's Neon limits.
- The current non-local TLS configuration sets `rejectUnauthorized: false`, so it does not verify the server certificate. Resolve this and test the exact Neon connection configuration before production.
- The Credentials Provider has no rate limiting or lockout mechanism. Repeated login attempts are not protected by this candidate; production integration is blocked until the team selects and verifies a suitable control.
- `AUTH_SECRET` is read from the environment, but production configuration has not been checked or changed. Set it through Vercel's protected environment-variable interface only after approval and before deployment; never put its value in source, shell arguments, or reports.
- Cookie settings in this candidate are `httpOnly`, `SameSite=Lax`, `Secure` in production, path `/`, and a seven-day maximum age. JWT sessions are also configured for seven days. The production cookie and expiry behavior has not been tested.

### Existing sessions and rollback

- Existing user rows and bcrypt hashes are reused without migration. No production user, session, or business data has been changed.
- Existing custom `sbm_session` cookies and database-backed session records are not Auth.js JWT sessions. Users would need to sign in again after an authorized switch. Reverting code does not convert Auth.js cookies into custom sessions.
- Rollback: stop or roll back the Vercel deployment to the last stable `main` deployment, then revert the merge commit through a reviewed Git change. Keep the existing users, products, suppliers, and session tables intact. Re-test sign-in on the restored custom-auth version; do not delete or migrate records as part of rollback.

### Current integration status

PR #32 remains open and unapproved. The production implementation must not change until the missing production controls, Vercel check, review, and explicit team authorization are resolved. No production secret or database setting was changed for this proposal.

Reference documentation:

- [Neon Node.js connection guide](https://neon.com/docs/guides/node)
- [Vercel Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js)
- [node-postgres pooling](https://node-postgres.com/features/pooling)
- [node-postgres SSL](https://node-postgres.com/features/ssl)
