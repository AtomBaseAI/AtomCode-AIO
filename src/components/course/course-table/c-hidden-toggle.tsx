"use client"

// Super-admin-only course hide/unhide toggle.
// Hidden courses disappear from every role except the super admin —
// admins, staff, students and the desktop API never see them.

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, LoaderIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toggleCourseHidden } from "@/actions/visibility"

export function CourseHiddenToggle({
  cid,
  title,
  hidden,
}: {
  cid: string
  title: string
  hidden: boolean
}) {
  const [isHidden, setIsHidden] = useState(hidden)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  const toggle = () => {
    const next = !isHidden
    const prev = isHidden
    setIsHidden(next)
    startTransition(async () => {
      try {
        const res = await toggleCourseHidden({ id: cid, hidden: next })
        if (res.error) {
          setIsHidden(prev)
          toast.error(res.error)
          return
        }
        toast.success(res.success ?? "Saved")
        // Lists, dashboards and pickers render from these settings.
        router.refresh()
      } catch {
        setIsHidden(prev)
        toast.error("Something went wrong!")
      }
    })
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={isHidden ? `Unhide course ${title}` : `Hide course ${title}`}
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
            : "Hide this course from every role except super admin"}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default CourseHiddenToggle
