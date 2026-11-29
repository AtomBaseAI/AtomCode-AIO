"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { LoaderIcon, Trash } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { ConfirmDeleteInput, isConfirmDeleteText } from "@/components/ui/confirm-delete"
import SmartDeleteCleanup from "@/components/ui/smart-delete-cleanup"
import { deletelab } from "@/actions/lab"

/**
 * Delete-lab dialog — smart delete: lists the lab's dependent records
 * (enrollments, attempt data) with per-section pre-cleanup, and the final
 * delete cascades whatever is left inside one transaction. Questions are
 * never deleted — they stay in their question-group banks.
 */
const LabDeleteDialog = ({ labId, labTitle }: { labId: string; labTitle: string }) => {
    const router = useRouter()
    const [isLoading, startTransition] = useTransition()
    const [open, setOpen] = useState(false)
    const [confirmText, setConfirmText] = useState("")

    const handleDelete = () => {
        if (!isConfirmDeleteText(confirmText)) return
        startTransition(() => {
            deletelab(labId)
                .then((data) => {
                    if (data.error) {
                        toast.error(data.error)
                    }
                    if (data.success) {
                        toast.success(data.success)
                        setTimeout(() => setOpen(false), 500)
                        router.refresh()
                    }
                })
                .catch(() => toast.error("Something went wrong!"))
        })
    }

    return (
        <Dialog open={open} onOpenChange={(o) => { setConfirmText(""); setOpen(o) }}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className="border-destructive bg-transparent hover:bg-red-400/20"
                    aria-label={`Delete lab ${labTitle}`}
                >
                    <Trash className="size-5 text-destructive" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[460px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Delete Lab</DialogTitle>
                </DialogHeader>
                <DialogDescription>
                    This will permanently delete &quot;{labTitle}&quot; and its related
                    records. Questions inside the lab are NOT deleted — they stay in
                    their question-group banks.
                </DialogDescription>
                <div className="grid gap-6">
                    {/* Cleanup sections — run before the final delete */}
                    <SmartDeleteCleanup entity="lab" id={labId} />

                    <div className="grid gap-2">
                        <ConfirmDeleteInput value={confirmText} onValueChange={setConfirmText} />
                        <p className="text-muted-foreground text-xs">
                            Tip: the delete button below also clears any records left behind automatically.
                        </p>
                        <span className="grid w-full grid-cols-2 gap-2">
                            <DialogClose asChild>
                                <Button variant="outline" className="w-full">
                                    Cancel
                                </Button>
                            </DialogClose>
                            <Button
                                disabled={isLoading || !isConfirmDeleteText(confirmText)}
                                variant="destructive"
                                className="w-full"
                                onClick={handleDelete}
                            >
                                {isLoading && (
                                    <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Delete
                            </Button>
                        </span>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default LabDeleteDialog
