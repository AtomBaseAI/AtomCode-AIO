import { getLabById, getLabMcqPool } from '@/data/labs'
import Link from 'next/link'
import React from 'react'
import { LabMcqAddDataTable } from "@/components/lab-mcqs/lab-mcq-add-table/lmca-data-table"
import { columns } from "@/components/lab-mcqs/lab-mcq-add-table/lmca-columns"
import BackBtn from "@/components/backbtn"
import { Button } from "@/components/ui/button"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { MCQTableSchema } from "@/schemas/mcq-schema"
import { z } from "zod"

async function fetchLab(lid: string) {
    const lab = await getLabById(lid)
    return lab
}

const AddLabMcqs = async ({ params }: { params: Promise<{ lid: string }> }) => {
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
                        { label: "MCQ Questions", href: `/admin/labs/${lid}/mcq-questions` },
                        { label: "Add" },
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

    // Pool = MCQs from lab-type question groups only, minus the ones this
    // lab already has (getLabMcqPool excludes them via labs: none).
    const poolMcqs = await getLabMcqPool(lid)

    // Parse through the table schema so rows match the column definitions.
    const parsedMcqs = z.array(MCQTableSchema).parse(
        poolMcqs.map((mcq) => ({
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
                    { label: "MCQ Questions", href: `/admin/labs/${lid}/mcq-questions` },
                    { label: "Add" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground flex items-center justify-center">
                            Add Lab MCQs — {parsedMcqs.length} lab MCQ(s) not already in this lab
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>

                {parsedMcqs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed p-10 text-center">
                        <p className="text-sm font-medium">No lab-type MCQs available to add.</p>
                        <p className="text-sm text-muted-foreground">
                            Create MCQs inside a Lab-type question group first.
                        </p>
                        <Link href={`/admin/labs/${lid}/mcq-questions`}>
                            <Button variant="outline">Back to Lab MCQs</Button>
                        </Link>
                    </div>
                ) : (
                    <LabMcqAddDataTable data={parsedMcqs} columns={columns} lid={lid} />
                )}
            </div>
        </>
    )
}

export default AddLabMcqs
