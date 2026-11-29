"use client"

import { ColumnDef } from "@tanstack/react-table"

import { bathces, departments, sections } from "@/components/data-tables/data-table-config-data"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { Badge } from "@/components/ui/badge"
import { formatDateTime } from "@/lib/utils"

import ResetRequestModel from "./reset-request-model"
import RejectRequest from "./reject-request"
import { PasswordResetRequestTableType } from "@/schemas/student-schema"

/** Status badge styling — PENDING awaits review, terminal states are muted. */
const STATUS_CLASS: Record<string, string> = {
    PENDING: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    RESOLVED:
        "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    REJECTED: "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400",
}

export const resetRequestColumns: ColumnDef<PasswordResetRequestTableType>[] = [
    {
        accessorKey: "rollnumber",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Rollnumber" />
        ),
        cell: ({ row }) => (
            <div className="max-w-[110px] truncate">
                {row.getValue("rollnumber") ?? "—"}
            </div>
        ),
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: "name",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Name" />
        ),
        cell: ({ row }) => (
            <div className="flex space-x-2">
                <span className="max-w-[220px] truncate font-medium line-clamp-1">
                    {row.getValue("name") ?? "—"}
                </span>
            </div>
        ),
    },
    {
        accessorKey: "email",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Email" />
        ),
        cell: ({ row }) => (
            <div className="flex space-x-2">
                <span className="max-w-[220px] truncate font-medium">
                    {row.getValue("email")}
                </span>
            </div>
        ),
    },
    {
        accessorKey: "batch",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Batch" />
        ),
        cell: ({ row }) => {
            const batch = bathces.find(
                (batch) => batch.value === row.getValue("batch")
            )
            if (!batch) {
                return (
                    <div className="max-w-[130px] text-muted-foreground">
                        {String(row.getValue("batch") ?? "—")}
                    </div>
                )
            }
            return (
                <div className="flex max-w-[130px] items-center">
                    {batch.icon && (
                        <batch.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                    )}
                    <span>{batch.label}</span>
                </div>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
    },
    {
        accessorKey: "department",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Department" />
        ),
        cell: ({ row }) => {
            const department = departments.find(
                (department) => department.value === row.getValue("department")
            )
            if (!department) {
                return (
                    <div className="max-w-[130px] text-muted-foreground">
                        {String(row.getValue("department") ?? "—")}
                    </div>
                )
            }
            return (
                <div className="flex max-w-[130px] items-center">
                    {department.icon && (
                        <department.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                    )}
                    <span>{department.label}</span>
                </div>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
    },
    {
        accessorKey: "section",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Section" />
        ),
        cell: ({ row }) => {
            const section = sections.find(
                (section) => section.value === row.getValue("section")
            )
            if (!section) {
                return (
                    <div className="max-w-[80px] text-muted-foreground">
                        {String(row.getValue("section") ?? "—")}
                    </div>
                )
            }
            return (
                <div className="flex max-w-[80px] items-center">
                    {section.icon && (
                        <section.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                    )}
                    <span>{section.label}</span>
                </div>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
    },
    {
        accessorKey: "createdAt",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Requested" />
        ),
        cell: ({ row }) => (
            <div className="whitespace-nowrap text-sm text-muted-foreground">
                {formatDateTime(row.getValue("createdAt"))}
            </div>
        ),
    },
    {
        accessorKey: "status",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Status" />
        ),
        cell: ({ row }) => {
            const status = String(row.getValue("status"))
            return (
                <Badge
                    variant="outline"
                    className={
                        STATUS_CLASS[status] ??
                        "border-border bg-muted text-muted-foreground"
                    }
                >
                    {status.charAt(0) + status.slice(1).toLowerCase()}
                </Badge>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
    },
    {
        accessorKey: "id",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Actions" />
        ),
        cell: ({ row }) => {
            const id: string = row.getValue("id")
            const status: string = row.getValue("status")
            if (!id) return null

            // Terminal requests are read-only rows — no actions left to take.
            if (status !== "PENDING") {
                return (
                    <span
                        className="text-xs text-muted-foreground"
                        title={`This request was ${status.toLowerCase()} — no further action needed`}
                    >
                        Handled
                    </span>
                )
            }

            return (
                <div className="flex items-center">
                    <span className="flex gap-2">
                        <ResetRequestModel
                            requestId={id}
                            rollnumber={row.original.rollnumber}
                            studentName={row.original.name}
                        />
                        <RejectRequest
                            requestId={id}
                            studentName={row.original.name}
                        />
                    </span>
                </div>
            )
        },
        enableSorting: false,
    },
]
