import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Screenshots live in a private Cloudflare R2 bucket (S3-compatible). Public access
// stays disabled: the browser only ever sees /uploads/<userId>/..., which
// app/uploads/[...path]/route.ts authorises and streams from R2.
const PREFIX = (process.env.R2_PREFIX ?? "trade-screenshots").replace(/^\/+|\/+$/g, "");

const globalForR2 = globalThis as unknown as { r2?: S3Client };

function client(): S3Client {
    if (!globalForR2.r2) {
        globalForR2.r2 = new S3Client({
            region: "auto",
            endpoint: process.env.R2_ENDPOINT,
            credentials: {
                accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
                secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
            },
        });
    }
    return globalForR2.r2;
}

export const R2_BUCKET = process.env.R2_BUCKET ?? "";

/** Object key for a /uploads/<segments> path. */
export const objectKey = (segments: string[]) => [PREFIX, ...segments].join("/");

export async function getUpload(segments: string[]) {
    return client().send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: objectKey(segments) }));
}

const ALLOWED: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
};
const MAX_BYTES = 10 * 1024 * 1024;

export async function saveUpload(
    userId: string,
    picked: File,
    label: string,
    sub?: string
): Promise<{ url: string | null; error?: string }> {
    const ext = picked.name.split(".").pop()?.toLowerCase() || "png";
    const contentType = ALLOWED[ext];
    if (!contentType) {
        return { url: null, error: `${label} screenshot must be a PNG, JPG, GIF or WebP image.` };
    }
    if (picked.size > MAX_BYTES) {
        return { url: null, error: `${label} screenshot is larger than 10 MB.` };
    }

    const safeLabel = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "screenshot";
    const rel = [userId, ...(sub ? [sub] : []), `${crypto.randomUUID()}-${safeLabel}.${ext}`];

    try {
        await client().send(
            new PutObjectCommand({
                Bucket: R2_BUCKET,
                Key: objectKey(rel),
                Body: Buffer.from(await picked.arrayBuffer()),
                ContentType: contentType,
            })
        );
    } catch (e) {
        return { url: null, error: `${label} screenshot upload failed: ${e instanceof Error ? e.message : "storage error"}` };
    }
    return { url: `/uploads/${rel.join("/")}` };
}
