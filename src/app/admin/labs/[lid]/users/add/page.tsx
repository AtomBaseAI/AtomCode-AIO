import { z } from "zod"
import React from 'react'
import BackBtn from '@/components/backbtn'
import { getAllStudents } from '@/data/students'
import { getLabById, getLabUsers } from '@/data/labs'
import { StudentTableSchema } from '@/schemas/student-schema'
import { LabUserAddDataTable } from "@/components/lab-users/lab-user-add-table/lua-data-table"
import { columns } from "@/components/lab-users/lab-user-add-table/lua-columns"
import { TopbarBreadcrumb } from "@/components/topbar-title"

async function fetchStudents(lid: string) {
    const students = await getLabUsers(lid)
    // console.log("students: ",students)
    const sids = students?.map(student => student.id);
    // console.log("sids:", sids);
    return sids;
}

async function fetchAllStudents() {
    const students = await getAllStudents()
    return z.array(StudentTableSchema).parse(students)
}
const LabUsersAdd = async ({ params }: { params: Promise<{ lid: string}> }) => {
    const { lid } = await params
    // const labId = parseInt(lid, 10);
    const labusers = await fetchStudents(lid)
    const allstudents = await fetchAllStudents()
    const lab = await getLabById(lid)
    if (allstudents === null) {
        return <p>No Students Available.</p>;
    }

    const filterStudents = allstudents.filter(student => !labusers?.includes(student.id));
    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Labs", href: "/admin/labs" },
                    { label: lab?.title ?? "Lab", href: `/admin/labs/${lid}/users` },
                    { label: "Users", href: `/admin/labs/${lid}/users` },
                    { label: "Enroll" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div>
                        <p className="text-muted-foreground">
                            Enroll Users
                        </p>
                    </div>
                    <div className="flex justify-center items-center gap-x-4">
                        <BackBtn />
                    </div>
                </div>
                <LabUserAddDataTable data={filterStudents} columns={columns} lid={lid} />
            </div>
        </>
    )
}

export default LabUsersAdd
