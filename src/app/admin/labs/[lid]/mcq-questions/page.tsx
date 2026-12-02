import { getLabById, getLabMcqs } from '@/data/labs'
import React from 'react'
import BackBtn from '@/components/backbtn'
import { LabMcqDataTable } from '@/components/lab-mcqs/lab-mcq-table/lmc-data-table'
import { columns } from '@/components/lab-mcqs/lab-mcq-table/lmc-columns'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Lock, Puzzle } from 'lucide-react'
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { MCQTableSchema } from "@/schemas/mcq-schema"
import { z } from "zod"
import { canManageLab } from "@/lib/lab-access"

async function fetchLab(lid: string) {
    const lab = await getLabById(lid)
    return lab
}
async function fetchLabMcqs(lid: string) {
    const mcqs = await getLabMcqs(lid)
    return mcqs
}

const ViewLabMcqs = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const lab = await fetchLab(lid)

    if (!lab) {
        return (
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <p className="text-muted-foreground">Lab not found.</p>
            </div>
        )
    }

    // MCQ management is only reachable for Code + MCQ labs.
    if (lab.labType !== "code-mcq") {
        return (
            <>
                <TopbarBreadcrumb
                    items={[
                        { label: "Labs", href: "/admin/labs" },
                        { label: lab.title, href: `/admin/labs/${lid}` },
                        { label: "MCQ Questions" },
                    ]}
                />
                <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                    <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed p-10 text-center">
                        <p className="text-sm font-medium">
                            This lab is Code-only — MCQ questions are disabled.
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Edit the lab and choose the Code + MCQ type to enable MCQs.
                        </p>
                        <BackBtn />
                    </div>
                </div>
            </>
        )
    }

    const mcqData = await fetchLabMcqs(lid)
    const canManage = await canManageLab(lab.locked)

    // Parse through the table schema so rows match the column definitions
    // (nullable fields are normalized the same way the module MCQ page does).
    const parsedMcqs = z.array(MCQTableSchema).parse(
        mcqData.map((mcq) => ({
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
                    { label: "Labs", href: "/admin/labs" },
                    { label: lab.title, href: `/admin/labs/${lid}` },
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
                        {canManage ? (
                            <Link href={`/admin/labs/${lid}/mcq-questions/add`}>
                                <Button className="bg-green-500 hover:bg-green-700 text-white"> <Puzzle className="mr-2" /> Add MCQs</Button>
                            </Link>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400">
                                <Lock className="size-3.5" /> Locked — MCQ set frozen
                            </span>
                        )}
                        <BackBtn />
                    </div>
                </div>
                <LabMcqDataTable data={parsedMcqs} columns={columns} />
            </div>
        </>
    )
}

export default ViewLabMcqs
