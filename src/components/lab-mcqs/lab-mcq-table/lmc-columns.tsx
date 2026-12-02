"use client"

import { ColumnDef } from "@tanstack/react-table"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { textFilterFn } from "@/components/data-tables/topic-subtopic-filters"
import { MCQTableType } from "@/schemas/mcq-schema"
import { makeQuestionGroupColumn } from "@/components/data-tables/question-group-column"
import RemoveLabMcq from "@/components/lab-mcqs/lab-mcq-table/lmc-remove"
import EditMCQForm from "@/components/mcq/mcq-edit-form"
import GroupMcqPreview from "@/components/question-group/group-mcq-preview"
import type { GroupMcqRow } from "@/schemas/group-mcq-schema"

/**
 * Builds a GroupMcqRow-shaped payload for the rich question-group preview
 * from a lab MCQ row.
 */
function toGroupMcqRow(data: MCQTableType): GroupMcqRow {
    return {
        id: data.id,
        title: data.title,
        description: data.description,
        difficulty: data.difficulty ?? "easy",
        topic: data.topic ?? null,
        subtopic: data.subtopic ?? null,
        Option1: data.Option1,
        Option2: data.Option2,
        Option3: data.Option3,
        Option4: data.Option4,
        CorrectOption: data.CorrectOption,
        referenceimg: data.referenceimg ?? null,
        codesnippet: data.codesnippet ?? null,
        iscodesnippet: data.iscodesnippet,
        snippetLang: data.snippetLang ?? null,
        tags: data.tags ?? null,
        groupTitle: data.questionGroup?.title ?? null,
    }
}

/**
 * Columns for the lab MCQ questions table (admin lab → MCQ Questions page).
 *
 * Row actions are Preview / Edit / Unassign — "Unassign" only detaches the
 * MCQ from this lab; it never deletes the MCQ from its question-group bank.
 *
 * @param readOnly staff/read-only surfaces render the preview only — edit
 *                 and remove actions are omitted entirely.
 */
export const getLabMcqColumns = (readOnly = false): ColumnDef<MCQTableType>[] => [
  makeQuestionGroupColumn<MCQTableType>(),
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
    accessorKey: "CorrectOption",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="CorrectOption" />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex space-x-2">
          <span className="max-w-[500px] truncate font-medium ">
            {row.getValue("CorrectOption")}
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
      const difficulty: string | null = row.getValue("difficulty")
      return (
        <div className="flex space-x-2">
          <span className="max-w-[200px] truncate font-medium capitalize ">
            {difficulty ? difficulty : "Not Available"}
          </span>
        </div>
      )
    },
    filterFn: textFilterFn,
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
      const data: any = row.original
      if (!qid) {
        return null
      }

      return (
        <div className="flex items-center">
          <span className="flex gap-2">
            <GroupMcqPreview mcq={toGroupMcqRow(data)} />
            {!readOnly && <EditMCQForm mcq={data} />}
            {/* RemoveLabMcq resolves the lab id from the route params. */}
            {!readOnly && <RemoveLabMcq mcqId={qid} />}
          </span>
        </div>
      )
    },
    enableSorting: false,
    enableHiding: false,
  },
]

/** Default admin/superadmin columns (with edit + remove actions). */
export const columns: ColumnDef<MCQTableType>[] = getLabMcqColumns()

/** Pre-built read-only columns for the staff mirror pages. */
export const readonlyColumns: ColumnDef<MCQTableType>[] = getLabMcqColumns(true)
