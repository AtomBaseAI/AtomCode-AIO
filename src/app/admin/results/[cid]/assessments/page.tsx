import { getAllAssessmentsByCourseId } from "@/data/assessments"
import { getCourseById } from "@/data/courses"
import AssessmentCards, {
  type AssessmentCardData,
} from "@/components/results/assessments/assessment-cards"
import { formatDate } from "@/lib/utils"
import { TopbarBreadcrumb } from "@/components/topbar-title"

/**
 * Assessments of ONE course — reached from the course card's "Assessments"
 * icon on the results page. Mirrors the course cards: every assessment gets
 * Leaderboard / Performance / Result Matrix options that open the
 * assessment-specific child pages.
 */
const CourseAssessments = async ({ params }: { params: Promise<{ cid: string }> }) => {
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
          { label: "Analysis", href: "/admin/results" },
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
        <AssessmentCards basePath="/admin/results" courseId={cid} assessments={cardData} />
      </div>
    </>
  )
}

export default CourseAssessments
