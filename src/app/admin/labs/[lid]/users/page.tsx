import { z } from "zod"
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import React from 'react'
import { Lock, Users } from "lucide-react"
import BackBtn from '@/components/backbtn'
import { getLabById, getLabUsers } from '@/data/labs'
import { LabUserDataTable } from '@/components/lab-users/lab-user-table/lu-data-table'
import { columns } from '@/components/lab-users/lab-user-table/lu-columns'
import { StudentTableSchema } from '@/schemas/student-schema'
import { TopbarBreadcrumb } from "@/components/topbar-title"
import { canManageLab } from "@/lib/lab-access"

async function fetchStudents(lid: string) {
  const students = await getLabUsers(lid)
  if (!students) {
    return [];
  }
  return z.array(StudentTableSchema).parse(students);
}

const LabUsers = async ({ params }: { params: Promise<{ lid: string}> }) => {
  const { lid } = await params
  const studentsdata = await fetchStudents(lid)
  const lab = await getLabById(lid)
  const canManage = await canManageLab(lab?.locked)
  return (
    <>
      <TopbarBreadcrumb
        items={[
          { label: "Labs", href: "/admin/labs" },
          { label: lab?.title ?? "Lab", href: `/admin/labs/${lid}` },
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
            {canManage ? (
              <Link href={`/admin/labs/${lid}/users/add`}>
                <Button className="bg-green-500 hover:bg-green-700 text-white"> <Users className="mr-2" /> Enroll Users</Button>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400">
                <Lock className="size-3.5" /> Locked — enrollment frozen
              </span>
            )}
            <BackBtn />
          </div>
        </div>
        <LabUserDataTable data={studentsdata} columns={columns} />
      </div>
    </>
  )
}

export default LabUsers
