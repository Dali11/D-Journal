"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type AuthResult = { error: string } | { error: null };

export async function signInWithPassword(
    _prev: AuthResult,
    formData: FormData
): Promise<AuthResult> {
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const redirectTo = String(formData.get("redirectTo") ?? "/");

    if (!username || !password) {
        return { error: "Enter your username and password." };
    }

    try {
        await auth.api.signInUsername({ body: { username, password } });
    } catch {
        // Same message whether the username or the password is wrong.
        return { error: "Invalid username or password." };
    }

    revalidatePath("/", "layout");
    redirect(redirectTo.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : "/");
}

export async function signOut() {
    await auth.api.signOut({ headers: await headers() });
    revalidatePath("/", "layout");
    redirect("/login");
}
