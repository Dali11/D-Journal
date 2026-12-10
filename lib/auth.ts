import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "@/lib/db";

export const auth = betterAuth({
    database: pool,
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: {
        enabled: true,
        // No SMTP configured yet, so no email verification / magic links.
        requireEmailVerification: false,
        minPasswordLength: 8,
    },
    // Must be the last plugin: lets server actions set the session cookie.
    plugins: [nextCookies()],
});
