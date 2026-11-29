"use client"

// Reject (dismiss) action for a password-reset request row — icon button
// with a confirm dialog, marks the request REJECTED.

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { LoaderIcon, XCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { rejectPasswordResetRequest } from "@/actions/reset-requests"

const RejectRequest = ({
    requestId,
    studentName,
}: {
    requestId: string
    studentName?: string | null
}) => {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [isLoading, startTransition] = useTransition()

    const handleReject = () => {
        startTransition(() => {
            rejectPasswordResetRequest(requestId)
                .then((data) => {
                    if (data.success) {
                        setOpen(false)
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
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className="border-red-500/50 bg-transparent hover:bg-red-500/10"
                    aria-label={`Reject password reset request${studentName ? ` for ${studentName}` : ""}`}
                    title="Reject request"
                >
                    <XCircle className="size-5 text-red-600" />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="sm:max-w-[440px]">
                <AlertDialogHeader>
                    <AlertDialogTitle>Reject reset request?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {studentName
                            ? `This dismisses ${studentName}'s password reset request without changing their password. The student keeps their current password.`
                            : "This dismisses the password reset request without changing the student's password."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="grid w-full grid-cols-2 gap-2 sm:justify-end">
                    <AlertDialogCancel className="w-full" disabled={isLoading}>
                        Cancel
                    </AlertDialogCancel>
                    <Button
                        variant="destructive"
                        className="w-full"
                        disabled={isLoading}
                        onClick={handleReject}
                    >
                        {isLoading && (
                            <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Reject request
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export default RejectRequest
