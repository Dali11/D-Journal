"use server";

import { query, queryOne, insertRow, updateOwnedRow } from "@/lib/db";
import { getUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type TradeFormResult = { error: string } | { error: null };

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

function enumStr<T extends string>(
    formData: FormData,
    key: string,
    allowed: readonly T[]
): T | null {
    const raw = str(formData, key);
    if (raw === null) return null;
    return (allowed as readonly string[]).includes(raw) ? (raw as T) : null;
}

function file(formData: FormData, key: string): File | null {
    const raw = formData.get(key);
    if (!(raw instanceof File) || raw.size === 0) return null;
    return raw;
}

const uploadScreenshot = (userId: string, picked: File | null, label: string) =>
    picked ? saveUpload(userId, picked, label) : Promise.resolve<{ url: string | null; error?: string }>({ url: null });

export async function createTrade(
    _prevState: TradeFormResult,
    formData: FormData
): Promise<TradeFormResult> {
    const user = await getUser();

    if (!user) {
        return { error: "You must be signed in to log a trade." };
    }

    const accountId = str(formData, "accountId");
    const date = str(formData, "date");
    const instrument = str(formData, "instrument");
    const direction = enumStr(formData, "direction", ["Long", "Short"] as const);
    const contracts = num(formData, "contracts");
    const entryPrice = num(formData, "entryPrice");
    const exitPrice = num(formData, "exitPrice");
    const pnl = num(formData, "pnl");
    const intradayLow = num(formData, "intradayLow");

    // Required fields
    if (!accountId) return { error: "Please select an account." };
    if (!date) return { error: "Please enter a date." };
    if (!instrument) return { error: "Please enter an instrument." };
    if (!direction) {
        return { error: "Please select a direction." };
    }
    if (contracts === null) return { error: "Please enter the size (contracts or lots)." };
    if (entryPrice === null) return { error: "Please enter an entry price." };
    if (exitPrice === null) return { error: "Please enter an exit price." };
    if (pnl === null) return { error: "Please enter the trade P&L." };

    const accountRow = await queryOne<{ locked: boolean; status: string }>(
        "select locked, status from accounts where id = $1 and user_id = $2",
        [accountId, user.id]
    );

    if (!accountRow) return { error: "Could not find that account." };
    if (accountRow.locked) {
        return {
            error: `This account is locked (${accountRow.status}). Unlock it first if you need to log more trades against it.`,
        };
    }

    const entryScreenshot = file(formData, "entryScreenshot");
    const exitScreenshot = file(formData, "exitScreenshot");

    const [entryUpload, exitUpload] = await Promise.all([
        uploadScreenshot(user.id, entryScreenshot, "Entry"),
        uploadScreenshot(user.id, exitScreenshot, "Exit"),
    ]);

    if (entryUpload.error) return { error: entryUpload.error };
    if (exitUpload.error) return { error: exitUpload.error };

    // Extra screenshots beyond entry/exit — a dynamic list from the form,
    // each named extraScreenshotLabel_N / extraScreenshotFile_N.
    const extraCount = num(formData, "extraScreenshotCount") ?? 0;
    const extraUploads: { url: string; label: string }[] = [];
    for (let i = 0; i < extraCount; i++) {
        const extraFile = file(formData, `extraScreenshotFile_${i}`);
        if (!extraFile) continue;
        const extraLabel = str(formData, `extraScreenshotLabel_${i}`) ?? `Screenshot ${i + 1}`;
        const uploaded = await uploadScreenshot(user.id, extraFile, extraLabel);
        if (uploaded.error) return { error: uploaded.error };
        if (uploaded.url) extraUploads.push({ url: uploaded.url, label: extraLabel });
    }

    let insertedTrade: { id: string };
    try {
        insertedTrade = await insertRow("trades", {
            user_id: user.id,
            account_id: accountId,
            date,
            instrument,
            instrument_label: str(formData, "instrumentLabel"),
            session: str(formData, "session"),
            session_time: str(formData, "sessionTime"),
            entry_time: str(formData, "entryTime"),
            exit_time: str(formData, "exitTime"),
            direction,
            contracts,
            entry_price: entryPrice,
            exit_price: exitPrice,
            risk_usd: num(formData, "riskUsd"),
            risk_pts: num(formData, "riskPts"),
            reward_usd: num(formData, "rewardUsd"),
            reward_pts: num(formData, "rewardPts"),
            rr_achieved: num(formData, "rrAchieved"),
            pnl,
            intraday_low: intradayLow,
            setup: str(formData, "setup"),
            a_plus_setup: enumStr(formData, "aPlusSetup", ["Yes", "No"] as const),
            trend_direction: enumStr(formData, "trendDirection", ["Uptrend", "Downtrend", "Range"] as const),
            htf_bias: enumStr(formData, "htfBias", ["Bullish", "Bearish", "Neutral"] as const),
            entry_confirmation: enumStr(formData, "entryConfirmation", ["Valid", "Invalid"] as const),
            news_nearby: enumStr(formData, "newsNearby", ["Yes", "No"] as const),
            grade: enumStr(formData, "grade", ["A", "B", "C", "D", "F"] as const),
            confidence_before: num(formData, "confidenceBefore"),
            emotions_before: str(formData, "emotionsBefore"),
            emotions_after: str(formData, "emotionsAfter"),
            followed_plan: enumStr(formData, "followedPlan", ["Yes", "No"] as const),
            revenge_trade: enumStr(formData, "revengeTrade", ["Yes", "No"] as const),
            fomo: enumStr(formData, "fomo", ["Yes", "No"] as const),
            notes: str(formData, "notes"),
            entry_screenshot_url: entryUpload.url,
            exit_screenshot_url: exitUpload.url,
        });
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save trade." };
    }

    if (extraUploads.length > 0) {
        try {
            for (const [i, extra] of extraUploads.entries()) {
                await insertRow("trade_screenshots", {
                    user_id: user.id,
                    trade_id: insertedTrade.id,
                    url: extra.url,
                    label: extra.label,
                    position: i,
                });
            }
        } catch (e) {
            // Trade already saved successfully; surface the attachment problem.
            return { error: `Trade saved, but extra screenshots failed to attach: ${e instanceof Error ? e.message : "unknown error"}` };
        }
    }

    revalidatePath("/");
    redirect("/");
}
export type ScreenshotFormResult = { error: string } | { error: null };

export async function addTradeScreenshot(
    _prevState: ScreenshotFormResult,
    formData: FormData
): Promise<ScreenshotFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to add a screenshot." };

    const tradeId = str(formData, "tradeId");
    const label = str(formData, "label") ?? "Screenshot";
    const picked = file(formData, "file");

    if (!tradeId) return { error: "Missing trade." };
    if (!picked) return { error: "Choose an image to upload." };

    const uploaded = await uploadScreenshot(user.id, picked, label);
    if (uploaded.error) return { error: uploaded.error };
    if (!uploaded.url) return { error: "Upload failed." };

    try {
        const res = await query(
            `insert into trade_screenshots (user_id, trade_id, url, label, position)
             select $1::text, t.id, $3::text, $4::text,
                    (select count(*)::int from trade_screenshots x where x.trade_id = t.id)
             from trades t where t.id = $2::uuid and t.user_id = $1::text
             returning id`,
            [user.id, tradeId, uploaded.url, label]
        );
        if (res.length === 0) return { error: "Trade not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save screenshot." };
    }

    revalidatePath(`/trades/${tradeId}`);
    revalidatePath("/screenshots");
    return { error: null };
}

