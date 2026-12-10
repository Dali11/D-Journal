"use server";

import { query, queryOne } from "@/lib/db";
import { getUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type ReportFormResult = { error: string | null; saved?: boolean };

function str(formData: FormData, key: string): string | null {
    const raw = formData.get(key);
    if (raw === null) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
}

export async function saveReportReflection(
    _prevState: ReportFormResult,
    formData: FormData
): Promise<ReportFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to save a report." };

    const accountId = str(formData, "accountId");
    const fromDate = str(formData, "fromDate");
    const toDate = str(formData, "toDate");

    if (!accountId || !fromDate || !toDate) {
        return { error: "Missing account or date range." };
    }

    try {
        const res = await query(
            `insert into reports
                (user_id, account_id, from_date, to_date, title, what_went_well, what_to_improve, focus_next)
             select $1::text, a.id, $3::date, $4::date, $5::text, $6::text, $7::text, $8::text from accounts a
             where a.id = $2 and a.user_id = $1
             on conflict (user_id, account_id, from_date, to_date) do update set
                title = excluded.title,
                what_went_well = excluded.what_went_well,
                what_to_improve = excluded.what_to_improve,
                focus_next = excluded.focus_next,
                updated_at = now()
             returning id`,
            [user.id, accountId, fromDate, toDate, str(formData, "title"),
             str(formData, "whatWentWell"), str(formData, "whatToImprove"), str(formData, "focusNext")]
        );
        if (res.length === 0) return { error: "Account not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save report." };
    }

    revalidatePath("/reports");
    return { error: null, saved: true };
}
