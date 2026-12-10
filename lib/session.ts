import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** The signed-in user for this request, or null. */
export async function getUser() {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
}

/** The signed-in user's id; redirects to /login when there is no session. */
export async function requireUserId(): Promise<string> {
    const user = await getUser();
    if (!user) redirect("/login");
    return user.id;
}
