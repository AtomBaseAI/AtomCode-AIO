"use client"

// Password-reset dialog for the /students/resetpasswords table.
//
// Same two modes as the students-table reset modal:
// - Default: the student's ROLLNUMBER becomes their password — one click.
// - Custom: the admin types a password (min 6 chars) instead.
//
// Resolving also marks the originating request RESOLVED (audit trail) and
// revokes the student's old sessions.

import { Button } from "@/components/ui/button"
import { Key, LoaderIcon } from "lucide-react"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { resolvePasswordResetRequest } from "@/actions/reset-requests"

type ResetMode = "default" | "custom"

const ResetRequestModel = ({
    requestId,
    rollnumber,
    studentName,
}: {
    requestId: string
    rollnumber?: string | null
    studentName?: string | null
}) => {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [mode, setMode] = useState<ResetMode>("default")
    const [customPassword, setCustomPassword] = useState("")
    const [isLoading, startTransition] = useTransition()

    const hasRollnumber = Boolean(rollnumber && rollnumber.trim())

    const handleSubmit = () => {
        if (mode === "default" && !hasRollnumber) {
            toast.error("This student has no rollnumber — use a custom password.")
            return
        }
        if (mode === "custom" && customPassword.trim().length < 6) {
            toast.error("Custom password must be at least 6 characters.")
            return
        }
        startTransition(() => {
            resolvePasswordResetRequest({
                id: requestId,
                password: mode === "custom" ? customPassword.trim() : undefined,
            })
                .then((data) => {
                    if (data.success) {
                        setOpen(false)
                        setCustomPassword("")
                        setMode("default")
                        toast.success(data.success)
                        router.refresh()
                    } else if (data.error) {
                        toast.error(data.error)
                    }
                })
                .catch(() => toast.error("Something went wrong!"))
        })
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                if (!o) {
                    setCustomPassword("")
                    setMode("default")
                }
                setOpen(o)
            }}
        >
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className="border-amber-500/50 bg-transparent hover:bg-amber-500/10"
                    aria-label={`Reset password for ${studentName ?? "student"}`}
                    title="Reset password"
                >
                    <Key className="size-5 text-amber-600" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle>Reset student password</DialogTitle>
                    <DialogDescription>
                        {studentName
                            ? `Choose how to reset the password for ${studentName}. Approving this request marks it resolved and signs the student out.`
                            : "Choose how to reset this student's password. Approving marks the request resolved and signs the student out."}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4">
                    <RadioGroup
                        value={mode}
                        onValueChange={(v) => setMode(v as ResetMode)}
                        className="grid gap-3"
                    >
                        {/* Default = rollnumber */}
                        <div
                            className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${mode === "default" ? "border-primary/60 bg-primary/5" : ""}`}
                        >
                            <RadioGroupItem
                                value="default"
                                id={`rr-default-${requestId}`}
                                className="mt-0.5"
                                disabled={!hasRollnumber}
                            />
                            <div className="grid gap-1">
                                <Label
                                    htmlFor={`rr-default-${requestId}`}
                                    className="font-medium"
                                >
                                    Reset to default password
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    {hasRollnumber ? (
                                        <>
                                            The password becomes the student&apos;s
                                            rollnumber{" "}
                                            <span className="font-mono font-medium text-foreground">
                                                {rollnumber}
                                            </span>
                                        </>
                                    ) : (
                                        "No rollnumber on file — enter a custom password instead."
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Custom password */}
                        <div
                            className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${mode === "custom" ? "border-primary/60 bg-primary/5" : ""}`}
                        >
                            <RadioGroupItem
                                value="custom"
                                id={`rr-custom-${requestId}`}
                                className="mt-0.5"
                            />
                            <div className="grid flex-1 gap-2">
                                <Label
                                    htmlFor={`rr-custom-${requestId}`}
                                    className="font-medium"
                                >
                                    Enter custom password
                                </Label>
                                <Input
                                    type="text"
                                    value={customPassword}
                                    onChange={(e) => {
                                        setCustomPassword(e.target.value)
                                        if (e.target.value) setMode("custom")
                                    }}
                                    placeholder="Minimum 6 characters"
                                    autoComplete="off"
                                    disabled={isLoading}
                                    onFocus={() => setMode("custom")}
                                    aria-label="Custom password"
                                />
                            </div>
                        </div>
                    </RadioGroup>

                    <span className="grid w-full grid-cols-2 gap-2">
                        <DialogClose asChild>
                            <Button variant="outline" className="w-full" disabled={isLoading}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            className="w-full"
                            disabled={
                                isLoading ||
                                (mode === "default" && !hasRollnumber) ||
                                (mode === "custom" && customPassword.trim().length < 6)
                            }
                            onClick={handleSubmit}
                        >
                            {isLoading && (
                                <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Reset password
                        </Button>
                    </span>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default ResetRequestModel
