"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { Code2, Puzzle } from "lucide-react"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { textFilterFn } from "@/components/data-tables/topic-subtopic-filters"
import type { LabQuestionResultType } from "@/schemas/lab-schema"
import LPView from "@/components/lab-results/performance/lp-view"

/**
 * Column factory for the lab performance table.
 *
 * @param basePath section base for the drill-down ("/admin" default,
 *                 "/staff" on the read-only staff mirror pages).
 */
export const getLabPerformanceColumns = (basePath = '/admin'): ColumnDef<LabQuestionResultType>[] => [
  {
    accessorKey: "title",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Question" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="w-[260px] truncate font-medium">
            {row.getValue("title")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "kind",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Kind" />
    ),
    cell: ({ row }) => {
      const kind: string = row.getValue("kind")
      return kind === "code" ? (
        <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/10 text-primary">
          <Code2 className="size-3.5" />
          Code
        </Badge>
      ) : (
        <Badge variant="outline" className="gap-1.5 border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400">
          <Puzzle className="size-3.5" />
          MCQ
        </Badge>
      )
    },
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    accessorKey: "company",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Company" />
    ),
    cell: ({ row }) => {
      const company: string | null = row.getValue("company")
      return (
        <div className="flex space-x-2">
          <span className="max-w-[160px] truncate font-medium">
            {company ? company : "—"}
          </span>
        </div>
      )
    },
    filterFn: textFilterFn,
  },
  {
    accessorKey: "difficulty",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Difficulty" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[100px] truncate font-medium capitalize">
            {row.getValue("difficulty")}
          </span>
        </div>
      )
    },
    filterFn: textFilterFn,
  },
  {
    accessorKey: "maxscore",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Max Score" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[60px] truncate font-medium">
            {row.getValue("maxscore")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "studentsAttempted",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Attempted" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[50px] truncate font-medium">
            {row.getValue("studentsAttempted")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "studentsCompleted",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Completed" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[50px] truncate font-medium">
            {row.getValue("studentsCompleted")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "studentsNotStarted",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Not Started" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[50px] truncate font-medium">
            {row.getValue("studentsNotStarted")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "averageScore",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Avg Score" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[60px] truncate font-medium">
            {row.getValue("averageScore")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "successRate",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Success %" />
    ),
    cell: ({ row }) => {
      const rate: number = row.getValue("successRate")
      return (
        <div className="flex space-x-2">
          <span className="max-w-[60px] truncate font-medium">
            {rate}%
          </span>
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
      const qid: string = row.getValue("id")
      const lid: string = row.original.lid
      if (!qid || !lid) {
        return null
      }
      return (
        <div className="flex items-center">
          <span className="flex gap-2">
            <LPView qdata={{ lid, qid, basePath }} />
          </span>
        </div>
      )
    },
    enableSorting: false,
  },
]

/** Default admin/superadmin performance columns. */
export const lpColumns: ColumnDef<LabQuestionResultType>[] = getLabPerformanceColumns()

/** Pre-built read-only columns for the staff mirror pages (drill-down stays in /staff). */
export const staffLpColumns: ColumnDef<LabQuestionResultType>[] = getLabPerformanceColumns('/staff')
