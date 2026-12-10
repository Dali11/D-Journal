import { getUser } from "@/lib/session";
import { getUpload } from "@/lib/storage";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
};

// Streams a user's own screenshot from R2; everyone else gets a 404.
export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
    const user = await getUser();
    const segments = params.path ?? [];
    if (!user || segments.length < 2 || segments[0] !== user.id || segments.some((s) => s === ".." || s === "." || s === "")) {
        return new Response("Not found", { status: 404 });
    }

    try {
        const obj = await getUpload(segments);
        if (!obj.Body) return new Response("Not found", { status: 404 });
        const ext = segments[segments.length - 1]?.split(".").pop()?.toLowerCase() ?? "";
        return new Response(Buffer.from(await obj.Body.transformToByteArray()), {
            headers: {
                "Content-Type": TYPES[ext] ?? obj.ContentType ?? "application/octet-stream",
                "Cache-Control": "private, max-age=31536000, immutable",
            },
        });
    } catch {
        return new Response("Not found", { status: 404 });
    }
}
