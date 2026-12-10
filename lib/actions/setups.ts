"use server";

import { query, queryOne } from "@/lib/db";
import { getUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type SetupFormResult = { error: string } | { error: null };

function str(formData: FormData, key: string): string | null {
    const raw = formData.get(key);
    if (raw === null) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
}

export async function createSetup(
    _prevState: SetupFormResult,
    formData: FormData
): Promise<SetupFormResult> {
    const user = await getUser();

    if (!user) {
        return { error: "You must be signed in to add a setup." };
    }

    const name = str(formData, "name");
    const description = str(formData, "description");
    const criteria = str(formData, "criteria");
    const color = str(formData, "color") ?? "#7C6CF2";

    if (!name) return { error: "Please enter a setup name." };

    try {
        await query(
            "insert into setups (user_id, name, description, criteria, color) values ($1,$2,$3,$4,$5)",
            [user.id, name, description, criteria, color]
        );
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save setup." };
    }

    revalidatePath("/setups");
    redirect("/setups");
}