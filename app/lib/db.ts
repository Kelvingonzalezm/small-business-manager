import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is not defined");
}

const pool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1")
        ? false
        : { rejectUnauthorized: false },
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