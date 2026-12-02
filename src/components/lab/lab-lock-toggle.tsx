"use client"

// Super-admin-only lab lock/unlock toggle.
// Locked labs stay VISIBLE to every role (with a Locked badge) but become
// read-only: edit, delete, enrollment changes and question attach/detach
// are blocked for non-super-admins (server-side guards enforce this on
// every lab-mutating action). Students keep practicing the frozen content.
//
// Locking is guarded by a confirmation dialog — the lock icon only opens
// the dialog and the write happens after Confirm. Unlocking is direct.

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Lock, LockOpen, LoaderIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toggleLabLocked } from "@/actions/visibility"

export function LabLockToggle({
  labId,
  title,
  locked,
}: {
  labId: string
  title: string
  locked: boolean
}) {
  const [isLocked, setIsLocked] = useState(locked)
  const [pending, startTransition] = useTransition()
  // Confirmation dialog for locking (unlock is direct).
  const [confirmOpen, setConfirmOpen] = useState(false)
  const router = useRouter()

  const runToggle = (next: boolean) => {
    const prev = isLocked
    setIsLocked(next)
    startTransition(async () => {
      try {
        const res = await toggleLabLocked({ id: labId, value: next })
        if (res.error) {
          setIsLocked(prev)
          toast.error(res.error)
          return
        }
        toast.success(res.success ?? "Saved")
        router.refresh()
      } catch {
        setIsLocked(prev)
        toast.error("Something went wrong!")
      }
    })
  }

  const toggle = () => {
    // Locking needs confirmation; unlocking is safe to do directly.
    if (!isLocked) {
      setConfirmOpen(true)
      return
    }
    runToggle(false)
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={isLocked ? `Unlock lab ${title}` : `Lock lab ${title}`}
            disabled={pending}
            onClick={toggle}
            className={
              isLocked
                ? "border-red-500/60 bg-red-500/10 hover:bg-red-500/20"
                : "border-primary bg-transparent hover:bg-purple-700/10"
            }
          >
            {pending ? (
              <LoaderIcon className="size-5 text-muted-foreground" aria-hidden />
            ) : isLocked ? (
              <Lock className="size-5 text-red-600" aria-hidden />
            ) : (
              <LockOpen className="size-5 text-primary" aria-hidden />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">
          {isLocked
            ? "Locked — read-only for admins and staff. Click to unlock."
            : "Lock this lab — admins and staff can view but not modify it"}
        </TooltipContent>
      </Tooltip>

      {/* Lock confirmation — writing only happens after Confirm */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmOpen(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Lock lab &ldquo;{title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              The lab stays visible to admins, staff and students (with a
              Locked badge), but its content is frozen — admins can no longer
              edit it, delete it, change enrollments or add/remove questions.
              Students can keep practicing. You can unlock it anytime.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                setConfirmOpen(false)
                runToggle(true)
              }}
              disabled={pending}
            >
              {pending && <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />}
              Lock lab
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  )
}

export default LabLockToggle
