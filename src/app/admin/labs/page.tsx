import { getLabs } from "@/data/labs"
import { LabTableSchema } from "@/schemas/lab-schema"
import { z } from "zod"
import { TopbarTitle } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"
import LabCard from "@/components/lab/lab-card"
import LabFormDialog from "@/components/lab/lab-form-dialog"

async function fetchLabs() {
    const labs = await getLabs()
    return z.array(LabTableSchema).parse(
        labs.map((lab) => ({
            id: lab.id,
            title: lab.title,
            logo: lab.logo,
            status: lab.status,
            labType: lab.labType,
            createdAt: lab.createdAt,
            usersCount: lab._count.userLabs,
            codeQuestionsCount: lab._count.codeQuestions,
            mcqQuestionsCount: lab._count.mcqQuestions,
        }))
    )
}

/**
 * Labs home — card grid (no table, by design). Each card surfaces the
 * lab logo, title, user/code/MCQ counts and the three result views,
 * mirroring the /results card language.
 */
const Labs = async () => {
    const labs = await fetchLabs()

    return (
        <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
            <TopbarTitle>Labs</TopbarTitle>
            <div className="flex items-center justify-between">
                <p className="text-muted-foreground text-sm">
                    Labs : {labs.length}
                </p>
                <LabFormDialog mode="create" />
            </div>
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {labs.length === 0 ? (
                    <div className="col-span-full">
                        <EmptyState
                            title="No Labs Yet"
                            description="Create a lab, enroll students and add questions from lab-type question groups to see leaderboard, performance and result matrix here."
                        />
                    </div>
                ) : (
                    labs.map((lab) => <LabCard key={lab.id} basePath="/admin" lab={lab} />)
                )}
            </div>
        </div>
    )
}

export default Labs
