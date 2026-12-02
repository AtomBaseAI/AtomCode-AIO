import { FlaskConical, Info } from "lucide-react"
import { getLabs } from "@/data/labs"
import { LabTableSchema } from "@/schemas/lab-schema"
import { TopbarTitle } from "@/components/topbar-title"
import { EmptyState } from "@/components/shared/empty-state"
import LabCard from "@/components/lab/lab-card"
import { z } from "zod"

/**
 * Staff labs — read-only mirror of the admin labs grid. Staff can browse
 * every lab and drill into users/questions/results via the icon links,
 * but the cards render no edit/delete actions (labs are managed by
 * admins), and the card body is not clickable by design.
 */
const StaffLabs = async () => {
  const labs = await getLabs()
  const labsData = z.array(LabTableSchema).parse(
    labs.map((lab) => ({
      ...lab,
      usersCount: lab._count.userLabs,
      codeQuestionsCount: lab._count.codeQuestions,
      mcqQuestionsCount: lab._count.mcqQuestions,
    }))
  )

  return (
    // Same content-span spacing rule as /admin/labs.
    <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
      <TopbarTitle>Labs</TopbarTitle>
      <div className="flex w-full items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2">
        <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          View only — labs are managed by administrators. Use the icon links
          on each card to browse users, questions and results.
        </p>
      </div>
      {/* Same responsive rhythm as /admin/labs and the student labs grid. */}
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {labsData.length === 0 ? (
          <div className="col-span-full">
            <EmptyState
              title="No Labs Available !"
              description="No labs have been created yet. They will appear here once an administrator creates them."
            />
          </div>
        ) : (
          labsData.map((lab) => (
            <LabCard key={lab.id} basePath="/staff" lab={lab} readOnly />
          ))
        )}
      </div>
    </div>
  )
}

export default StaffLabs
