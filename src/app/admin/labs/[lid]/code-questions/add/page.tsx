import { z } from "zod"
import { getLabById, getLabCodeQuestionPool } from '@/data/labs'
import { LabQuestionPoolSchema } from '@/schemas/lab-schema'
import React from 'react'
import { LabQuestionAddDataTable } from "@/components/lab-questions/lab-question-add-table/lqa-data-table"
import { columns } from "@/components/lab-questions/lab-question-add-table/lqa-columns"
import BackBtn from "@/components/backbtn"
import { TopbarBreadcrumb } from "@/components/topbar-title"

async function fetchLab(lid: string) {
    const lab = await getLabById(lid)
    return lab
}
async function fetchLabQuestionPool(lid: string) {
    const pool = await getLabCodeQuestionPool(lid)
    return pool
}

const AddLabQuestions = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const lab = await fetchLab(lid)
    const pool = await fetchLabQuestionPool(lid)
    const rows = z.array(LabQuestionPoolSchema).parse(pool)

    if (rows.length === 0) {
        return (
            <>
                <TopbarBreadcrumb
                    items={[
                        { label: "Labs", href: "/admin/labs" },
                        { label: lab?.title ?? "Lab", href: `/admin/labs/${lid}/code-questions` },
                        { label: "Code Questions", href: `/admin/labs/${lid}/code-questions` },
                        { label: "Add" },
                    ]}
                />
                <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                    <p className="text-sm text-muted-foreground">
                        No lab-type questions available to add. Create questions inside a
                        Lab-type question group first.
                    </p>
                </div>
            </>
        )
    }

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/admin/labs" },
                    { label: lab?.title ?? "Lab", href: `/admin/labs/${lid}/code-questions` },
                    { label: "Code Questions", href: `/admin/labs/${lid}/code-questions` },
                    { label: "Add" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground flex items-center justify-center">
                            Add Lab Questions
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>

                <LabQuestionAddDataTable data={rows} columns={columns} lid={lid} />
            </div>
        </>
    )
}

export default AddLabQuestions
