import { Info, Puzzle } from 'lucide-react'
import { getLabById, getLabMcqs } from '@/data/labs'
import { LabMcqDataTable } from '@/components/lab-mcqs/lab-mcq-table/lmc-data-table'
import { readonlyColumns } from '@/components/lab-mcqs/lab-mcq-table/lmc-columns'
import { TopbarBreadcrumb } from "@/components/topbar-title"
import BackBtn from '@/components/backbtn'
import { MCQTableSchema } from "@/schemas/mcq-schema"
import { z } from "zod"

/**
 * Staff lab MCQ questions — read-only mirror of the admin MCQ table.
 * Rows keep the rich preview; edit/unassign actions and the "Add MCQs"
 * flow are admin-only.
 */
const StaffLabMcqs = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const lab = await getLabById(lid)

    if (!lab) {
        return (
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <p className="text-muted-foreground">Lab not found.</p>
            </div>
        )
    }

    if (lab.labType !== "code-mcq") {
        return (
            <>
                <TopbarBreadcrumb
                    items={[
                        { label: "Labs", href: "/staff/labs" },
                        { label: lab.title },
                        { label: "MCQ Questions" },
                    ]}
                />
                <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                    <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed p-10 text-center">
                        <p className="text-sm font-medium">
                            This lab is Code-only — MCQ questions are disabled.
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Only Code + MCQ labs expose an MCQ section.
                        </p>
                        <BackBtn />
                    </div>
                </div>
            </>
        )
    }

    const mcqData = await getLabMcqs(lid)

    const parsedMcqs = z.array(MCQTableSchema).parse(
        (mcqData ?? []).map((mcq) => ({
            ...mcq,
            moduleId: null,
            referenceimg: mcq.referenceimg || undefined,
            codesnippet: mcq.codesnippet || undefined,
            topic: mcq.topic || undefined,
            subtopic: mcq.subtopic || undefined,
        }))
    )

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/staff/labs" },
                    { label: lab.title },
                    { label: "MCQ Questions" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground">
                            Lab MCQs : {parsedMcqs.length}
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>
                <div className="flex w-full items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2">
                    <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                        View only — MCQ assignment is managed by administrators.
                    </p>
                </div>
                {parsedMcqs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed p-10 text-center">
                        <Puzzle className="size-7 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">No MCQs attached to this lab yet.</p>
                    </div>
                ) : (
                    <LabMcqDataTable data={parsedMcqs} columns={readonlyColumns} />
                )}
            </div>
        </>
    )
}

export default StaffLabMcqs
