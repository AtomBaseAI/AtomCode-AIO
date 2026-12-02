import { z } from "zod"

import BackBtn from "@/components/backbtn"
import { getLabById, labQuestionResults } from "@/data/labs"
import { LabQuestionResultSchema } from "@/schemas/lab-schema"
import { LabPerformanceDataTable } from "@/components/lab-results/performance/lp-data-table"
import { staffLpColumns } from "@/components/lab-results/performance/lp-columns"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Staff lab performance — read-only mirror of the admin per-question
 * statistics table. The drill-down navigates the /staff namespace.
 */
const StaffLabPerformance = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const [results, lab] = await Promise.all([
        labQuestionResults(lid),
        getLabById(lid),
    ])
    const parsed = z.array(LabQuestionResultSchema).parse(results)

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/staff/labs" },
                    { label: lab?.title ?? "Lab" },
                    { label: "Performance" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground">
                            All Questions : {parsed.length}
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>
                {parsed.length === 0 ? (
                    <EmptyState
                        title="No Questions Yet"
                        description="This lab has no questions with results to analyze. Add questions from lab-type groups and student attempts to see the analysis."
                    />
                ) : (
                    <LabPerformanceDataTable data={parsed} columns={staffLpColumns} />
                )}
            </div>
        </>
    )
}

export default StaffLabPerformance
