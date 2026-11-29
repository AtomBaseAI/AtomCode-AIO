"use client"

import * as React from "react"
import Link from "next/link"
import { ColumnDef } from "@tanstack/react-table"
import { Cross2Icon } from "@radix-ui/react-icons"
import { Code2, ListTree, Puzzle } from "lucide-react"

import {
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { DataTablePagination } from "@/components/data-tables/data-table-pagination"
import { DataTableViewOptions } from "@/components/data-tables/data-table-view-options"
import { makeSelectColumn } from "@/components/data-tables/select-column"
import { BulkActionBar } from "@/components/data-tables/bulk-action-bar"
import { BulkActionButton } from "@/components/data-tables/bulk-action-button"
import { GroupFormDialog } from "@/components/question-group/group-form-dialog"
import { GroupExportDialog } from "@/components/question-group/group-export-dialog"
import { GroupDeleteDialog } from "@/components/question-group/group-delete-dialog"
import GroupHiddenToggle from "@/components/question-group/group-hidden-toggle"
import type { QuestionGroupRow } from "@/schemas/question-group-schema"

/**
 * Row actions column factory. `canExport` is false for regular admins —
 * question-group import / export is super-admin-only, so the per-row
 * export button only renders for the super admin role. Same for the
 * hide/unhide toggle: hidden groups are visible only to the super admin.
 */
export const getGroupColumns = (
    canExport: boolean,
    canToggleHidden: boolean
): ColumnDef<QuestionGroupRow>[] => [
    {
        accessorKey: "title",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Group" />
        ),
        cell: ({ row }) => {
            return (
                <span className="flex max-w-[280px] items-center gap-2">
                    <span className="truncate font-bold text-foreground">
                        {row.getValue("title")}
                    </span>
                    {canToggleHidden && row.original.hidden && (
                        <span className="inline-flex flex-shrink-0 items-center rounded-full border border-amber-500/50 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            Hidden
                        </span>
                    )}
                </span>
            )
        },
    },
    {
        accessorKey: "questionCount",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Code Questions" />
        ),
        cell: ({ row }) => {
            return (
                <div className="flex items-center">
                    <Badge
                        variant="outline"
                        className="gap-1.5"
                        title="Code questions"
                    >
                        <Code2 className="size-3.5" />
                        {row.getValue("questionCount")}
                    </Badge>
                </div>
            )
        },
    },
    {
        accessorKey: "mcqCount",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="MCQ Questions" />
        ),
        cell: ({ row }) => {
            return (
                <div className="flex items-center">
                    <Badge
                        variant="outline"
                        className="gap-1.5"
                        title="MCQ questions"
                    >
                        <Puzzle className="size-3.5" />
                        {row.getValue("mcqCount")}
                    </Badge>
                </div>
            )
        },
    },
    {
        accessorKey: "topicCount",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Topics" />
        ),
        cell: ({ row }) => {
            return (
                <div className="flex items-center">
                    <Badge
                        variant="outline"
                        className="gap-1.5"
                        title="Topics in this group"
                    >
                        <ListTree className="size-3.5" />
                        {row.getValue("topicCount")}
                    </Badge>
                </div>
            )
        },
    },
    {
        accessorKey: "createdAt",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Created" />
        ),
        cell: ({ row }) => {
            const createdAt: string = row.getValue("createdAt")
            return (
                <div className="text-muted-foreground">
                    {new Date(createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    })}
                </div>
            )
        },
    },
    {
        accessorKey: "id",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Actions" />
        ),
        cell: ({ row }) => {
            const group = row.original
            if (!group.id) {
                return null
            }

            return (
                <div className="flex items-center">
                    <span className="flex gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            className="border-primary bg-transparent hover:bg-purple-700/10"
                            aria-label={`Open code questions of ${group.title}`}
                            asChild
                        >
                            <Link
                                href={`/admin/questions-groups/${group.id}/code-questions`}
                            >
                                <Code2 className="size-5 text-primary" />
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            className="border-primary bg-transparent hover:bg-purple-700/10"
                            aria-label={`Open MCQ questions of ${group.title}`}
                            asChild
                        >
                            <Link
                                href={`/admin/questions-groups/${group.id}/mcq-questions`}
                            >
                                <Puzzle className="size-5 text-primary" />
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            className="border-primary bg-transparent hover:bg-purple-700/10"
                            aria-label={`Open topics of ${group.title}`}
                            asChild
                        >
                            <Link
                                href={`/admin/questions-groups/${group.id}/topics`}
                            >
                                <ListTree className="size-5 text-primary" />
                            </Link>
                        </Button>
                        {canExport && (
                            <GroupExportDialog
                                group={{
                                    id: group.id,
                                    title: group.title,
                                    createdAt: group.createdAt,
                                    questionCount: group.questionCount,
                                    mcqCount: group.mcqCount,
                                    topicCount: group.topicCount,
                                }}
                            />
                        )}
                        {canToggleHidden && (
                            <GroupHiddenToggle
                                gid={group.id}
                                title={group.title}
                                hidden={group.hidden}
                            />
                        )}
                        <GroupFormDialog
                            mode="edit"
                            group={{
                                id: group.id,
                                title: group.title,
                            }}
                        />
                        <GroupDeleteDialog
                            groupId={group.id}
                            groupTitle={group.title}
                            questionCount={group.questionCount}
                        />
                    </span>
                </div>
            )
        },
        enableSorting: false,
    },
]

