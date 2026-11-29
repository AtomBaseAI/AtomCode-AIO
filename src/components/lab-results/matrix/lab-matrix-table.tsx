"use client"

import * as React from "react"
import {
  ColumnDef,
  SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { DownloadCloud } from "lucide-react"
import { unparse } from "papaparse"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Code2, Puzzle } from "lucide-react"
import { DataTablePagination } from "@/components/data-tables/data-table-pagination"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { csvSafeCell } from "@/export/result-export/csv-safe"
import type {
  LabMatrixData,
  LabMatrixStudent,
} from "@/schemas/lab-schema"

const QUESTION_COL_PREFIX = "q_"

const sanitizeFilename = (name: string): string =>
  name
    .trim()
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60) || "Lab";

/**
 * Lab result matrix — one row per enrolled student with a score column per
 * assigned lab question (code + MCQ merged), mirroring the course result
 * matrix. Includes a full CSV export (all questions, all students).
 */
export function LabMatrixTable({ matrix }: { matrix: LabMatrixData }) {
  const [sorting, setSorting] = React.useState<SortingState>([])

  const exportCsv = () => {
    const headers = [
      "StudentName",
      "Rollnumber",
      "Batch",
      "Department",
      "Section",
      ...matrix.questions.map(
        (q) => `${q.kind === "mcq" ? "[MCQ] " : ""}${q.title} (/${q.maxscore})`
      ),
      "Total Score",
      "Solved",
      "Completion %",
    ]
    const rows = matrix.data.map((student) => [
      csvSafeCell(student.studentname ?? ""),
      csvSafeCell(student.rollnumber ?? ""),
      csvSafeCell(student.batch ?? ""),
      csvSafeCell(student.department ?? ""),
      csvSafeCell(student.section ?? ""),
      ...matrix.questions.map((q) => student.questionData[q.id]?.score ?? ""),
      student.totalScore,
      student.solvedCount,
      student.completionPercentage,
    ])
    const csv = unparse({ fields: headers, data: rows })
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.href = url
    link.download = `${sanitizeFilename(matrix.labname)}-Result-Matrix.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Identity columns (name / rollnumber) + one dynamic score column per
  // question + totals, generated once per matrix payload.
  const columns = React.useMemo<ColumnDef<LabMatrixStudent>[]>(() => {
    const cols: ColumnDef<LabMatrixStudent>[] = [
      {
        accessorKey: "studentname",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} name="Name" />
        ),
        cell: ({ row }) => (
          <div className="flex min-w-[140px] items-center space-x-2">
            <span className="max-w-[200px] truncate font-medium line-clamp-1">
              {row.getValue("studentname")}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "rollnumber",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} name="Rollnumber" />
        ),
        cell: ({ row }) => (
          <div className="min-w-[90px] font-medium">
            {row.getValue("rollnumber")}
          </div>
        ),
      },
    ]

    for (const q of matrix.questions) {
      cols.push({
        id: `${QUESTION_COL_PREFIX}${q.id}`,
        header: () => (
          <div className="flex max-w-[180px] flex-col gap-1" title={q.title}>
            <span className="flex items-center gap-1">
              {q.kind === "mcq" ? (
                <Puzzle className="size-3.5 text-orange-500" />
              ) : (
                <Code2 className="size-3.5 text-purple-500" />
              )}
              <span className="truncate text-xs font-semibold">{q.title}</span>
            </span>
            <span className="text-[10px] text-muted-foreground">
              / {q.maxscore}
            </span>
          </div>
        ),
        cell: ({ row }) => {
          const cellData = row.original.questionData[q.id]
          if (!cellData || (cellData.score === 0 && cellData.status !== "submitted")) {
            return <span className="text-muted-foreground">—</span>
          }
          const full = cellData.score >= q.maxscore
          return (
            <Badge
              variant="outline"
              className={
                full
                  ? "border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }
            >
              {cellData.score}
            </Badge>
          )
        },
        enableSorting: false,
      })
    }

    cols.push(
      {
        accessorKey: "totalScore",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} name="Total Score" />
        ),
        cell: ({ row }) => (
          <div className="min-w-[80px] font-semibold">
            {row.getValue("totalScore")}
          </div>
        ),
      },
      {
        accessorKey: "solvedCount",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} name="Solved" />
        ),
        cell: ({ row }) => (
          <div className="min-w-[60px]">
            {row.getValue("solvedCount")} / {matrix.questions.length}
          </div>
        ),
      },
      {
        accessorKey: "completionPercentage",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} name="Completion" />
        ),
        cell: ({ row }) => (
          <div className="min-w-[80px] font-medium">
            {row.getValue("completionPercentage")}%
          </div>
        ),
      }
    )

    return cols
  }, [matrix])

  const table = useReactTable({
    data: matrix.data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: (row) => String(row.userid),
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {matrix.data.length} student(s) × {matrix.questions.length} question(s)
        </p>
        <Button
          onClick={exportCsv}
          disabled={matrix.data.length === 0}
          aria-label={`Export result matrix for ${matrix.labname} as CSV`}
          className="bg-green-500 hover:bg-green-700 text-white"
        >
          <DownloadCloud className="mr-2" />
          Download
        </Button>
      </div>
      <div className="max-h-[70vh] overflow-auto rounded-md border">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-background">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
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
    </div>
  )
}

export default LabMatrixTable
