import { z } from "zod"
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import React from 'react'
import { Users } from "lucide-react"
import BackBtn from '@/components/backbtn'
import { getLabById, getLabUsers } from '@/data/labs'
import { LabUserDataTable } from '@/components/lab-users/lab-user-table/lu-data-table'
import { columns } from '@/components/lab-users/lab-user-table/lu-columns'
import { StudentTableSchema } from '@/schemas/student-schema'
import { TopbarBreadcrumb } from "@/components/topbar-title"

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
            <Link href={`/admin/labs/${lid}/users/add`}>
              <Button className="bg-green-500 hover:bg-green-700 text-white"> <Users className="mr-2" /> Enroll Users</Button>
            </Link>
            <BackBtn />
          </div>
        </div>
        <LabUserDataTable data={studentsdata} columns={columns} />
      </div>
    </>
  )
}

export default LabUsers
