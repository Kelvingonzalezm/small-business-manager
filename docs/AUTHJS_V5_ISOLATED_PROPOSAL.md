# Auth.js v5 Credentials Provider Isolated Proposal

## Status

This branch adds an isolated Auth.js v5 Credentials endpoint for evaluation. It does not replace the application's current authentication implementation.

## Implemented

- Auth.js v5 beta package.
- PostgreSQL user lookup through `@neondatabase/serverless`.
- Existing bcrypt password verification with `bcryptjs`.
- JWT session strategy.
- Isolated route: `/api/authjs/[...nextauth]`.
- User ID included in the JWT and session callbacks.

## Not Implemented

- Login UI integration.
- Logout UI integration.
- Protected-route migration.
- Existing custom session migration.
- Product or supplier API authorization migration.
- Test-database registration and CRUD verification.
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
- Runtime test database login: NOT VERIFIED
