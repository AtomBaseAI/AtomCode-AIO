import { getModuleById } from '@/data/modules'
import React from 'react'
import BackBtn from '@/components/backbtn'
import { getAssessmentMCQsByAssessmentId } from '@/data/mcq'
import { AssessmentMCQDataTable } from '@/components/assessment-questions/assessment-mcq-table/amc-data-table'
import { columns } from '@/components/assessment-questions/assessment-mcq-table/amc-columns'
import MExport from '@/export/module-export/module-export-button'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Puzzle } from 'lucide-react'
import { getAssessmentById } from '@/data/assessments'
import { getCourseById } from '@/data/courses'
import { TopbarBreadcrumb } from '@/components/topbar-title'
import { MCQTableSchema } from '@/schemas/mcq-schema'

async function fetchAssessment(aid: string) {
  const assessmentz = await getAssessmentById(aid)
  return assessmentz
}
async function fetchAssessmentMCQs(aid: string) {
  const assessmentx = await getAssessmentMCQsByAssessmentId(aid)
  return assessmentx
}

const AssessmentMCQ = async ({ params }: { params: Promise<{ cid: string; aid: string}> }) => {
  const { cid, aid } = await params
  const assessmentz = await fetchAssessment(aid)
  const course = await getCourseById(cid)
  const assessmentx = await fetchAssessmentMCQs(aid)

  // Parse through the table schema so rows match the column definitions
  // (questionGroup / snippetLang / tags flow through for the group filter
  // and the rich group-style preview).
  const mcqData = assessmentx
    ?.map((mcq) =>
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
    .map((result) => result.data) || []

  return (
    <>
      <TopbarBreadcrumb
        items={[
          { label: "Courses", href: "/admin/courses" },
          { label: course?.title ?? "Course", href: `/admin/courses/${cid}/assessments` },
          { label: assessmentz?.title ?? "Assessment", href: `/admin/courses/${cid}/assessments/${aid}/edit` },
          { label: "MCQ Questions" },
        ]}
      />
      <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
          <div>
            <p className="text-muted-foreground">
              Assessment MCQs : {mcqData.length}
            </p>
          </div>
          <div className="flex justify-center items-center gap-x-4">
            <Link href={`/admin/courses/${cid}/assessments/${aid}/mcq/add`}>
              <Button className="bg-green-500 hover:bg-green-700 text-white"> <Puzzle className="mr-2" /> Add MCQ</Button>
            </Link>
            <MExport data={mcqData} fileName={`${assessmentz?.title}-MCQ.csv`} />
            <BackBtn />
          </div>
        </div>
        <AssessmentMCQDataTable data={mcqData} columns={columns} aid={aid} />
      </div>
    </>
  )
}

export default AssessmentMCQ
