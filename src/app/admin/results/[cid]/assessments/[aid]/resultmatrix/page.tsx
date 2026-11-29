import BackBtn from '@/components/backbtn'
import { columns } from '@/components/results/completion/assessment-matrix/ra-columns'
import { ResultMatrixTable } from '@/components/results/completion/result-matrix table/rc-data-table'
import { assessmentCompletionData } from '@/data/analysis'
import { getCourseById } from '@/data/courses'
import { getAssessmentById } from '@/data/assessments'
import { ResultTableAssessmentStudentType } from '@/schemas/result-matrix-schema'
import AssessmentCompletionExportButton from '@/export/result-export/assessment-completion-export-button'
import { TopbarBreadcrumb } from '@/components/topbar-title'
import { EmptyState } from '@/components/shared/empty-state'

/**
 * Assessment result matrix — the essential equivalent of the course result
 * matrix for a SINGLE assessment: one row per enrolled student with MCQ /
 * Code section scores, completion % and the redesigned performance popup
 * (section gauges, question breakdown, compile health, time split).
 */
const AssessmentResultMatrix = async ({
  params,
}: {
  params: Promise<{ cid: string; aid: string }>
}) => {
  const { cid, aid } = await params
  const [matrixData, course, assessment] = await Promise.all([
    assessmentCompletionData(cid, aid),
    getCourseById(cid),
    getAssessmentById(aid),
  ])

  const breadcrumbs = [
    { label: "Analysis", href: "/admin/results" },
    { label: course?.title ?? "Course", href: `/admin/results/${cid}/assessments` },
    { label: assessment?.title ?? "Assessment" },
    { label: "Result Matrix" },
  ]

  if (matrixData === null) {
    return (
      <>
        <TopbarBreadcrumb items={breadcrumbs} />
        <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
          <EmptyState
            title="No Data Available !"
            description="No result matrix found for this assessment. Students must be enrolled and attempt the assessment first."
          />
        </div>
      </>
    )
  }

  return (
    <>
      <TopbarBreadcrumb items={breadcrumbs} />
      <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full justify-center items-center">
        <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
          <div>
            <p className="text-muted-foreground">
              {assessment?.title ?? matrixData.assessmentname}
            </p>
          </div>
          <div className="flex justify-center items-center gap-x-4">
            <AssessmentCompletionExportButton
              data={matrixData.data as ResultTableAssessmentStudentType[]}
              assessmentName={assessment?.title ?? matrixData.assessmentname}
            />
            <BackBtn />
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-4 md:gap-8 h-full w-full">
          <div className="border shadow-sm rounded-lg p-2">
            <ResultMatrixTable
              data={matrixData.data as ResultTableAssessmentStudentType[]}
              columns={columns}
            />
          </div>
        </div>
      </div>
    </>
  )
}

export default AssessmentResultMatrix
