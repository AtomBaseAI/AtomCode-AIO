"use client"

import * as React from "react"
import { ImagePlus, Link2, LoaderIcon, Trash2, UploadCloud } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const ACCEPTED_MIME = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
]
const MAX_MB = 5

export interface ImagePickerFieldProps {
    /** Current image URL ("" = none). */
    value: string
    /** Called with the new URL on every change (upload success, manual URL, removal). */
    onChange: (url: string) => void
    /** Disables all controls (e.g. while the parent form is submitting). */
    disabled?: boolean
    /** ImageKit categorization — drives the server-side folder + tags. */
    category: "question-groups" | "code-questions" | "mcq-questions" | "labs"
    /** Display label used for a descriptive, searchable ImageKit filename. */
    label?: string
    /** Owning question-group id (groups code-question uploads per group). */
    groupId?: string
    /** Owning entity id (group/question id) — stored as an ImageKit tag. */
    entityId?: string
    /** Accessible label for the picker. */
    ariaLabel?: string
}

/**
 * Reusable image picker with two modes:
 *  - "Upload": drag & drop / browse → POSTs to /api/uploads/image (ImageKit,
 *    server-side private-key upload) and stores the returned CDN URL.
 *  - "URL": paste any https image URL directly.
 * Renders a live preview with a remove action.
 */
export function ImagePickerField({
    value,
    onChange,
    disabled = false,
    category,
    label,
    groupId,
    entityId,
    ariaLabel = "Image",
}: ImagePickerFieldProps) {
    const [uploading, setUploading] = React.useState(false)
    const [error, setError] = React.useState<string | undefined>("")
    const [dragActive, setDragActive] = React.useState(false)
    // URLs whose preview failed to load (no reset needed — keyed by URL).
    const [brokenUrls, setBrokenUrls] = React.useState<ReadonlySet<string>>(
        () => new Set<string>()
    )
    const inputRef = React.useRef<HTMLInputElement | null>(null)

    const current = value ?? ""
    const previewBroken = current.length > 0 && brokenUrls.has(current)

    const markBroken = (url: string) => {
        setBrokenUrls((prev) => {
            const next = new Set(prev)
            next.add(url)
            return next
        })
    }

    const handleUpload = React.useCallback(
        async (file: File) => {
            setError("")
            if (!ACCEPTED_MIME.includes(file.type)) {
                setError("Unsupported image type — use JPEG, PNG, WebP or GIF.")
                return
            }
            if (file.size > MAX_MB * 1024 * 1024) {
                setError(`Image is too large — maximum ${MAX_MB} MB.`)
                return
            }
            if (file.size === 0) {
                setError("The selected file is empty.")
                return
            }

            setUploading(true)
            try {
                const form = new FormData()
                form.append("file", file)
                form.append("category", category)
                if (label) form.append("label", label)
                if (groupId) form.append("groupId", groupId)
                if (entityId) form.append("entityId", entityId)

                const res = await fetch("/api/uploads/image", {
                    method: "POST",
                    body: form,
                })
                const data = await res.json().catch(() => null)
                if (!res.ok) {
                    setError(data?.error ?? "Image upload failed.")
                    return
                }
                toast.success("Image uploaded to ImageKit")
                onChange(data.url as string)
            } catch {
                setError("Network error — upload failed. Please try again.")
            } finally {
                setUploading(false)
            }
        },
        [onChange, category, entityId, groupId, label]
    )

    const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        setDragActive(false)
        if (disabled || uploading) return
        const file = e.dataTransfer.files?.[0]
        if (file) void handleUpload(file)
    }

    const hasImage = Boolean(current)

    return (
        <div className="grid gap-2">
            <Tabs
                defaultValue={hasImage ? "url" : "upload"}
                className="w-full"
            >
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="upload" className="gap-1.5">
                        <UploadCloud className="size-4" /> Upload
                    </TabsTrigger>
                    <TabsTrigger value="url" className="gap-1.5">
                        <Link2 className="size-4" /> URL
                    </TabsTrigger>
                </TabsList>

                {/* Upload tab — drag & drop zone + hidden file input */}
                <TabsContent value="upload" className="mt-2">
                    <div
                        role="button"
                        tabIndex={0}
                        aria-label={`${ariaLabel}: upload image`}
                        onClick={() =>
                            !disabled && !uploading && inputRef.current?.click()
                        }
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault()
                                if (!disabled && !uploading)
                                    inputRef.current?.click()
                            }
                        }}
                        onDragOver={(e) => {
                            e.preventDefault()
                            if (!disabled && !uploading) setDragActive(true)
                        }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={onDrop}
                        className={`flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed p-4 text-center transition-colors ${
                            dragActive
                                ? "border-primary bg-primary/5"
                                : "border-border hover:bg-muted/40"
                        } ${disabled || uploading ? "cursor-not-allowed opacity-60" : ""}`}
                    >
                        {uploading ? (
                            <>
                                <LoaderIcon className="size-5 animate-spin text-primary" />
                                <p className="text-sm text-muted-foreground">
                                    Uploading to ImageKit…
                                </p>
                            </>
                        ) : (
                            <>
                                <ImagePlus className="size-5 text-muted-foreground" />
                                <p className="text-sm text-muted-foreground">
                                    Drag &amp; drop an image here, or{" "}
                                    <span className="font-medium text-foreground underline underline-offset-2">
                                        browse
                                    </span>
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    JPEG, PNG, WebP or GIF — max {MAX_MB} MB
                                </p>
                            </>
                        )}
                    </div>
                    <input
                        ref={inputRef}
                        type="file"
                        accept={ACCEPTED_MIME.join(",")}
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0]
                            // Reset so picking the same file again re-triggers onChange.
                            e.target.value = ""
                            if (file) void handleUpload(file)
                        }}
                        disabled={disabled || uploading}
                    />
                </TabsContent>

                {/* URL tab — paste a direct image link */}
                <TabsContent value="url" className="mt-2">
                    <Input
                        value={current}
                        onChange={(e) => onChange(e.target.value)}
                        disabled={disabled || uploading}
                        placeholder="https://ik.imagekit.io/… (paste image URL)"
                        type="text"
                        inputMode="url"
                        autoComplete="off"
                        aria-label={`${ariaLabel}: image URL`}
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                        Paste a direct image URL (https). It is stored as-is —
                        no upload happens.
                    </p>
                </TabsContent>
            </Tabs>

            {error && (
                <p className="text-sm text-destructive" role="alert">
                    {error}
                </p>
            )}

            {/* Live preview */}
            {current && !previewBroken ? (
                <div className="relative w-fit">
                    <img
                        src={current}
                        alt={`${ariaLabel} preview`}
                        className="h-24 w-auto max-w-full rounded-md border object-contain"
                        onError={() => markBroken(current)}
                    />
                    <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -right-2 -top-2 size-6 rounded-full"
                        aria-label="Remove image"
                        disabled={disabled || uploading}
                        onClick={() => onChange("")}
                    >
                        <Trash2 className="size-3.5" />
                    </Button>
                </div>
            ) : current && previewBroken ? (
                <div className="flex items-center gap-2 text-sm text-destructive">
                    Preview unavailable — check the URL.
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled || uploading}
                        onClick={() => onChange("")}
                    >
                        Remove
                    </Button>
                </div>
            ) : null}
        </div>
    )
}

export default ImagePickerField