interface GroupsDataTableProps {
    data: QuestionGroupRow[]
    /** Super-admin-only: shows the per-row export dialog when true. */
    canExport?: boolean
    /** Super-admin-only: shows the per-row hide/unhide toggle when true. */
    canToggleHidden?: boolean
}

/**
 * Question-groups list table on /admin/questions-groups.
 * Follows the shared data-table pattern used across the admin app
 * (search toolbar, view options, sortable headers, pagination).
 */
export function GroupsDataTable({ data, canExport = false, canToggleHidden = false }: GroupsDataTableProps) {
    const [sorting, setSorting] = React.useState<SortingState>([])
    const [columnVisibility, setColumnVisibility] =
        React.useState<VisibilityState>({})
    const [columnFilters, setColumnFilters] =
        React.useState<ColumnFiltersState>([])
    const [rowSelection, setRowSelection] = React.useState({})

    const allColumns = React.useMemo<ColumnDef<QuestionGroupRow>[]>(
        () => [makeSelectColumn<QuestionGroupRow>(), ...getGroupColumns(canExport, canToggleHidden)],
        [canExport, canToggleHidden]
    )

    const table = useReactTable({
        data,
        columns: allColumns,
        state: {
            sorting,
            columnVisibility,
            columnFilters,
            rowSelection,
        },
        enableRowSelection: true,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        getRowId: (row) => String((row as { id?: string }).id ?? ""),
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
    })

    const isFiltered = table.getState().columnFilters.length > 0

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                    <Input
                        placeholder="Filter Groups"
                        value={
                            (table.getColumn("title")?.getFilterValue() as string) ??
                            ""
                        }
                        onChange={(event) =>
                            table
                                .getColumn("title")
                                ?.setFilterValue(event.target.value)
                        }
                        className="h-8 w-[150px] lg:w-[250px]"
                    />
                    {isFiltered && (
                        <Button
                            variant="ghost"
                            onClick={() => table.resetColumnFilters()}
                            className="h-8 px-2 lg:px-3"
                        >
                            Reset
                            <Cross2Icon className="ml-2 h-4 w-4" />
                        </Button>
                    )}
                </div>
                <DataTableViewOptions table={table} />
            </div>
            <div className="rounded-md border overflow-x-auto">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead
                                            key={header.id}
                                            colSpan={header.colSpan}
                                        >
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                      header.column.columnDef
                                                          .header,
                                                      header.getContext()
                                                  )}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={
                                        row.getIsSelected() && "selected"
                                    }
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={table.getVisibleLeafColumns().length}
                                    className="h-24 text-center"
                                >
                                    No results.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <DataTablePagination table={table} />
            <BulkActionBar table={table}>
                <BulkActionButton
                    table={table}
                    action={async (ids) => {
                        const res = await fetch("/api/question-groups", {
                            method: "DELETE",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ ids }),
                        })
                        const data = await res.json().catch(() => ({}))
                        if (!res.ok)
                            return {
                                error:
                                    (data as { error?: string }).error ??
                                    "Failed to delete question groups.",
                            }
                        return {
                            success:
                                (data as { success?: string }).success ??
                                "Question group(s) deleted.",
                        }
                    }}
                    label="Delete"
                    dialogTitle="Delete selected question groups"
                    dialogDescription="Groups are removed and their questions are cascade-deleted with them. This action cannot be undone."
                    requirePhrase
                />
            </BulkActionBar>
        </div>
    )
}

export default GroupsDataTable
