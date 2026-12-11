// Create / update the internal journal users.
//
//   SEED_PASSWORD='shared-password' npm run seed:users -- alice bob carol
//
// To keep the data of an account that already exists (matched by its old
// email), map it to a username with `email=username`:
//
//   SEED_PASSWORD='...' npm run seed:users -- me@old.com=alice bob carol
//
// Re-running is safe: it resets the shared password and signs everyone out.
// DATABASE_URL must be set (same as the app uses).

import { randomUUID } from "node:crypto";
import pg from "pg";
import { hashPassword } from "better-auth/crypto";

const password = process.env.SEED_PASSWORD ?? "";
const args = process.argv.slice(2);

if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
}
if (password.length < 8) {
    console.error("Set SEED_PASSWORD to the shared password (at least 8 characters).");
    process.exit(1);
}
if (args.length === 0) {
    console.error("Usage: SEED_PASSWORD='...' npm run seed:users -- user1 user2 user3");
    process.exit(1);
}

const entries = args.map((arg) => {
    const [maybeEmail, maybeName] = arg.includes("=") ? arg.split("=") : [null, arg];
    const username = maybeName.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,30}$/.test(username)) {
        console.error(`Invalid username "${maybeName}": use 3-30 letters, numbers, _ or .`);
        process.exit(1);
    }
    return { username, adoptEmail: maybeEmail ? maybeEmail.trim() : null };
});

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();

try {
    await client.query("begin");
    await client.query('alter table "user" add column if not exists username text unique');

    const hash = await hashPassword(password);

    for (const { username, adoptEmail } of entries) {
        let userId = (await client.query('select id from "user" where username = $1', [username]))
            .rows[0]?.id;
        let action = "updated";

        if (!userId && adoptEmail) {
            const row = (await client.query('select id from "user" where email = $1', [adoptEmail]))
                .rows[0];
            if (!row) throw new Error(`No existing user with email ${adoptEmail}`);
            userId = row.id;
            await client.query('update "user" set username = $1, "updatedAt" = now() where id = $2', [
                username,
                userId,
            ]);
            action = "adopted existing account";
        }

        if (!userId) {
            userId = randomUUID();
            await client.query(
                'insert into "user" (id, name, email, "emailVerified", username) values ($1, $2, $3, false, $4)',
                [userId, username, `${username}@citadel.local`, username]
            );
            action = "created";
        }

        const acct = await client.query(
            `select id from "account" where "userId" = $1 and "providerId" = 'credential'`,
            [userId]
        );
        if (acct.rows[0]) {
            await client.query('update "account" set password = $1, "updatedAt" = now() where id = $2', [
                hash,
                acct.rows[0].id,
            ]);
        } else {
            await client.query(
                `insert into "account" (id, "accountId", "providerId", "userId", password)
                 values ($1, $2, 'credential', $2, $3)`,
                [randomUUID(), userId, hash]
            );
        }

        await client.query('delete from "session" where "userId" = $1', [userId]);
        console.log(`${username}: ${action}`);
    }

    await client.query("commit");
    console.log("Done.");
} catch (e) {
    await client.query("rollback");
    console.error("Failed, nothing was changed:", e.message);
    process.exitCode = 1;
} finally {
    client.release();
    await pool.end();
}
