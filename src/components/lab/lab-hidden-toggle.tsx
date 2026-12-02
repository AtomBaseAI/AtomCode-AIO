"use client"

// Super-admin-only lab hide/unhide toggle.
// Hidden labs disappear from every role except the super admin —
// admins lose them in the labs grid, staff/students never see them at
// all, and deep links resolve as "not found" for those roles.
//
// Hiding is a platform-wide, user-visible decision, so it is guarded by a
// confirmation dialog: the eye icon only opens the dialog and the write
// happens after Confirm. Unhiding stays a one-click action.

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, LoaderIcon } from "lucide-react"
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
import { toggleLabHidden } from "@/actions/visibility"

export function LabHiddenToggle({
  labId,
  title,
  hidden,
}: {
  labId: string
  title: string
  hidden: boolean
}) {
  const [isHidden, setIsHidden] = useState(hidden)
  const [pending, startTransition] = useTransition()
  // Confirmation dialog for hiding (unhide is direct).
  const [confirmOpen, setConfirmOpen] = useState(false)
  const router = useRouter()

  const runToggle = (next: boolean) => {
    const prev = isHidden
    setIsHidden(next)
    startTransition(async () => {
      try {
        const res = await toggleLabHidden({ id: labId, value: next })
        if (res.error) {
          setIsHidden(prev)
          toast.error(res.error)
          return
        }
        toast.success(res.success ?? "Saved")
        router.refresh()
      } catch {
        setIsHidden(prev)
        toast.error("Something went wrong!")
      }
    })
  }

  const toggle = () => {
    // Hiding needs confirmation; unhiding is safe to do directly.
    if (!isHidden) {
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
            aria-label={isHidden ? `Unhide lab ${title}` : `Hide lab ${title}`}
            disabled={pending}
            onClick={toggle}
            className={
              isHidden
                ? "border-amber-500/60 bg-amber-500/10 hover:bg-amber-500/20"
                : "border-primary bg-transparent hover:bg-purple-700/10"
            }
          >
            {pending ? (
              <LoaderIcon className="size-5 text-muted-foreground" aria-hidden />
            ) : isHidden ? (
              <EyeOff className="size-5 text-amber-600" aria-hidden />
            ) : (
              <Eye className="size-5 text-primary" aria-hidden />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">
          {isHidden
            ? "Hidden — visible only to super admin. Click to unhide."
            : "Hide this lab from every role except super admin"}
        </TooltipContent>
      </Tooltip>

      {/* Hide confirmation — writing only happens after Confirm */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmOpen(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hide lab &ldquo;{title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This lab will disappear from every role except the super admin —
              admins lose it in the labs grid, staff and enrolled students no
              longer see it, and deep links resolve as &ldquo;not found&rdquo;
              for them. Nothing is deleted and it can be unhidden anytime.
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
              Hide lab
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  )
}

export default LabHiddenToggle
