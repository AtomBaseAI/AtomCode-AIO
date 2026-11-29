import { Button } from '@/components/ui/button'
import { getAssessmentById } from '@/data/assessments'
import { getCourseById } from '@/data/courses'
import { getAssessmentMCQsByAssessmentId, getAllBankMcqs } from '@/data/mcq'
import Link from 'next/link'
import React from 'react'
import { AssessmentMCQAddDataTable } from "@/components/assessment-questions/assessment-mcq-add-table/amac-data-table"
import { columns } from "@/components/assessment-questions/assessment-mcq-add-table/amac-columns"
import BackBtn from "@/components/backbtn"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { MCQTableSchema } from "@/schemas/mcq-schema"

async function fetchAssessment(aid: string) {
    const assessmentz = await getAssessmentById(aid)
    return assessmentz
}

const AddAssessmentMCQs = async ({ params }: { params: Promise<{ cid: string; aid: string }> }) => {
    const { cid, aid } = await params
    const assessmentz = await fetchAssessment(aid)
    const course = await getCourseById(cid)

    // Pool = the FULL question bank, minus every MCQ that is already
    // assigned to an assessment (MCQ → assessment is a nullable FK, an MCQ
    // lives in at most one assessment). MCQs serving modules of any course
    // are still pickable — module attachments are many-to-many and do not
    // conflict with assessment assignment.
    const bankMcqs = await getAllBankMcqs()
    const filteredMcqs = bankMcqs.filter((mcq) => !mcq.assessmentsId)

    // Parse through the table schema so rows match the column definitions.
    const parsedMcqs = filteredMcqs
        .map((mcq) =>
            MCQTableSchema.safeParse({
                ...mcq,
                referenceimg: mcq.referenceimg || undefined,
                codesnippet: mcq.codesnippet || undefined,
                topic: mcq.topic || undefined,
                subtopic: mcq.subtopic || undefined,
                questionGroup: mcq.questionGroup ?? undefined,
            })
        )
        .filter((result) => result.success)
        .map((result) => result.data)

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Courses", href: "/admin/courses" },
                    { label: course?.title ?? "Course", href: `/admin/courses/${cid}/assessments` },
                    { label: assessmentz?.title ?? "Assessment", href: `/admin/courses/${cid}/assessments/${aid}/edit` },
                    { label: "MCQ Questions", href: `/admin/courses/${cid}/assessments/${aid}/mcq` },
                    { label: "Add" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground flex items-center justify-center">
                            Add MCQs to assessment — {parsedMcqs.length} bank MCQ(s) not already assigned to an assessment
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>

                {parsedMcqs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed p-10 text-center">
                        <p className="text-sm font-medium">No bank MCQs available to add.</p>
                        <p className="text-sm text-muted-foreground">
                            Every MCQ in the question bank is already assigned to an assessment.
                            Unassign one from its assessment first, or create new MCQs in the question groups.
                        </p>
                        <Link href={`/admin/courses/${cid}/assessments/${aid}/mcq`}>
                            <Button variant="outline">Back to Assessment MCQs</Button>
                        </Link>
                    </div>
                ) : (
                    <AssessmentMCQAddDataTable data={parsedMcqs} columns={columns} aid={aid} />
                )}
            </div>
        </>
    )
}

export default AddAssessmentMCQs
