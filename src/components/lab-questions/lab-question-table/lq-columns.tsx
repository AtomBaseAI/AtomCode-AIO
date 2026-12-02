"use client"

import { ColumnDef } from "@tanstack/react-table"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { textFilterFn } from "@/components/data-tables/topic-subtopic-filters"
import { makeQuestionGroupColumn } from "@/components/data-tables/question-group-column"
import LabQuestionRemoveHelper from "@/components/lab-questions/lab-question-table/lq-deletehelper"
import GroupQuestionPreview from "@/components/question-group/group-question-preview"

/**
 * Slim row shape behind the lab code-questions table — labs only need the
 * summary columns, so this intentionally does NOT reuse the module row type
 * (the lab query returns a smaller payload without sample-io fields).
 */
export interface LabQuestionRow {
    id: string
    title: string
    maxscore: number
    difficulty: string
    topic: string | null
    subtopic: string | null
    questionGroup?: { title: string } | null
}

/**
 * Column factory for the lab code-questions table.
 *
 * @param readOnly staff/read-only surfaces render the preview button only —
 *                 the unassign action is omitted entirely.
 */
export const getLabQuestionColumns = (readOnly = false): ColumnDef<LabQuestionRow>[] => [
  makeQuestionGroupColumn<LabQuestionRow>(),

  {
    accessorKey: "title",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Question" />
    ),
    cell: ({ row }) => {

      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium ">
            {row.getValue("title")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "maxscore",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Maximum Marks" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium ">
            {row.getValue("maxscore")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "difficulty",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Difficulty" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium ">
            {row.getValue("difficulty")}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "topic",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Topic" />
    ),
    cell: ({ row }) => {
      const topic: string | null = row.getValue("topic")
      return (
        <div className="flex space-x-2">
          <span className="max-w-[200px] truncate font-medium ">
            {topic ? topic : "Not Available"}
          </span>
        </div>
      )
    },
    filterFn: textFilterFn,
  },
  {
    accessorKey: "subtopic",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Sub Topic" />
    ),
    cell: ({ row }) => {
      const subtopic: string | null = row.getValue("subtopic")
      return (
        <div className="flex space-x-2">
          <span className="max-w-[200px] truncate font-medium ">
            {subtopic ? subtopic : "Not Available"}
          </span>
        </div>
      )
    },
    filterFn: textFilterFn,
  },
  {
    accessorKey: "id",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Actions" />
    ),
    cell: ({ row }) => {
      const qid: string = row.getValue("id")
      if (!qid) {
        return null
      }
      return (
        <div className="flex items-center">
          <span className="flex gap-2">
            <GroupQuestionPreview qid={qid} />
            {!readOnly && <LabQuestionRemoveHelper qid={qid} />}
          </span>
        </div>
      )
    },
    enableSorting: false,
  },
]

/** Default admin/superadmin columns (with the remove action). */
export const columns: ColumnDef<LabQuestionRow>[] = getLabQuestionColumns()

/** Pre-built read-only columns for the staff mirror pages. */
export const readonlyColumns: ColumnDef<LabQuestionRow>[] = getLabQuestionColumns(true)
