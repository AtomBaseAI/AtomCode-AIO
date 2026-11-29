"use client"

// Staff password-reset dialog (admin panel, table row action + edit page).
//
// Two reset modes:
// - Default: the staff member's STAFFNUMBER becomes their password (same
//   convention as students' rollnumber default) — one click.
// - Custom: the admin types a password (min 6 chars) instead.
//
// Either mode hashes server-side and revokes the staff member's old sessions.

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
import { toast } from "sonner"
import { resetpasswordstaff } from "@/actions/staff"

type ResetMode = "default" | "custom"

const ResetPasswordStaff = ({
    uid,
    staffnumber,
    staffName,
}: {
    uid: string
    staffnumber?: string | null
    staffName?: string | null
}) => {
    const [open, setOpen] = useState(false)
    const [mode, setMode] = useState<ResetMode>("default")
    const [customPassword, setCustomPassword] = useState("")
    const [isLoading, startTransition] = useTransition()

    const hasStaffnumber = Boolean(staffnumber && staffnumber.trim())

    const handleSubmit = () => {
        if (mode === "default" && !hasStaffnumber) {
            toast.error("This staff member has no staff ID — use a custom password.")
            return
        }
        if (mode === "custom" && customPassword.trim().length < 6) {
            toast.error("Custom password must be at least 6 characters.")
            return
        }
        startTransition(() => {
            resetpasswordstaff({
                id: uid,
                password:
                    mode === "custom" ? customPassword.trim() : undefined,
            })
                .then((data) => {
                    if (data.success) {
                        setOpen(false)
                        setCustomPassword("")
                        setMode("default")
                        toast.success(data.success)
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
                    aria-label={`Reset password for ${staffName ?? "staff member"}`}
                    title="Reset password"
                >
                    <Key className="size-5 text-amber-600" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle>Reset staff password</DialogTitle>
                    <DialogDescription>
                        {staffName
                            ? `Choose how to reset the password for ${staffName}. Their active sessions will be signed out.`
                            : "Choose how to reset this staff member's password. Their active sessions will be signed out."}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4">
                    <RadioGroup
                        value={mode}
                        onValueChange={(v) => setMode(v as ResetMode)}
                        className="grid gap-3"
                    >
                        {/* Default = staffnumber */}
                        <div
                            className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${mode === "default" ? "border-primary/60 bg-primary/5" : ""}`}
                        >
                            <RadioGroupItem
                                value="default"
                                id={`reset-default-${uid}`}
                                className="mt-0.5"
                                disabled={!hasStaffnumber}
                            />
                            <div className="grid gap-1">
                                <Label
                                    htmlFor={`reset-default-${uid}`}
                                    className="font-medium"
                                >
                                    Reset to default password
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    {hasStaffnumber ? (
                                        <>
                                            The password becomes the staff ID{" "}
                                            <span className="font-mono font-medium text-foreground">
                                                {staffnumber}
                                            </span>
                                        </>
                                    ) : (
                                        "No staff ID on file — enter a custom password instead."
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
                                id={`reset-custom-${uid}`}
                                className="mt-0.5"
                            />
                            <div className="grid flex-1 gap-2">
                                <Label
                                    htmlFor={`reset-custom-${uid}`}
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
                                (mode === "default" && !hasStaffnumber) ||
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

export default ResetPasswordStaff
