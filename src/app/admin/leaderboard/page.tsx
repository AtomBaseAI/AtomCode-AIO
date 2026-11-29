import { overallLeaderboardData } from "@/data/results"
import OverallLeaderboardView from "@/components/results/leaderboard/overall-leaderboard-view"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Overall leaderboard — ranks every student across ALL courses and
 * assessments (practice + assessment scores, solved question counts).
 * Shared by admins and super admins: super admins reach this page through
 * the /superadmin/* mirror (next.config fallback rewrite).
 */
const OverallLeaderboard = async () => {
    const data = await overallLeaderboardData()

    if (!data || data.length === 0) {
        return (
            <>
                <TopbarBreadcrumb items={[{ label: "Leaderboard" }]} />
                <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
                    <EmptyState
                        title="No Leaderboard Data"
                        description="No student activity has been recorded yet. The overall leaderboard will appear once students start practising and taking assessments."
                    />
                </div>
            </>
        );
    }

    return (
        <>
            <TopbarBreadcrumb items={[{ label: "Leaderboard" }]} />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
                    <div>
                        <p className="text-muted-foreground">
                            Overall leaderboard across all courses and assessments
                        </p>
                    </div>
                </div>
                <OverallLeaderboardView data={data} />
            </div>
        </>
    )
}

export default OverallLeaderboard
