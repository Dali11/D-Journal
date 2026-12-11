"use server";

import { query, queryOne } from "@/lib/db";
import { getUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type AccountFormResult = { error: string } | { error: null };

function num(formData: FormData, key: string): number | null {
    const raw = formData.get(key);
    if (raw === null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
}

function str(formData: FormData, key: string): string | null {
    const raw = formData.get(key);
    if (raw === null) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
}

export async function createAccount(
    _prevState: AccountFormResult,
    formData: FormData
): Promise<AccountFormResult> {
    const user = await getUser();

    if (!user) {
        return { error: "You must be signed in to add an account." };
    }

    const name = str(formData, "name");
    const balance = num(formData, "balance");
    const color = str(formData, "color") ?? "#0B1A8C";
    // Two kinds of account: a prop-firm account (eval or funded, with rules)
    // or a broker live account (no prop-firm rules).
    const market = str(formData, "market") === "cfd" ? "cfd" : "futures";
    const isBroker = str(formData, "kind") === "broker";
    const stage = isBroker ? "live" : str(formData, "stage") === "funded" ? "funded" : "eval";
    const consistencyRule = isBroker ? 0 : num(formData, "consistencyRule") ?? 40;
    const profitTarget = isBroker ? 0 : num(formData, "profitTarget") ?? 0;
    const maxDailyLoss = isBroker ? 0 : num(formData, "maxDailyLoss") ?? 0;
    const maxDrawdown = isBroker ? 0 : num(formData, "maxDrawdown") ?? 0;
    const drawdownType = !isBroker && str(formData, "drawdownType") === "intraday" ? "intraday" : "eod";

    if (!name) return { error: "Please enter an account name." };
    if (balance === null) return { error: "Please enter a starting balance." };

    let accountId: string;
    try {
        const row = await queryOne<{ id: string }>(
            `insert into accounts
                (user_id, name, balance, color, stage, market, consistency_rule, profit_target,
                 max_daily_loss, max_drawdown, drawdown_type)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
            [user.id, name, balance, color, stage, market, consistencyRule, profitTarget, maxDailyLoss, maxDrawdown, drawdownType]
        );
        accountId = row!.id;
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not create account." };
    }

    revalidatePath("/");
    redirect(`/?account=${accountId}`);
}

export type LockAccountResult = { error: string } | { error: null };

export async function lockAccount(
    accountId: string,
    status: "passed" | "failed",
    note?: string
): Promise<LockAccountResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in." };

    try {
        await query(
            `update accounts set status = $1, locked = true, locked_at = now(), result_note = $2
             where id = $3 and user_id = $4`,
            [status, note ?? null, accountId, user.id]
        );
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not lock account." };
    }

    revalidatePath("/");
    revalidatePath("/analytics");
    return { error: null };
}

export async function unlockAccount(accountId: string): Promise<LockAccountResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in." };

    try {
        await query(
            `update accounts set status = 'active', locked = false, locked_at = null, result_note = null
             where id = $1 and user_id = $2`,
            [accountId, user.id]
        );
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not unlock account." };
    }

    revalidatePath("/");
    revalidatePath("/analytics");
    return { error: null };
}