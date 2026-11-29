import BackBtn from "@/components/backbtn"
import { RankAnimation } from "@/components/results/leaderboard/rank-animations"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table"
import { assessmentLeaderboardData } from "@/data/analysis"
import { getCourseById } from "@/data/courses"
import { getAssessmentById } from "@/data/assessments"
import AssessmentLeaderboardExportButton from "@/export/result-export/assessment-leaderboard-export-button"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Assessment leaderboard — the essential equivalent of the course
 * leaderboard for a SINGLE assessment: rank, section scores, totals,
 * compile stats and time, with CSV export.
 */
const AssessmentLeaderboard = async ({
  params,
}: {
  params: Promise<{ cid: string; aid: string }>
}) => {
  const { cid, aid } = await params
  const [LeaderboardDatax, course, assessment] = await Promise.all([
    assessmentLeaderboardData(cid, aid),
    getCourseById(cid),
    getAssessmentById(aid),
  ])

  const breadcrumbs = [
    { label: "Analysis", href: "/admin/results" },
    { label: course?.title ?? "Course", href: `/admin/results/${cid}/assessments` },
    { label: assessment?.title ?? "Assessment" },
    { label: "Leaderboard" },
  ]

  if (!LeaderboardDatax || LeaderboardDatax.length === 0) {
    return (
      <>
        <TopbarBreadcrumb items={breadcrumbs} />
        <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
          <EmptyState
            title="No Leaderboard Data"
            description="No student has attempted this assessment yet. The leaderboard will appear once attempts are recorded."
          />
        </div>
      </>
    )
  }

  return (
    <>
      <TopbarBreadcrumb items={breadcrumbs} />
      <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
          <div>
            <p className="text-muted-foreground">
              {assessment?.title} · Attempted Students : {LeaderboardDatax.length}
            </p>
          </div>
          <div className="flex justify-center items-center gap-x-4">
            <AssessmentLeaderboardExportButton
              data={LeaderboardDatax}
              assessmentName={assessment?.title}
            />
            <BackBtn />
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-4 h-full w-full">
          <div className="rounded-lg border shadow-sm p-2 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[80px]">Rank</TableHead>
                  <TableHead className="min-w-[110px]">Rollnumber</TableHead>
                  <TableHead className="min-w-[140px]">Name</TableHead>
                  <TableHead className="min-w-[90px] text-center">MCQ Score</TableHead>
                  <TableHead className="min-w-[90px] text-center">Code Score</TableHead>
                  <TableHead className="min-w-[90px] text-center">Total Score</TableHead>
                  <TableHead className="min-w-[90px] text-center">Compiles</TableHead>
                  <TableHead className="min-w-[90px] text-center">Errors</TableHead>
                  <TableHead className="min-w-[90px] text-center">Total Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {LeaderboardDatax.map((leader) => (
                  <TableRow className="h-14" key={`${leader.Rank}-${leader.Rollnumber ?? ""}`}>
                    <TableCell className="font-medium">
                      <RankAnimation rank={leader.Rank} />
                    </TableCell>
                    <TableCell className="font-medium">{leader.Rollnumber ?? "—"}</TableCell>
                    <TableCell className="font-medium">{leader.StudentName ?? "—"}</TableCell>
                    <TableCell className="text-center">{leader.McqScore}</TableCell>
                    <TableCell className="text-center">{leader.CodeScore}</TableCell>
                    <TableCell className="text-center font-semibold">{leader.TotalScore}</TableCell>
                    <TableCell className="text-center">{leader.TotalCompiles}</TableCell>
                    <TableCell className="text-center">{leader.TotalErrors}</TableCell>
                    <TableCell className="text-center whitespace-nowrap">{leader.TotalTime}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </>
  )
}

export default AssessmentLeaderboard
