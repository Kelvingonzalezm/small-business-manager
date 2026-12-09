import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined");
}

const databaseHost = new URL(databaseUrl).hostname;
const isLocalDatabase = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(
  databaseHost,
);

const pool = new Pool({
  connectionString: databaseUrl,
  max: process.env.NODE_ENV === "production" ? 1 : 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
  ssl: isLocalDatabase ? false : { rejectUnauthorized: true },
});

export async function sql<T extends object = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  let text = strings[0] || "";

  for (let index = 0; index < values.length; index += 1) {
    text += `$${index + 1}${strings[index + 1] || ""}`;
  }

  const result = await pool.query(text, values);
  return result.rows as T[];
}

export async function registerLoginAttempt(email: string): Promise<boolean> {
  const client = await pool.connect();
  let releaseError: Error | undefined;

  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      email,
    ]);
    await client.query(
      `DELETE FROM login_attempts
       WHERE email = $1
         AND attempted_at <= NOW() - INTERVAL '15 minutes'`,
      [email],
    );

    const result = await client.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM login_attempts
       WHERE email = $1
         AND attempted_at > NOW() - INTERVAL '15 minutes'`,
      [email],
    );

    if ((result.rows[0]?.count ?? 0) >= 5) {
      await client.query("COMMIT");
      return false;
    }

    await client.query("INSERT INTO login_attempts (email) VALUES ($1)", [
      email,
    ]);
    await client.query("COMMIT");
    return true;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      releaseError =
        rollbackError instanceof Error
          ? rollbackError
          : new Error("Could not roll back the login-attempt transaction");
    }

    throw error;
  } finally {
    client.release(releaseError);
  }
}

export async function clearLoginAttempts(email: string): Promise<void> {
  await sql`DELETE FROM login_attempts WHERE email = ${email}`;
}