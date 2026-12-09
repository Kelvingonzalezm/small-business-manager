import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  clearLoginAttempts,
  registerLoginAttempt,
  sql,
} from "../app/lib/db.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Set DATABASE_URL to a local PostgreSQL QA database.");
}

const databaseHost = new URL(databaseUrl).hostname;
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(databaseHost)) {
  throw new Error("Refusing to run rate-limit QA against a non-local database.");
}

const email = `authjs-rate-limit-${randomUUID()}@example.test`;

try {
  const outcomes = await Promise.all(
    Array.from({ length: 10 }, () => registerLoginAttempt(email)),
  );
  assert.equal(outcomes.filter(Boolean).length, 5);
  assert.equal(await registerLoginAttempt(email), false);

  await sql`
    UPDATE login_attempts
    SET attempted_at = NOW() - INTERVAL '16 minutes'
    WHERE email = ${email}
  `;
  assert.equal(await registerLoginAttempt(email), true);

  await clearLoginAttempts(email);
  assert.equal(await registerLoginAttempt(email), true);

  console.log(
    "Rate-limit QA passed: concurrent cap, 15-minute window, and reset.",
  );
} finally {
  await clearLoginAttempts(email);
}