export async function deleteTradeScreenshot(screenshotId: string, tradeId: string): Promise<void> {
    const user = await getUser();
    if (!user) return;
    await query("delete from trade_screenshots where id = $1 and user_id = $2", [screenshotId, user.id]);
    revalidatePath(`/trades/${tradeId}`);
    revalidatePath("/screenshots");
}
export async function updateTrade(
    _prevState: TradeFormResult,
    formData: FormData
): Promise<TradeFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to edit a trade." };

    const tradeId = str(formData, "tradeId");
    if (!tradeId) return { error: "Missing trade." };

    const accountId = str(formData, "accountId");
    const date = str(formData, "date");
    const instrument = str(formData, "instrument");
    const direction = enumStr(formData, "direction", ["Long", "Short"] as const);
    const contracts = num(formData, "contracts");
    const entryPrice = num(formData, "entryPrice");
    const exitPrice = num(formData, "exitPrice");
    const pnl = num(formData, "pnl");
    const intradayLow = num(formData, "intradayLow");

    if (!accountId) return { error: "Please select an account." };
    if (!date) return { error: "Please enter a date." };
    if (!instrument) return { error: "Please enter an instrument." };
    if (!direction) return { error: "Please select a direction." };
    if (contracts === null) return { error: "Please enter the size (contracts or lots)." };
    if (entryPrice === null) return { error: "Please enter an entry price." };
    if (exitPrice === null) return { error: "Please enter an exit price." };
    if (pnl === null) return { error: "Please enter the trade P&L." };

    const entryScreenshot = file(formData, "entryScreenshot");
    const exitScreenshot = file(formData, "exitScreenshot");

    const [entryUpload, exitUpload] = await Promise.all([
        uploadScreenshot(user.id, entryScreenshot, "Entry"),
        uploadScreenshot(user.id, exitScreenshot, "Exit"),
    ]);

    if (entryUpload.error) return { error: entryUpload.error };
    if (exitUpload.error) return { error: exitUpload.error };

    const updatePayload: Record<string, unknown> = {
        account_id: accountId,
        date,
        instrument,
        instrument_label: str(formData, "instrumentLabel"),
        session: str(formData, "session"),
        session_time: str(formData, "sessionTime"),
        entry_time: str(formData, "entryTime"),
        exit_time: str(formData, "exitTime"),
        direction,
        contracts,
        entry_price: entryPrice,
        exit_price: exitPrice,
        risk_usd: num(formData, "riskUsd"),
        risk_pts: num(formData, "riskPts"),
        reward_usd: num(formData, "rewardUsd"),
        reward_pts: num(formData, "rewardPts"),
        rr_achieved: num(formData, "rrAchieved"),
        pnl,
        intraday_low: intradayLow,
        setup: str(formData, "setup"),
        a_plus_setup: enumStr(formData, "aPlusSetup", ["Yes", "No"] as const),
        trend_direction: enumStr(formData, "trendDirection", ["Uptrend", "Downtrend", "Range"] as const),
        htf_bias: enumStr(formData, "htfBias", ["Bullish", "Bearish", "Neutral"] as const),
        entry_confirmation: enumStr(formData, "entryConfirmation", ["Valid", "Invalid"] as const),
        news_nearby: enumStr(formData, "newsNearby", ["Yes", "No"] as const),
        grade: enumStr(formData, "grade", ["A", "B", "C", "D", "F"] as const),
        confidence_before: num(formData, "confidenceBefore"),
        emotions_before: str(formData, "emotionsBefore"),
        emotions_after: str(formData, "emotionsAfter"),
        followed_plan: enumStr(formData, "followedPlan", ["Yes", "No"] as const),
        revenge_trade: enumStr(formData, "revengeTrade", ["Yes", "No"] as const),
        fomo: enumStr(formData, "fomo", ["Yes", "No"] as const),
        notes: str(formData, "notes"),
    };

    // The form no longer shows every field. Leave a column alone (keep its saved
    // value) when its input wasn't submitted, instead of blanking it out.
    const formKeys: Record<string, string> = {
        instrument_label: "instrumentLabel", session_time: "sessionTime", entry_time: "entryTime",
        exit_time: "exitTime", risk_usd: "riskUsd", risk_pts: "riskPts", reward_usd: "rewardUsd",
        reward_pts: "rewardPts", rr_achieved: "rrAchieved", intraday_low: "intradayLow",
        a_plus_setup: "aPlusSetup", trend_direction: "trendDirection", htf_bias: "htfBias",
        entry_confirmation: "entryConfirmation", news_nearby: "newsNearby",
        confidence_before: "confidenceBefore", emotions_before: "emotionsBefore",
        emotions_after: "emotionsAfter", followed_plan: "followedPlan", revenge_trade: "revengeTrade",
        fomo: "fomo",
    };
    for (const [column, key] of Object.entries(formKeys)) {
        if (!formData.has(key)) delete updatePayload[column];
    }

    // Only overwrite screenshots if a new file was actually uploaded — leave
    // the existing image alone otherwise.
    if (entryUpload.url) updatePayload.entry_screenshot_url = entryUpload.url;
    if (exitUpload.url) updatePayload.exit_screenshot_url = exitUpload.url;

    const ownsAccount = await queryOne(
        "select 1 from accounts where id = $1 and user_id = $2",
        [accountId, user.id]
    );
    if (!ownsAccount) return { error: "Could not find that account." };

    try {
        const updated = await updateOwnedRow("trades", tradeId, user.id, updatePayload);
        if (updated === 0) return { error: "Trade not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not update trade." };
    }

    revalidatePath(`/trades/${tradeId}`);
    revalidatePath("/trades");
    revalidatePath("/");
    return { error: null };
}