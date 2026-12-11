import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { pool } from "@/lib/db";

export const auth = betterAuth({
    database: pool,
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: {
        enabled: true,
        // Internal journal: no public sign-up. Users are created with
        // `npm run seed:users`, never through the API.
        disableSignUp: true,
        requireEmailVerification: false,
        minPasswordLength: 8,
    },
    plugins: [
        // Log in with a username instead of an email.
        username({ displayUsername: false }),
        // Must be the last plugin: lets server actions set the session cookie.
        nextCookies(),
    ],
});
