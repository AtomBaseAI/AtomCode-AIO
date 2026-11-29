import { Button } from '@/components/ui/button'
import { getLabById, getLabCodeQuestions } from '@/data/labs'
import Link from 'next/link'
import React from 'react'
import { LabQuestionDataTable } from "@/components/lab-questions/lab-question-table/lq-data-table"
import { columns } from "@/components/lab-questions/lab-question-table/lq-columns"
import { Package } from "lucide-react"
import BackBtn from '@/components/backbtn'
import { TopbarBreadcrumb } from "@/components/topbar-title"

async function fetchLab(lid: string) {
    const lab = await getLabById(lid)
    return lab
}
async function fetchLabQuestions(lid: string) {
    const labQuestions = await getLabCodeQuestions(lid)
    return labQuestions
}

const ViewLabCodeQuestions = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const lab = await fetchLab(lid)
    const labQuestions = await fetchLabQuestions(lid)
    const questionsData = labQuestions || [];

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/admin/labs" },
                    { label: lab?.title ?? "Lab", href: `/admin/labs/${lid}` },
                    { label: "Code Questions" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground">
                            Lab Questions : {questionsData.length}
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <Link href={`/admin/labs/${lid}/code-questions/add`}>
                            <Button className="bg-green-500 hover:bg-green-700 text-white"> <Package className="mr-2" /> Add Questions</Button>
                        </Link>

                        <BackBtn />
                    </div>
                </div>
                <LabQuestionDataTable data={questionsData.map(question => ({
                    ...question,
                    topic: question.topic || '',
                    subtopic: question.subtopic || ''
                }))} columns={columns} />
            </div>
        </>
    )
}

export default ViewLabCodeQuestions
