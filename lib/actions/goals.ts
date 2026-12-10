"use server";

import { query, queryOne } from "@/lib/db";
import { getUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type GoalFormResult = { error: string } | { error: null };

function str(formData: FormData, key: string): string | null {
    const raw = formData.get(key);
    if (raw === null) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
}

function num(formData: FormData, key: string): number | null {
    const raw = formData.get(key);
    if (raw === null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
}

export async function createGoal(
    _prevState: GoalFormResult,
    formData: FormData
): Promise<GoalFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to add a goal." };

    const accountId = str(formData, "accountId");
    const category = str(formData, "category");
    const metric = str(formData, "metric");
    const title = str(formData, "title");
    const targetValue = num(formData, "targetValue");
    const direction = str(formData, "direction");
    const period = str(formData, "period");
    const fromDate = str(formData, "fromDate");
    const toDate = str(formData, "toDate");

    const categories = ["performance", "process"] as const;
    const directions = ["at_least", "at_most"] as const;
    const periods = ["week", "month", "quarter", "all", "custom"] as const;

    if (!accountId) return { error: "Select an account." };
    if (!category || !categories.includes(category as (typeof categories)[number])) {
        return { error: "Choose a metric to track." };
    }
    if (!metric) return { error: "Choose a metric to track." };
    if (!title) return { error: "Give the goal a short title." };
    if (targetValue === null) return { error: "Enter a target value." };
    if (!direction || !directions.includes(direction as (typeof directions)[number])) {
        return { error: "Missing direction." };
    }
    if (!period || !periods.includes(period as (typeof periods)[number])) {
        return { error: "Missing period." };
    }
    if (period === "custom" && (!fromDate || !toDate)) {
        return { error: "Pick a start and end date for a custom period." };
    }

    try {
        // The select-from-accounts makes sure the account belongs to this user.
        const res = await query(
            `insert into goals
                (user_id, account_id, category, metric, title, target_value, direction, period, from_date, to_date)
             select $1::text, a.id, $3::text, $4::text, $5::text, $6::numeric, $7::text, $8::text, $9::date, $10::date from accounts a
             where a.id = $2 and a.user_id = $1
             returning id`,
            [user.id, accountId, category, metric, title, targetValue, direction, period,
             period === "custom" ? fromDate : null, period === "custom" ? toDate : null]
        );
        if (res.length === 0) return { error: "Account not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save goal." };
    }

    revalidatePath("/goals");
    redirect("/goals");
}

export async function deleteGoal(goalId: string): Promise<void> {
    const user = await getUser();
    if (!user) return;
    await query("delete from goals where id = $1 and user_id = $2", [goalId, user.id]);
    revalidatePath("/goals");
}