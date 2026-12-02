import { z } from "zod"
import { Info } from "lucide-react"
import { getLabById, getLabUsers } from '@/data/labs'
import { LabUserDataTable } from '@/components/lab-users/lab-user-table/lu-data-table'
import { readonlyColumns } from '@/components/lab-users/lab-user-table/lu-columns'
import { StudentTableSchema } from '@/schemas/student-schema'
import { TopbarBreadcrumb } from "@/components/topbar-title"
import BackBtn from '@/components/backbtn'

/**
 * Staff lab users — read-only mirror of the admin enrollment page. The
 * read-only columns drop the unassign action and no enroll button is
 * rendered; the table stays browsable/searchable.
 */
const StaffLabUsers = async ({ params }: { params: Promise<{ lid: string }> }) => {
  const { lid } = await params
  const [rawStudents, lab] = await Promise.all([
    getLabUsers(lid),
    getLabById(lid),
  ])
  const studentsdata = z.array(StudentTableSchema).parse(rawStudents ?? [])
  // Pre-built read-only columns — the unassign action is omitted entirely
  // (also disables row selection, so no bulk bar can appear).

  return (
    <>
      <TopbarBreadcrumb
        items={[
          { label: "Labs", href: "/staff/labs" },
          { label: lab?.title ?? "Lab" },
          { label: "Users" },
        ]}
      />
      <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
          <div>
            <p className="text-muted-foreground">
              Lab Users : {studentsdata?.length}
            </p>
          </div>
          <div className="flex justify-center items-center gap-x-4">
            <BackBtn />
          </div>
        </div>
        <div className="flex w-full items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2">
          <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            View only — enrollment is managed by administrators.
          </p>
        </div>
        <LabUserDataTable data={studentsdata} columns={readonlyColumns} />
      </div>
    </>
  )
}

export default StaffLabUsers
