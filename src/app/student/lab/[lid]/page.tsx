import Link from 'next/link'
import {
  ArrowRight,
  CircleSlash,
  Code2,
  FlaskConical,
  Lock,
  Puzzle,
} from 'lucide-react'
import { getStudentLabDetail } from '@/data/student/labs'
import { TopbarBreadcrumb } from '@/components/topbar-title'
import { auth } from '@/auth'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

const getSessionUserID = async () => {
  const session = await auth();
  return session?.user?.id
}

/** Difficulty badge — same color coding as the performance tables. */
function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const d = difficulty.toLowerCase()
  return (
    <Badge
      variant="outline"
      className={`text-[10px] ${
        d === 'easy'
          ? 'border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400'
          : d === 'medium'
            ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
            : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
      }`}
    >
      {difficulty}
    </Badge>
  )
}

/**
 * Student lab overview — the practice hub for one lab: header band with
 * the lab identity + progress, the code-question list with per-question
 * status and solve links, and the MCQ section for code-mcq labs. Deep
 * links by non-enrolled students resolve as "Lab Not Found".
 */
const LabOverview = async ({ params }: { params: Promise<{ lid: string }> }) => {
  const uid = await getSessionUserID()
  const { lid } = await params

  if (uid === null || uid === undefined) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8">
        <div className="shadow-lg rounded-md overflow-hidden w-[20rem] border hover:border-red-500">
          <div className="py-5 px-6 sm:px-8 flex flex-col justify-center items-center gap-4">
            <CircleSlash className="h-10 w-10 text-red-400" />
            Session Expired !
          </div>
        </div>
        <Link href="/student/dashboard" className="w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center">
          Home
        </Link>
      </div>
    )
  }

  const detail = await getStudentLabDetail(lid, uid)

  if (!detail) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8">
        <div className="shadow-lg rounded-md overflow-hidden w-[20rem] border hover:border-red-500">
          <div className="py-5 px-6 sm:px-8 flex flex-col justify-center items-center gap-4">
            <CircleSlash className="h-10 w-10 text-red-400" />
            Lab Not Found !
          </div>
        </div>
        <Link href="/student/lab" className="w-[20rem] bg-primary hover:bg-primary/80 h-9 rounded-md text-white font-semibold flex justify-center items-center">
          Back to Labs
        </Link>
      </div>
    )
  }

  const { lab, codeQuestions, mcq } = detail
  const isMcq = lab.labType === 'code-mcq'
  const totalQuestions = codeQuestions.length + (isMcq ? mcq.total : 0)
  const gradedQuestions =
    codeQuestions.filter((q) => q.status === 'submitted').length + (isMcq && mcq.submitted ? mcq.total : 0)
  const progress = totalQuestions > 0 ? Math.round((gradedQuestions / totalQuestions) * 100) : 0

  return (
    <div className="flex h-full w-full flex-1 flex-col gap-6 p-4 pb-8 md:p-8">
      <TopbarBreadcrumb
        items={[
          { label: "Labs", href: "/student/lab" },
          { label: lab.title },
        ]}
      />

      {/* Header band — same rhythm as the student course card header */}
      <div className='flex w-full flex-row items-center gap-4 overflow-hidden rounded-md border bg-card shadow-md'>
        <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden bg-muted">
          {lab.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lab.logo} alt={`${lab.title} logo`} className="h-full w-full object-cover" />
          ) : (
            <FlaskConical className="h-9 w-9 text-muted-foreground/60" />
          )}
        </div>
        <div className='min-w-0 flex-1 py-3 pr-4'>
          <h1 className="truncate text-lg font-semibold leading-tight">{lab.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px]"
            >
              <FlaskConical className="size-3" />
              {isMcq ? 'Code + MCQ' : 'Code only'}
            </Badge>
            {lab.locked && (
              <Badge
                variant="outline"
                className="gap-1 border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-[10px]"
              >
                <Lock className="size-3" />
                Locked — content frozen
              </Badge>
            )}
            <span className="text-xs font-medium text-muted-foreground">
              {totalQuestions} question{totalQuestions === 1 ? '' : 's'}
            </span>
          </div>
        </div>
        <div className='hidden shrink-0 flex-col gap-2 pr-5 sm:flex'>
          <div className='flex items-center justify-between gap-3'>
            <span className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Progress</span>
            <span className='text-sm font-bold tabular-nums text-primary'>{progress}%</span>
          </div>
          <Progress value={progress} className='h-2 w-40' />
        </div>
      </div>

      {/* Code questions section */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Code2 className="h-5 w-5 text-purple-600" />
          <h2 className="text-base font-semibold">Code Questions</h2>
          <span className="text-sm text-muted-foreground">({codeQuestions.length})</span>
        </div>
        {codeQuestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-center">
            <Code2 className="size-7 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No code questions in this lab yet.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {codeQuestions.map((question, index) => {
              const submitted = question.status === 'submitted'
              const attempted = question.status !== null
              return (
                <div
                  key={question.id}
                  className="flex w-full flex-col gap-3 rounded-md border bg-card p-4 shadow-sm sm:flex-row sm:items-center"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-purple-100 text-sm font-bold text-purple-700 dark:bg-purple-500/10 dark:text-purple-400">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 title={question.title} className="line-clamp-1 font-semibold">{question.title}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <DifficultyBadge difficulty={question.difficulty} />
                      <Badge variant="outline" className="text-[10px]">{question.maxscore} marks</Badge>
                      {question.company && (
                        <Badge variant="outline" className="text-[10px]">{question.company}</Badge>
                      )}
                      {question.lang && (
                        <span className="text-xs capitalize text-muted-foreground">{question.lang}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {submitted ? (
                      <Badge className="gap-1 border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400" variant="outline">
                        Submitted · {question.score}/{question.maxscore}
                      </Badge>
                    ) : attempted ? (
                      <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        Attempted
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400">
                        Not started
                      </Badge>
                    )}
                    <Link href={`/student/lab/${lid}/code?qid=${question.id}`}>
                      <Button
                        size="sm"
                        className={submitted ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-primary hover:bg-primary/80'}
                      >
                        {submitted ? 'Retake' : 'Solve'}
                        <ArrowRight className="ml-1.5 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* MCQ section — code-mcq labs only */}
      {isMcq && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Puzzle className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-semibold">MCQ Section</h2>
            <span className="text-sm text-muted-foreground">({mcq.total})</span>
          </div>
          <div className="flex w-full flex-col gap-4 rounded-md border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-orange-100 dark:bg-orange-500/10">
                <Puzzle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </span>
              <div>
                <h3 className="font-semibold">{mcq.total} MCQ question{mcq.total === 1 ? '' : 's'}</h3>
                <p className="text-xs text-muted-foreground">
                  {mcq.submitted
                    ? `Submitted · Score ${mcq.score}/${mcq.total} — the MCQ section can be submitted only once.`
                    : 'One sitting — every question gets a row when you submit (unanswered questions score 0).'}
                </p>
              </div>
            </div>
            {mcq.submitted ? (
              <div className='flex h-9 shrink-0 items-center justify-center rounded-md bg-primary/50 px-4 text-sm font-semibold text-white'>
                <Puzzle className="mr-2 h-4 w-4" /> MCQ Submitted
              </div>
            ) : (
              <Link href={`/student/lab/${lid}/mcq`}>
                <Button className="shrink-0 bg-green-500 text-white hover:bg-green-600">
                  <Puzzle className="mr-2 h-4 w-4" />
                  {mcq.total > 0 ? 'Start MCQ' : 'No MCQs yet'}
                </Button>
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default LabOverview
