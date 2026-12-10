import { Pool, types as pgTypes } from "pg";

// Two pools: `pool` keeps pg's default parsers (Better Auth expects Date objects);
// `appPool` returns dates/timestamps as strings and numerics as numbers, which is
// the shape the dashboard code was written against.
const globalForPg = globalThis as unknown as { pgPool?: Pool; pgAppPool?: Pool };

const appTypes = {
    getTypeParser: (oid: number, format?: "text" | "binary") => {
        if (oid === 1082) return (v: string) => v; // date -> "YYYY-MM-DD"
        if (oid === 1184 || oid === 1114) return (v: string) => new Date(v).toISOString();
        if (oid === 1700) return (v: string) => parseFloat(v); // numeric
        return pgTypes.getTypeParser(oid, format as "text");
    },
};

export const pool =
    globalForPg.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

const appPool =
    globalForPg.pgAppPool ??
    new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 8,
        types: appTypes as never,
    });

if (process.env.NODE_ENV !== "production") {
    globalForPg.pgPool = pool;
    globalForPg.pgAppPool = appPool;
}

/** Run a parameterised query for app data and return the rows. */
export async function query<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
    const res = await appPool.query(text, params);
    return res.rows as T[];
}

export async function queryOne<T = any>(text: string, params: unknown[] = []): Promise<T | null> {
    const rows = await query<T>(text, params);
    return rows[0] ?? null;
}

// Small helpers for dynamic inserts/updates. Table and column names are always
// hard-coded in our own code (never user input); values are always parameters.
export async function insertRow<T = any>(table: string, row: Record<string, unknown>): Promise<T> {
    const cols = Object.keys(row);
    const rows = await query<T>(
        `insert into ${table} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning *`,
        cols.map((c) => row[c])
    );
    return rows[0] as T;
}

export async function updateOwnedRow(
    table: string,
    id: string,
    userId: string,
    row: Record<string, unknown>
): Promise<number> {
    const cols = Object.keys(row);
    const rows = await query(
        `update ${table} set ${cols.map((c, i) => `${c} = $${i + 1}`).join(", ")}
         where id = $${cols.length + 1} and user_id = $${cols.length + 2} returning id`,
        [...cols.map((c) => row[c]), id, userId]
    );
    return rows.length;
}
