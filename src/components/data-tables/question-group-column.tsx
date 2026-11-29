"use client"

import { ColumnDef } from "@tanstack/react-table"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { textFilterFn } from "@/components/data-tables/topic-subtopic-filters"

type RowWithGroup = {
    questionGroup?: { title?: string | null } | null
}

/**
 * Shared "Question Group" column used by every admin question table
 * (module/assessment MCQ + code questions and their add-pickers).
 *
 * The column is filterable via the shared `TopicSubtopicFilters` toolbar
 * helper, which renders a "Question Group" faceted filter whenever a
 * column with id "questionGroup" is registered. Options are derived from
 * the table's own rows.
 */
export function makeQuestionGroupColumn<TData>(): ColumnDef<TData, unknown> {
    return {
        id: "questionGroup",
        accessorFn: (row) =>
            (((row as RowWithGroup)?.questionGroup?.title ?? "") as unknown),
        header: ({ column }) => (
            <DataTableColumnHeader column={column} name="Question Group" />
        ),
        cell: ({ row }) => {
            // row is the TanStack Row wrapper — read the resolved accessor
            // value (falls back to the original row's group title).
            const title =
                (row.getValue<string>("questionGroup") as string) ||
                (row.original as RowWithGroup)?.questionGroup?.title ||
                ""
            return (
                <div className="flex space-x-2">
                    <span className="max-w-[220px] truncate font-medium">
                        {title ? title : "Not Available"}
                    </span>
                </div>
            )
        },
        filterFn: textFilterFn,
    }
}
