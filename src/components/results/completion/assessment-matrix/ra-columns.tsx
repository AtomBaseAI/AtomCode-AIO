"use client"

import { ColumnDef } from "@tanstack/react-table"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { ResultTableAssessmentStudentType } from "@/schemas/result-matrix-schema"
import RAViewHelper from "@/components/results/completion/result-matrix table/ra-viewhelper"
import { bathces, departments, modulefilters, sections } from "@/components/data-tables/data-table-config-data"

/**
 * Columns for the assessment result matrix — one row per enrolled student.
 * Uses the same accessor keys as the course matrix (studentname,
 * rollnumber, batch, department, section, email, completionpercentage) so
 * the shared table toolbar / pagination / bulk CSV export work unchanged.
 */
export const columns: ColumnDef<ResultTableAssessmentStudentType>[] = [
  {
    accessorKey: "id",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Name" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[200px] truncate font-medium line-clamp-1">
            {row.getValue("studentname")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "rollnumber",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Rollnumber" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium">
            {row.getValue("rollnumber")}
          </span>
        </div>
      )
    },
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
        return null
      }

      return (
        <div className="flex items-center">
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
        return null
      }

      return (
        <div className="flex w-[130px] items-center">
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
        return null
      }

      return (
        <div className="flex w-[130px] items-center">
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
    accessorKey: "email",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Email" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium">
            {row.getValue("email")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "mcqScore",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="MCQ Score" />
    ),
    cell: ({ row }) => {
      const mcqscore = row.getValue("mcqScore")
      const maxMcqScore = row.original.maxMcqScore
      const mcqStatus = row.original.mcqStatus
      return (
        <div className="flex space-x-2">
          <span className="max-w-[110px] truncate font-medium">
            {mcqStatus === "submitted" ? (
              <>{`${mcqscore} / ${maxMcqScore}`}</>
            ) : (
              <p className="bg-red-500 rounded-md text-white">Not Submitted</p>
            )}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "codeScore",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Code Score" />
    ),
    cell: ({ row }) => {
      const codescore = row.getValue("codeScore")
      const maxCodeScore = row.original.maxCodeScore
      const codeStatus = row.original.codeStatus
      return (
        <div className="flex space-x-2">
          <span className="max-w-[110px] truncate font-medium">
            {codeStatus === "submitted" ? (
              <>{`${codescore} / ${maxCodeScore}`}</>
            ) : (
              <p className="bg-red-500 rounded-md text-white">Not Submitted</p>
            )}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "totalScore",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Total Score" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[110px] truncate font-medium">
            {`${row.getValue("totalScore")} / ${row.original.maxScore}`}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "completionpercentage",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Completion" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium">
            {row.getValue("completionpercentage")}%
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Status" />
    ),
    cell: ({ row }) => {
      const status = modulefilters.find(
        (status) => status.value === row.getValue("status")
      )

      if (!status) {
        return null
      }

      return (
        <div className="flex max-w-[110px] items-center justify-start h-full">
          <span className={`w-full flex flex-row h-full justify-center rounded-md items-center ${status.bg} text-white`}>
            {status.icon && (
              <status.icon className="mr-2 h-4 w-4" />
            )}
            <span>{status.label}</span>
          </span>
        </div>
      )
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  {
    accessorKey: "studentname",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Actions" />
    ),
    cell: ({ row }) => {
      const name: string = row.getValue("studentname")
      const rollnumber: string = row.getValue("rollnumber")
      return (
        <div className="flex items-center">
          <span className="flex gap-2">
            <RAViewHelper adata={row.original} name={name} rollnumber={rollnumber} />
          </span>
        </div>
      )
    },
    enableSorting: false,
  },
]
