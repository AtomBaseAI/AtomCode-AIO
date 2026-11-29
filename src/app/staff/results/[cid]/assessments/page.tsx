import { getAllAssessmentsByCourseId } from "@/data/assessments"
import { getCourseById } from "@/data/courses"
import AssessmentCards, {
  type AssessmentCardData,
} from "@/components/results/assessments/assessment-cards"
import { formatDate } from "@/lib/utils"
import { TopbarBreadcrumb } from "@/components/topbar-title"

/**
 * Staff variant of the course assessments page — identical to the admin
 * one with /staff links (staff is a real file tree, not a rewrite mirror).
 */
const StaffCourseAssessments = async ({ params }: { params: Promise<{ cid: string }> }) => {
  const { cid } = await params
  const [course, assessments] = await Promise.all([
    getCourseById(cid),
    getAllAssessmentsByCourseId(cid),
  ])

  const cardData: AssessmentCardData[] = [...assessments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((assessment) => ({
      id: assessment.id,
      title: assessment.title,
      dateLabel: formatDate(assessment.date),
      mcqcount: assessment.mcqcount,
      codecount: assessment.codecount,
    }))

  return (
    <>
      <TopbarBreadcrumb
        items={[
          { label: "Analysis", href: "/staff/results" },
          { label: course?.title ?? "Course" },
          { label: "Assessments" },
        ]}
      />
      <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
          <div>
            <p className="text-muted-foreground">
              Assessments : {cardData.length}
            </p>
          </div>
        </div>
        <AssessmentCards basePath="/staff/results" courseId={cid} assessments={cardData} />
      </div>
    </>
  )
}

export default StaffCourseAssessments
