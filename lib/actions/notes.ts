"use server";

import { query, queryOne } from "@/lib/db";
import { getUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type NoteFormResult = { error: string } | { error: null };

function str(formData: FormData, key: string): string | null {
    const raw = formData.get(key);
    if (raw === null) return null;
    const s = String(raw).trim();
    return s === "" ? null : s;
}

function parseTags(raw: string | null): string[] {
    if (!raw) return [];
    return Array.from(
        new Set(
            raw
                .split(",")
                .map((t) => t.trim().toLowerCase())
                .filter(Boolean)
        )
    );
}

export async function createNote(
    _prevState: NoteFormResult,
    formData: FormData
): Promise<NoteFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to add a note." };

    const accountId = str(formData, "accountId");
    const title = str(formData, "title");
    const body = str(formData, "body") ?? "";
    const resolution = str(formData, "resolution") ?? "";
    const tags = parseTags(str(formData, "tags"));
    const tradeId = str(formData, "tradeId");
    const pinned = formData.get("pinned") === "on";

    if (!accountId) return { error: "Select an account." };
    if (!title) return { error: "Give the note a title." };

    try {
        const res = await query(
            `insert into notes (user_id, account_id, trade_id, title, body, resolution, tags, pinned)
             select $1::text, a.id, (select t.id from trades t where t.id = $3::uuid and t.user_id = $1::text),
                    $4::text, $5::text, $6::text, $7::text[], $8::boolean
             from accounts a where a.id = $2 and a.user_id = $1
             returning id`,
            [user.id, accountId, tradeId, title, body, resolution, tags, pinned]
        );
        if (res.length === 0) return { error: "Account not found." };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not save note." };
    }

    revalidatePath("/notes");
    redirect("/notes");
}

export async function updateNote(
    _prevState: NoteFormResult,
    formData: FormData
): Promise<NoteFormResult> {
    const user = await getUser();

    if (!user) return { error: "You must be signed in to edit a note." };

    const noteId = str(formData, "noteId");
    const title = str(formData, "title");
    const body = str(formData, "body") ?? "";
    const resolution = str(formData, "resolution") ?? "";
    const tags = parseTags(str(formData, "tags"));
    const tradeId = str(formData, "tradeId");
    const pinned = formData.get("pinned") === "on";

    if (!noteId) return { error: "Missing note." };
    if (!title) return { error: "Give the note a title." };

    try {
        await query(
            `update notes set title = $1, body = $2, resolution = $3, tags = $4,
                    trade_id = (select t.id from trades t where t.id = $5 and t.user_id = $8),
                    pinned = $6, updated_at = now()
             where id = $7 and user_id = $8`,
            [title, body, resolution, tags, tradeId, pinned, noteId, user.id]
        );
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Could not update note." };
    }

    revalidatePath("/notes");
    revalidatePath(`/notes/${noteId}`);
    redirect("/notes");
}

export async function deleteNote(noteId: string): Promise<void> {
    const user = await getUser();
    if (!user) return;
    await query("delete from notes where id = $1 and user_id = $2", [noteId, user.id]);
    revalidatePath("/notes");
}

export async function toggleNotePinned(noteId: string, pinned: boolean): Promise<void> {
    const user = await getUser();
    if (!user) return;
    await query(
        "update notes set pinned = $1, updated_at = now() where id = $2 and user_id = $3",
        [!pinned, noteId, user.id]
    );
    revalidatePath("/notes");
}