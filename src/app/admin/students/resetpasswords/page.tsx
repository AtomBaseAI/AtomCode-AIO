import { z } from "zod"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { roleHome } from "@/routes"

import { ResetRequestsDataTable } from "@/components/student/reset-requests-table/rr-data-table"
import { resetRequestColumns } from "@/components/student/reset-requests-table/rr-columns"
import { getAllPasswordResetRequests, getPendingPasswordResetRequestsCount } from "@/data/reset-requests"
import { PasswordResetRequestTableSchema } from "@/schemas/student-schema"
import { TopbarBreadcrumb } from "@/components/topbar-title"

async function fetchResetRequests() {
    const rows = await getAllPasswordResetRequests()
    if (!rows) return []
    return z.array(PasswordResetRequestTableSchema).parse(
        rows.map((row) => ({
            id: row.id,
            email: row.email,
            rollnumber: row.rollnumber,
            batch: row.batch,
            department: row.department,
            section: row.user.section,
            name: row.user.name,
            status: row.status,
            createdAt: row.createdAt,
            isActive: row.user.isActive,
        }))
    )
}

export default async function ResetPasswordsPage() {
    // Server-side role re-check — defense in depth (same contract as the
    // student edit page): the proxy and admin layout already guard /admin/*,
    // but this surface leads to password resets, so it re-verifies itself.
    const session = await auth()
    const callerRole = (session?.user as { role?: string } | undefined)?.role
    if (!session?.user) redirect("/login")
    if (callerRole !== "admin" && callerRole !== "superadmin") {
        redirect(roleHome(callerRole))
    }

    const [requests, pendingCount] = await Promise.all([
        fetchResetRequests(),
        getPendingPasswordResetRequestsCount(),
    ])

    return (
        <>
            <TopbarBreadcrumb
                items={[
                    { label: "Students", href: "/admin/students" },
                    { label: "Reset Passwords" },
                ]}
            />
            <div className="flex h-full flex-1 flex-col space-y-2 p-4 md:p-8 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="text-xl font-semibold tracking-tight text-muted-foreground">
                            Password Reset Requests : {pendingCount}
                        </p>
                        <span className="text-sm text-muted-foreground">
                            pending of {requests.length} total
                        </span>
                    </div>
                </div>
                <ResetRequestsDataTable data={requests} columns={resetRequestColumns} />
            </div>
        </>
    )
}
