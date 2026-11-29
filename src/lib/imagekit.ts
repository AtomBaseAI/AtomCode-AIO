/**
 * ImageKit server-side upload helper.
 *
 * Organizes every uploaded asset under a deterministic, analyzable tree so
 * files can be located from the ImageKit dashboard (media library) without
 * guessing:
 *
 *   /atomcode/question-groups/<yyyy-mm>/group_<title-slug>_<timestamp>.<ext>
 *   /atomcode/code-questions/<groupId|unfiled>/codeq_<title-slug>_<timestamp>.<ext>
 *   /atomcode/mcq-questions/<groupId|unfiled>/mcq_<title-slug>_<timestamp>.<ext>
 *   /atomcode/labs/<yyyy-mm>/lab_<title-slug>_<timestamp>.<ext>
 *
 * Plus searchable tags on every file:
 *   "atomcode", the category ("question-group" | "code-question" | "mcq-question"),
 *   "group:<id>" / "question:<id>" when known, and "month:<yyyy-mm>".
 *
 * Auth: ImageKit private key (Basic auth) — NEVER exposed to the client.
 * The public URL endpoint is used only to build/verify the final CDN URL.
 */

const IMAGEKIT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";

export const IMAGEKIT_URL_ENDPOINT =
    process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ?? "";

const IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY ?? "";

/** True when upload credentials are configured; URL-only mode otherwise. */
export const isImageKitEnabled = () =>
    Boolean(IMAGEKIT_PRIVATE_KEY && IMAGEKIT_URL_ENDPOINT);

export type ImageKitCategory =
    | "question-groups"
    | "code-questions"
    | "mcq-questions"
    | "labs";

export interface ImageKitUploadOptions {
    /** Decoded image bytes. */
    data: Uint8Array;
    /** Original client filename (extension is normalized from mimeType). */
    fileName: string;
    /** mime type of the upload — drives the stored file extension. */
    mimeType: string;
    /** Top-level category folder, e.g. "code-questions". */
    category: ImageKitCategory;
    /** Display label used for a descriptive, searchable file name. */
    label?: string;
    /** Owning question-group id (code-questions) — becomes a folder + tag. */
    groupId?: string | null;
    /** Owning entity id (group id or question id) — becomes a tag. */
    entityId?: string | null;
}

export interface ImageKitUploadResult {
    fileId: string;
    name: string;
    filePath: string;
    url: string;
    size: number;
    folder: string;
    tags: string[];
}

/** Filesystem-safe, lowercase, dash-joined slug for file names. */
export function slugify(value: string, maxLen = 60): string {
    const slug = value
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, maxLen)
        .replace(/-+$/g, "");
    return slug || "image";
}

function extensionFor(mimeType: string, fallbackName: string): string {
    switch (mimeType) {
        case "image/jpeg":
            return "jpg";
        case "image/png":
            return "png";
        case "image/webp":
            return "webp";
        case "image/gif":
            return "gif";
        default: {
            const m = /\.([a-z0-9]{2,5})$/i.exec(fallbackName);
            return m ? m[1].toLowerCase() : "png";
        }
    }
}

function timestampTag(d: Date): string {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
}

/**
 * Uploads one image to ImageKit with an organized folder + tags.
 * Throws Error with a user-friendly message on failure.
 */
export async function uploadToImageKit(
    opts: ImageKitUploadOptions
): Promise<ImageKitUploadResult> {
    if (!isImageKitEnabled()) {
        throw new Error(
            "Image uploads are not configured (missing ImageKit credentials)."
        );
    }

    const now = new Date();
    const month = timestampTag(now);
    const ext = extensionFor(opts.mimeType, opts.fileName);
    const label = slugify(opts.label ?? opts.fileName.replace(/\.[^.]+$/, ""));
    const stamp = [
        String(now.getUTCFullYear()),
        String(now.getUTCMonth() + 1).padStart(2, "0"),
        String(now.getUTCDate()).padStart(2, "0"),
    ].join("") + "_" + [
        String(now.getUTCHours()).padStart(2, "0"),
        String(now.getUTCMinutes()).padStart(2, "0"),
        String(now.getUTCSeconds()).padStart(2, "0"),
    ].join("");
    const rand = Math.random().toString(36).slice(2, 6);

    const prefix =
        opts.category === "question-groups"
            ? "group"
            : opts.category === "mcq-questions"
              ? "mcq"
              : opts.category === "labs"
                ? "lab"
                : "codeq";
    const fileName = `${prefix}_${label}_${stamp}_${rand}.${ext}`;

    // Folder layout: category / (group | month bucket) — analyzable either way.
    const folder =
        opts.category === "code-questions"
            ? `/atomcode/code-questions/${opts.groupId ? opts.groupId : "unfiled"}`
            : opts.category === "mcq-questions"
              ? `/atomcode/mcq-questions/${opts.groupId ? opts.groupId : "unfiled"}`
              : opts.category === "labs"
                ? `/atomcode/labs/${month}`
                : `/atomcode/question-groups/${month}`;

    const tags = [
        "atomcode",
        opts.category === "question-groups"
            ? "question-group"
            : opts.category === "mcq-questions"
              ? "mcq-question"
              : opts.category === "labs"
                ? "lab-logo"
                : "code-question",
        `month:${month}`,
    ];
    if (opts.groupId) tags.push(`group:${opts.groupId}`);
    if (opts.entityId && opts.entityId !== opts.groupId) {
        tags.push(
            `${opts.category === "question-groups" ? "group" : "question"}:${opts.entityId}`
        );
    }

    const body = new FormData();
    // ImageKit accepts binary data (Buffer/Blob) in the `file` field.
    body.append(
        "file",
        new Blob([new Uint8Array(opts.data)], { type: opts.mimeType })
    );
    body.append("fileName", fileName);
    body.append("folder", folder);
    body.append("useUniqueFileName", "false");
    body.append("overwriteFile", "false");
    body.append("tags", tags.join(","));

    const auth = Buffer.from(`${IMAGEKIT_PRIVATE_KEY}:`).toString("base64");

    const res = await fetch(IMAGEKIT_UPLOAD_URL, {
        method: "POST",
        headers: {
            Authorization: `Basic ${auth}`,
        },
        body,
    });

    const payload = (await res.json().catch(() => null)) as {
        fileId?: string;
        name?: string;
        filePath?: string;
        url?: string;
        size?: number;
        message?: string;
    } | null;

    if (!res.ok || !payload?.fileId || !payload?.url) {
        throw new Error(
            payload?.message
                ? `ImageKit upload failed: ${payload.message}`
                : `ImageKit upload failed (HTTP ${res.status}).`
        );
    }

    return {
        fileId: payload.fileId,
        name: payload.name ?? fileName,
        filePath: payload.filePath ?? folder,
        url: payload.url,
        size: payload.size ?? opts.data.byteLength,
        folder,
        tags,
    };
}
