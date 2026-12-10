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
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const redirectTo = String(formData.get("redirectTo") ?? "/");

    try {
        await auth.api.signInEmail({ body: { email, password } });
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Invalid email or password." };
    }

    revalidatePath("/", "layout");
    redirect(redirectTo.startsWith("/") ? redirectTo : "/");
}

export async function signUp(
    _prev: AuthResult,
    formData: FormData
): Promise<AuthResult> {
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("displayName") ?? "") || (email.split("@")[0] ?? email);

    try {
        await auth.api.signUpEmail({ body: { email, password, name } });
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not create account." };
    }

    // Signed in automatically (no email verification yet).
    revalidatePath("/", "layout");
    redirect("/");
}

export async function signOut() {
    await auth.api.signOut({ headers: await headers() });
    revalidatePath("/", "layout");
    redirect("/login");
}
