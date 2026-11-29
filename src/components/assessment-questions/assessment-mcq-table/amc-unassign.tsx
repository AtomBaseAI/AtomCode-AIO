"use client"

import { Button } from '@/components/ui/button'
import { Link2Off, LoaderIcon } from 'lucide-react'
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { useState, useTransition } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { toast } from 'sonner'
import { unassignassessmentmcq } from '@/actions/mcq'

/**
 * Row-level "Unassign" action for the assessment MCQ table.
 *
 * Clears the nullable assessmentsId FK — the MCQ itself stays in the
 * question bank and can be assigned to an assessment again, so it is
 * intentionally NOT styled/worded as a destructive delete.
 */
const UnassignAssessmentMCQ = ({ mcqId, aid }: { mcqId: string, aid?: string }) => {
    // The assessment id comes from the route (/admin/courses/[cid]/assessments/[aid]/mcq)
    // — MCQ rows carry their own assessmentsId, but resolving from the route
    // keeps the action bound to the page the admin is looking at.
    const routeAid = useParams<{ aid: string }>()?.aid
    const assessmentId = aid || routeAid || ""

    const [isLoading, startTransition] = useTransition()
    const [open, setOpen] = useState(false)
    const router = useRouter()

    const handleUnassign = () => {
        startTransition(() => {
            unassignassessmentmcq(mcqId, assessmentId)
                .then((data) => {
                    if (data.error) {
                        toast.error(data.error)
                    }
                    if (data.success) {
                        setOpen(false)
                        toast.success(data.success)
                        router.refresh()
                    }
                })
                .catch(() => toast.error("Something went wrong!"))
        })
    }

    return (
        <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
            <DialogTrigger asChild>
                <Button
                    variant='outline'
                    size='icon'
                    title="Unassign from assessment"
                    className="border-amber-500/70 bg-transparent hover:bg-amber-500/15"
                >
                    <Link2Off className="size-5 bg-transparent text-amber-500" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Unassign MCQ from Assessment</DialogTitle>
                </DialogHeader>
                <DialogDescription>
                    This will unassign the MCQ from this assessment. The MCQ
                    itself stays in the question bank and can be assigned back
                    at any time.
                </DialogDescription>
                <div className="grid gap-6">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleUnassign();
                        }}
                    >
                        <div className="grid gap-2">
                            <span className='grid w-full grid-cols-2 gap-2'>
                                <DialogClose asChild>
                                    <Button variant='outline' className='w-full' type="button">
                                        Cancel
                                    </Button>
                                </DialogClose>
                                <Button disabled={isLoading} className='w-full'>
                                    {isLoading && (
                                        <LoaderIcon className="mr-2 h-4 w-4 animate-spin" />
                                    )}
                                    Unassign
                                </Button>
                            </span>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default UnassignAssessmentMCQ
