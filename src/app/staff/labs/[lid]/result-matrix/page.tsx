import BackBtn from "@/components/backbtn"
import { getLabById, labResultMatrixData } from "@/data/labs"
import { LabMatrixTable } from "@/components/lab-results/matrix/lab-matrix-table"
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"

/**
 * Staff lab result matrix — student × question score matrix for one lab;
 * read-only mirror of the admin page under /staff (the CSV export is a
 * client-side download, safe for staff).
 */
const StaffLabResultMatrix = async ({ params }: { params: Promise<{ lid: string }> }) => {
    const { lid } = await params
    const [matrix, lab] = await Promise.all([
        labResultMatrixData(lid),
        getLabById(lid),
    ])

    if (!matrix) {
        return (
            <>
                <TopbarBreadcrumb
                    items={[
                        { label: "Labs", href: "/staff/labs" },
                        { label: "Lab" },
                        { label: "Result Matrix" },
                    ]}
                />
                <div className="flex h-full flex-1 flex-col p-4 md:p-8 w-full">
                    <EmptyState
                        title="No Data Available !"
                        description="No result matrix found for this lab. Students must be enrolled and questions assigned first."
                    />
                </div>
            </>
        )
    }

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/staff/labs" },
                    { label: lab?.title ?? matrix.labname },
                    { label: "Result Matrix" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full justify-center items-center">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2 w-full">
                    <div>
                        <p className="text-muted-foreground">{matrix.labname}</p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>
                <div className="flex flex-1 flex-col gap-4 md:gap-8 h-full w-full">
                    {matrix.data.length === 0 ? (
                        <EmptyState
                            title="No Students Enrolled"
                            description="Enroll students in this lab to populate the result matrix."
                        />
                    ) : (
                        <div className="border shadow-sm rounded-lg p-2">
                            <LabMatrixTable matrix={matrix} />
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}

export default StaffLabResultMatrix
