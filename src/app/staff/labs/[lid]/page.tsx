import Image from "next/image"
import Link from "next/link"
import {
  Users,
  Code2,
  Puzzle,
  Trophy,
  PieChart,
  DownloadCloud,
  FlaskConical,
  Info,
} from "lucide-react"
import { getLabById } from "@/data/labs"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Staff lab overview — read-only mirror of the admin lab overview. Staff
 * can open every section (users, questions, results) but nothing here
 * mutates lab state.
 */
const StaffLabOverview = async ({ params }: { params: Promise<{ lid: string }> }) => {
  const { lid } = await params
  const lab = await getLabById(lid)

  if (!lab) {
    return (
      <>
        <TopbarBreadcrumb
          items={[
            { label: "Labs", href: "/staff/labs" },
            { label: "Lab" },
          ]}
        />
        <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
          <EmptyState
            title="Lab Not Found"
            description="This lab does not exist or was deleted. Head back to the labs list to pick another one."
          />
        </div>
      </>
    )
  }

  const isMcq = lab.labType === "code-mcq"
  const labBase = `/staff/labs/${lab.id}`
  const totalQuestions = lab._count.codeQuestions + (isMcq ? lab._count.mcqQuestions : 0)

  const sections = [
    {
      href: `${labBase}/users`,
      label: "Users",
      icon: <Users className="h-5 w-5 text-cyan-600" />,
      count: lab._count.userLabs,
      tileClass: "dark:bg-cyan-600/10 bg-cyan-300/10 hover:dark:bg-cyan-600/20 hover:bg-cyan-300/20",
    },
    {
      href: `${labBase}/code-questions`,
      label: "Code Questions",
      icon: <Code2 className="h-5 w-5 text-purple-600" />,
      count: lab._count.codeQuestions,
      tileClass: "dark:bg-primary/15 bg-primary/10 hover:dark:bg-primary/25 hover:bg-primary/20",
    },
    ...(isMcq
      ? [{
          href: `${labBase}/mcq-questions`,
          label: "MCQ Questions",
          icon: <Puzzle className="h-5 w-5 text-orange-600" />,
          count: lab._count.mcqQuestions,
          tileClass: "dark:bg-orange-600/10 bg-orange-300/10 hover:dark:bg-orange-600/20 hover:bg-orange-300/20",
        }]
      : []),
    {
      href: `${labBase}/leaderboard`,
      label: "Leaderboard",
      icon: <Trophy className="h-5 w-5 text-yellow-500" />,
      count: null,
      tileClass: "dark:bg-yellow-600/10 bg-yellow-300/10 hover:dark:bg-yellow-600/20 hover:bg-yellow-300/20",
    },
    {
      href: `${labBase}/performance`,
      label: "Performance",
      icon: <PieChart className="h-5 w-5 text-purple-600" />,
      count: null,
      tileClass: "dark:bg-primary/15 bg-primary/10 hover:dark:bg-primary/25 hover:bg-primary/20",
    },
    {
      href: `${labBase}/result-matrix`,
      label: "Result Matrix",
      icon: <DownloadCloud className="h-5 w-5 text-green-600" />,
      count: null,
      tileClass: "dark:bg-green-600/10 bg-green-300/10 hover:dark:bg-green-600/20 hover:bg-green-300/20",
    },
  ]

  return (
    <>
      <TopbarBreadcrumb
        items={[
          { label: "Labs", href: "/staff/labs" },
          { label: lab.title },
        ]}
      />
      <div className="flex h-full flex-1 flex-col space-y-4 p-4 md:p-8 w-full">
        {/* Header band — logo, title, type/status badges, question totals */}
        <div className="flex w-full flex-row items-center gap-4 overflow-hidden rounded-md border bg-card shadow-md">
          <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden bg-muted">
            {lab.logo ? (
              <Image
                src={lab.logo}
                alt={`${lab.title} logo`}
                width={256}
                height={192}
                className="h-full w-full object-cover"
                unoptimized
              />
            ) : (
              <FlaskConical className="h-9 w-9 text-muted-foreground/60" />
            )}
          </div>
          <div className="min-w-0 flex-1 py-3 pr-4">
            <h1 className="truncate text-lg font-semibold leading-tight">{lab.title}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px]"
              >
                <FlaskConical className="size-3" />
                {isMcq ? "Code + MCQ" : "Code only"}
              </Badge>
              {lab.status !== "active" && (
                <Badge
                  variant="outline"
                  className="gap-1 border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 text-[10px]"
                >
                  Inactive
                </Badge>
              )}
              <span className="text-xs font-medium text-muted-foreground">
                {lab._count.userLabs} enrolled · {totalQuestions} question{totalQuestions === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex w-full items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2">
          <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            View only — labs are managed by administrators.
          </p>
        </div>

        {/* Section tiles — same tile rhythm as the admin overview */}
        <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {sections.map((section) => (
            <Link
              key={section.label}
              href={section.href}
              className="flex h-[7.5rem] flex-col overflow-hidden rounded-md border shadow-lg transition-colors hover:border-primary"
            >
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-4 py-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-background/80 shadow-sm">
                  {section.icon}
                </span>
                <h2 className="line-clamp-1 text-sm font-semibold">{section.label}</h2>
              </div>
              <div className={`flex h-10 shrink-0 items-center justify-center border-t-2 text-sm font-bold ${section.tileClass}`}>
                {section.count === null ? "Open" : `${section.count} · View`}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}

export default StaffLabOverview
