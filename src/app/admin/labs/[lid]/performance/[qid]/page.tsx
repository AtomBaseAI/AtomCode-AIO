import BackBtn from "@/components/backbtn"
import { getLabById, getLabStudentsByQuestion } from "@/data/labs"
import { LabQuestionStudentSchema } from "@/schemas/lab-schema"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"
import {
    Table,
    TableHeader,
    TableRow,
    TableHead,
    TableBody,
    TableCell,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

const statusBadgeClass = (status: string) => {
    switch (status) {
        case "submitted":
            return "border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400"
        case "started":
            return "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
        default:
            return "border-zinc-500/40 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400"
    }
}

/**
 * Lab performance drill-down — per-student results for ONE lab question,
 * mirroring the module analysis students page on /results.
 */
const LabQuestionStudents = async ({
    params,
}: {
    params: Promise<{ lid: string; qid: string }>
}) => {
    const { lid, qid } = await params
    const [data, lab] = await Promise.all([
        getLabStudentsByQuestion(lid, qid),
        getLabById(lid),
    ])

    if (!data) {
        return (
            <>
                <TopbarBreadcrumb
                    items={[
                        { label: "Labs", href: "/admin/labs" },
                        { label: "Question" },
                        { label: "Students" },
                    ]}
                />
                <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
                    <EmptyState
                        title="Not Found"
                        description="This question is not assigned to the lab anymore."
                    />
                </div>
            </>
        )
    }

    const students = data.students ?? []
    const breadcrumbLabel = data.questionTitle ?? "Question"

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/admin/labs" },
                    { label: lab?.title ?? "Lab", href: `/admin/labs/${lid}/performance` },
                    { label: "Performance", href: `/admin/labs/${lid}/performance` },
                    { label: breadcrumbLabel },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full justify-center items-center">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
                    <div>
                        <p className="text-muted-foreground">
                            Students : {students.length} · Max Score : {data.maxscore}
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>
                <div className="flex flex-1 flex-col gap-4 md:gap-8 h-full w-full">
                    {students.length === 0 ? (
                        <EmptyState
                            title="No Students Enrolled"
                            description="Enroll students in this lab to see their results for this question."
                        />
                    ) : (
                        <div className="border shadow-sm rounded-lg p-2">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="min-w-[100px]">Rollnumber</TableHead>
                                        <TableHead className="min-w-[100px]">Name</TableHead>
                                        <TableHead className="table-cell">Batch</TableHead>
                                        <TableHead className="table-cell">Department</TableHead>
                                        <TableHead className="table-cell">Section</TableHead>
                                        <TableHead className="table-cell">Status</TableHead>
                                        <TableHead className="table-cell">Score</TableHead>
                                        <TableHead className="table-cell">Errors</TableHead>
                                        <TableHead className="table-cell">Compiles</TableHead>
                                        <TableHead className="table-cell">Time</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {students.map((student) => (
                                        <TableRow className="h-12" key={student.userid}>
                                            <TableCell className="font-medium">{student.rollnumber}</TableCell>
                                            <TableCell className="font-medium">{student.name}</TableCell>
                                            <TableCell className="table-cell">{student.batch ?? "—"}</TableCell>
                                            <TableCell className="table-cell">{student.department ?? "—"}</TableCell>
                                            <TableCell className="table-cell">{student.section ?? "—"}</TableCell>
                                            <TableCell className="table-cell">
                                                <Badge
                                                    variant="outline"
                                                    className={`gap-1 capitalize ${statusBadgeClass(student.status)}`}
                                                >
                                                    {student.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="table-cell font-semibold">
                                                {student.score} / {student.maxscore}
                                            </TableCell>
                                            <TableCell className="table-cell">{student.errors}</TableCell>
                                            <TableCell className="table-cell">{student.compiles}</TableCell>
                                            <TableCell className="table-cell">{student.time}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}

export default LabQuestionStudents
