import { Info } from 'lucide-react'
import { getLabById, getLabCodeQuestions } from '@/data/labs'
import { LabQuestionDataTable } from "@/components/lab-questions/lab-question-table/lq-data-table"
import { readonlyColumns } from "@/components/lab-questions/lab-question-table/lq-columns"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import BackBtn from '@/components/backbtn'

/**
 * Staff lab code questions — read-only mirror of the admin question table.
 * Rows keep the question-group preview; the unassign action and the "Add
 * Questions" flow are admin-only.
 */
const StaffLabCodeQuestions = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const [labQuestions, lab] = await Promise.all([
        getLabCodeQuestions(lid),
        getLabById(lid),
    ])
    const questionsData = labQuestions || []

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/staff/labs" },
                    { label: lab?.title ?? "Lab" },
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
                        <BackBtn />
                    </div>
                </div>
                <div className="flex w-full items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2">
                    <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                        View only — question assignment is managed by administrators.
                    </p>
                </div>
                <LabQuestionDataTable data={questionsData.map(question => ({
                    ...question,
                    topic: question.topic || '',
                    subtopic: question.subtopic || ''
                }))} columns={readonlyColumns} />
            </div>
        </>
    )
}

export default StaffLabCodeQuestions
