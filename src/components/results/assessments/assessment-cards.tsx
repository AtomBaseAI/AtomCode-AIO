import { DownloadCloud, PieChart, Trophy } from "lucide-react"
import Link from "next/link"

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { EmptyState } from "@/components/shared/empty-state"

export interface AssessmentCardData {
  id: string
  title: string
  dateLabel: string
  mcqcount: number
  codecount: number
}

interface AssessmentCardsProps {
  /** e.g. "/admin/results" or "/staff/results" — icon links append
   *  `/${courseId}/assessments/${assessmentId}/<child>` to this base. */
  basePath: string
  courseId: string
  assessments: AssessmentCardData[]
}

/**
 * Assessment cards for `/results/[cid]/assessments` — mirrors the course
 * cards on the results page: one card per assessment with the same three
 * options (Leaderboard / Performance / Result Matrix) that link to the
 * assessment-specific child pages.
 */
const AssessmentCards = ({ basePath, courseId, assessments }: AssessmentCardsProps) => {
  if (assessments.length === 0) {
    return (
      <div className="w-full">
        <EmptyState
          title="No Assessments Yet"
          description="This course has no assessments. Once assessments are created for this course, their leaderboard, performance and result matrix will appear here."
        />
      </div>
    )
  }

  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {assessments.map((assessment) => (
        <div
          key={assessment.id}
          className="flex h-[9rem] flex-col rounded-md shadow-lg overflow-hidden border hover:border-primary"
        >
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-4 sm:px-6 py-2">
            <h2
              title={assessment.title}
              className="line-clamp-2 text-sm sm:text-base lg:text-lg font-semibold leading-snug text-center"
            >
              {assessment.title}
            </h2>
            <p className="mt-1 text-[11px] sm:text-xs text-muted-foreground">
              {assessment.dateLabel} · {assessment.mcqcount} MCQ · {assessment.codecount} Code
            </p>
          </div>
          <div className="flex h-12 shrink-0 flex-row border-t-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`${basePath}/${courseId}/assessments/${assessment.id}/leaderboard`}
                    className="flex flex-row items-center justify-center w-full h-full border-r-2 dark:bg-yellow-600/10 hover:dark:bg-yellow-600/20 bg-yellow-300/10 hover:bg-yellow-300/20 text-sm font-bold"
                  >
                    <Trophy className="h-5 w-5 text-yellow-500" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="bg-yellow-500">
                  <p className="z-50">Leaderboard</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`${basePath}/${courseId}/assessments/${assessment.id}/analysis`}
                    className="flex flex-row items-center justify-center w-full h-full border-r-2 dark:bg-primary/15 hover:dark:bg-primary/25 bg-primary/10 hover:bg-primary/20 text-sm font-bold"
                  >
                    <PieChart className="h-5 w-5 text-purple-600" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="bg-purple-500">
                  <p className="z-50">Performance</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`${basePath}/${courseId}/assessments/${assessment.id}/resultmatrix`}
                    className="flex flex-row items-center justify-center w-full h-full dark:bg-green-600/10 bg-green-300/10 hover:dark:bg-green-600/20 hover:bg-green-300/20 text-sm font-bold"
                  >
                    <DownloadCloud className="h-5 w-5 text-green-600" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="bg-green-500">
                  <p className="z-50">Result Matrix</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      ))}
    </div>
  )
}

export default AssessmentCards
