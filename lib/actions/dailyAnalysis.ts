"use server";

import { query } from "@/lib/db";
import { getUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";
import { revalidatePath } from "next/cache";
import type { DailyAnalysisPhase } from "@/lib/types";

export type PhaseFormResult = { error: string } | { error: null; saved?: boolean };
export type ScreenshotFormResult = { error: string } | { error: null };

function str(formData: FormData, key: string): string | null {
    const raw = formData.get(key);
    if (raw === null) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
}

function file(formData: FormData, key: string): File | null {
    const raw = formData.get(key);
    if (!(raw instanceof File) || raw.size === 0) return null;
    return raw;
}

const uploadDailyScreenshot = (userId: string, picked: File, label: string) =>
    saveUpload(userId, picked, label, "daily");

async function savePhase(
    formData: FormData,
    fields: Record<string, string>
): Promise<PhaseFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to save this." };

    const accountId = str(formData, "accountId");
    const date = str(formData, "date");

    if (!accountId || !date) return { error: "Missing account or date." };

    const columns = Object.keys(fields);
    const values = columns.map((column) => str(formData, fields[column]!));

    try {
        const res = await query(
            `insert into daily_analyses (user_id, account_id, date, ${columns.join(", ")})
             select $1::text, a.id, $3::date, ${columns.map((_, i) => `$${i + 4}::text`).join(", ")}
             from accounts a where a.id = $2::uuid and a.user_id = $1::text
             on conflict (user_id, account_id, date) do update set
                ${columns.map((c) => `${c} = excluded.${c}`).join(", ")}, updated_at = now()
             returning id`,
            [user.id, accountId, date, ...values]
        );
        if (res.length === 0) return { error: "Account not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save." };
    }

    revalidatePath("/daily");
    return { error: null, saved: true };
}

export async function savePreSession(
    _prevState: PhaseFormResult,
    formData: FormData
): Promise<PhaseFormResult> {
    return savePhase(formData, {
        htf_bias: "htfBias",
        key_levels: "keyLevels",
        news_events: "newsEvents",
        plan: "plan",
    });
}

export async function saveMidSession(
    _prevState: PhaseFormResult,
    formData: FormData
): Promise<PhaseFormResult> {
    return savePhase(formData, {
        market_update: "marketUpdate",
        emotional_state: "emotionalState",
        deviations: "deviations",
    });
}

export async function saveEndOfDay(
    _prevState: PhaseFormResult,
    formData: FormData
): Promise<PhaseFormResult> {
    return savePhase(formData, {
        what_happened: "whatHappened",
        lessons: "lessons",
        what_to_repeat: "whatToRepeat",
        what_to_improve: "whatToImprove",
    });
}

export async function addDailyAnalysisScreenshot(
    _prevState: ScreenshotFormResult,
    formData: FormData
): Promise<ScreenshotFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to add a screenshot." };

    const accountId = str(formData, "accountId");
    const date = str(formData, "date");
    const phase = str(formData, "phase") as DailyAnalysisPhase | null;
    const label = str(formData, "label") ?? "Screenshot";
    const picked = file(formData, "file");

    if (!accountId || !date) return { error: "Missing account or date." };
    if (!phase || !["pre", "mid", "end"].includes(phase)) return { error: "Missing phase." };
    if (!picked) return { error: "Choose an image to upload." };

    const uploaded = await uploadDailyScreenshot(user.id, picked, label);
    if (uploaded.error) return { error: uploaded.error };
    if (!uploaded.url) return { error: "Upload failed." };

    try {
        const res = await query(
            `insert into daily_analysis_screenshots (user_id, account_id, date, phase, url, label, position)
             select $1::text, a.id, $3::date, $4::text, $5::text, $6::text,
                    (select count(*)::int from daily_analysis_screenshots x
                      where x.account_id = a.id and x.date = $3::date and x.phase = $4::text and x.user_id = $1::text)
             from accounts a where a.id = $2::uuid and a.user_id = $1::text
             returning id`,
            [user.id, accountId, date, phase, uploaded.url, label]
        );
        if (res.length === 0) return { error: "Account not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save screenshot." };
    }

    revalidatePath("/daily");
    return { error: null };
}

export async function deleteDailyAnalysisScreenshot(screenshotId: string): Promise<void> {
    const user = await getUser();
    if (!user) return;
    await query("delete from daily_analysis_screenshots where id = $1 and user_id = $2", [screenshotId, user.id]);
    revalidatePath("/daily");
}