import BackBtn from "@/components/backbtn"
import { RankAnimation } from "@/components/results/leaderboard/rank-animations"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { getLabById, labLeaderboardData } from "@/data/labs"
import LabLeaderboardExportButton from "@/export/result-export/lab-leaderboard-export-button"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Staff lab leaderboard — read-only mirror of the admin leaderboard (the
 * CSV export is a client-side download, safe for staff).
 */
const StaffLabLeaderboard = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const [leaderboardDatax, lab] = await Promise.all([
        labLeaderboardData(lid),
        getLabById(lid),
    ])

    if (!leaderboardDatax || leaderboardDatax.length === 0) {
        return (
            <>
                <TopbarBreadcrumb
                    items={[
                        { label: "Labs", href: "/staff/labs" },
                        { label: lab?.title ?? "Lab" },
                        { label: "Leaderboard" },
                    ]}
                />
                <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
                    <EmptyState
                        title="No Leaderboard Data"
                        description="No students are enrolled in this lab yet. The leaderboard appears once students are enrolled and start attempting questions."
                    />
                </div>
            </>
        );
    }

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/staff/labs" },
                    { label: lab?.title ?? "Lab" },
                    { label: "Leaderboard" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full justify-center items-center">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
                    <div>
                        <p className="text-muted-foreground">
                            Enrolled Students : {leaderboardDatax?.length}
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <LabLeaderboardExportButton data={leaderboardDatax} labName={lab?.title} />
                        <BackBtn />
                    </div>
                </div>
                <div className="flex flex-1 flex-col gap-4 md:gap-8 h-full w-full">
                    <div className="border shadow-sm rounded-lg p-2">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[100px]">Rank</TableHead>
                                    <TableHead className="min-w-[100px]">Rollnumber</TableHead>
                                    <TableHead className="min-w-[100px]">Name</TableHead>
                                    <TableHead className="table-cell">Total Score</TableHead>
                                    <TableHead className="table-cell">MCQ Score</TableHead>
                                    <TableHead className="table-cell">Code Score</TableHead>
                                    <TableHead className="table-cell">Compiles</TableHead>
                                    <TableHead className="table-cell">Errors</TableHead>
                                    <TableHead className="table-cell">Total Time</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {
                                    leaderboardDatax.map((leader) => (
                                        <TableRow className="h-14" key={leader.Rank}>
                                            <TableCell className="font-medium">
                                                <RankAnimation rank={leader.Rank} />
                                            </TableCell>
                                            <TableCell className="font-medium">{leader.Rollnumber}</TableCell>
                                            <TableCell className="font-medium">{leader.StudentName}</TableCell>
                                            <TableCell className="table-cell">{leader.TotalScore}</TableCell>
                                            <TableCell className="table-cell">{leader.McqScore}</TableCell>
                                            <TableCell className="table-cell">{leader.CodeScore}</TableCell>
                                            <TableCell className="table-cell">{leader.TotalCompiles}</TableCell>
                                            <TableCell className="table-cell">{leader.TotalErrors}</TableCell>
                                            <TableCell className="table-cell">{leader.TotalTime}</TableCell>
                                        </TableRow>
                                    ))
                                }

                            </TableBody>
                        </Table>
                    </div>
                </div>
            </div>
        </>
    )
}

export default StaffLabLeaderboard
