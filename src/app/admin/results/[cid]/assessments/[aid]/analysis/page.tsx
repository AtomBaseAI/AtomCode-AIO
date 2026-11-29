import BackBtn from "@/components/backbtn"
import { columns } from "@/components/results/analysis/analysis-assessments/as-columns"
import { ResultAnalysisStudentsDataTable } from "@/components/results/analysis/analysis-students/mas-data-table"
import { getStudentsDataByCourseIdByAssessment } from "@/data/analysis"
import { getCourseById } from "@/data/courses"
import { getAssessmentById } from "@/data/assessments"
import { ResultAnalysisAssessmentStudentSchema } from "@/schemas/result-analysis-schema"
import { z } from "zod"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Assessment performance — per-student results for a SINGLE assessment
 * (the essential equivalent of the per-module student analysis page).
 */
const AssessmentPerformance = async ({
  params,
}: {
  params: Promise<{ cid: string; aid: string }>
}) => {
  const { cid, aid } = await params
  const [studentsData, course, assessment] = await Promise.all([
    getStudentsDataByCourseIdByAssessment(cid, aid),
    getCourseById(cid),
    getAssessmentById(aid),
  ])
  const parsedData = z
    .array(ResultAnalysisAssessmentStudentSchema)
    .parse(studentsData)

  const breadcrumbs = [
    { label: "Analysis", href: "/admin/results" },
    { label: course?.title ?? "Course", href: `/admin/results/${cid}/assessments` },
    { label: assessment?.title ?? "Assessment" },
    { label: "Performance" },
  ]

  return (
    <>
      <TopbarBreadcrumb items={breadcrumbs} />
      <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
          <div>
            <p className="text-muted-foreground">
              {assessment?.title} · Students : {parsedData.length}
            </p>
          </div>
          <div className="flex justify-center items-center gap-x-4">
            <BackBtn />
          </div>
        </div>
        {parsedData.length === 0 ? (
          <EmptyState
            title="No Student Results Yet"
            description="No students are enrolled in this course. Once students are enrolled and take the assessment, their results will appear here."
          />
        ) : (
          <ResultAnalysisStudentsDataTable data={parsedData} columns={columns} />
        )}
      </div>
    </>
  )
}

export default AssessmentPerformance
