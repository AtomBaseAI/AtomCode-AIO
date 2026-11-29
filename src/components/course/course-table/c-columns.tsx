"use client"

import { ColumnDef } from "@tanstack/react-table"
import { DataTableColumnHeader } from "@/components/data-tables/data-table-column-header"
import { CourseTableType } from "@/schemas/course-schema"
import { formatDate } from '@/lib/utils';
import DeleteCourse from "@/components/course/course-table/c-delete"
import CEdit from "@/components/course/course-table/c-edit"
import { CourseExportDialog } from "@/components/course/course-table/c-export"
import CourseHiddenToggle from "@/components/course/course-table/c-hidden-toggle"
import CModules from "@/components/course/course-table/c-modules"
import CStudents from "@/components/course/course-table/c-students"
import CFeedbacks from "@/components/course/course-table/c-feedbacks";
import CStaffs from "@/components/course/course-table/c-staffs";
import CAssessments from "@/components/course/course-table/c-assessments";

/**
 * Course table columns factory. `canExport` is false for regular admins —
 * course import / export is super-admin-only, so the per-row export
 * button only renders for the super admin role. Same for the hide/unhide
 * toggle: hidden courses are visible only to the super admin.
 */
export const getCourseColumns = (
  canExport: boolean,
  canToggleHidden: boolean
): ColumnDef<CourseTableType>[] => [

  {
    accessorKey: "title",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Course" />
    ),
    cell: ({ row }) => {

      return (
        <div className="flex space-x-2">
          <span className="max-w-[300px] truncate font-medium line-clamp-1">
            {row.getValue("title")}
          </span>
          {canToggleHidden && row.original.hidden && (
            <span className="inline-flex items-center rounded-full border border-amber-500/50 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
              Hidden
            </span>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "startdate",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Start Date" />
    ),
    cell: ({ row }) => {
      const startDate = new Date(row.getValue("startdate"))
      const formattedStartDate = formatDate(startDate);
      return (
        <div className="flex space-x-2">
          <span className="max-w-[80px] truncate font-medium ">
            {formattedStartDate}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "enddate",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="End Date" />
    ),
    cell: ({ row }) => {
      const endDate = new Date(row.getValue("enddate"))
      const formattedEndtDate = formatDate(endDate);
      return (
        <div className="flex space-x-2">
          <span className="max-w-[80px] truncate font-medium ">
            {formattedEndtDate}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "language",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Language" />
    ),
    cell: ({ row }) => {
      const lang: string = row.getValue("language")
      return (
        <div className="flex space-x-2">
          <span className="max-w-[60px] truncate font-medium ">
            {lang.toUpperCase()}
          </span>
        </div>
      )
    },
    // Multi-select faceted filter (toolbar) matches exact values in the array.
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  // Completion Order badge config (matches icon-color language used across the table)
  // daywise=violet · queue=emerald · openflow=orange
  {
    accessorKey: "completionOrder",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Completion Order" />
    ),
    cell: ({ row }) => {
      const config: Record<string, { label: string; className: string }> = {
        daywise: { label: "Daywise", className: "border-violet-500/50 bg-violet-500/10 text-violet-600 dark:text-violet-400" },
        queue: { label: "Queue", className: "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
        openflow: { label: "Open Flow", className: "border-orange-500/50 bg-orange-500/10 text-orange-600 dark:text-orange-400" },
      }
      const value: string = row.getValue("completionOrder")
      const badge = config[value]
      return (
        <div className="flex space-x-2">
          {badge ? (
            <span className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}>
              {badge.label}
            </span>
          ) : (
            <span className="max-w-[80px] truncate font-medium capitalize">{value}</span>
          )}
        </div>
      )
    },
    // Multi-select faceted filter (toolbar) matches exact values in the array.
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  // Modules count column removed — module count is now shown as a badge on the Modules action icon.
  // {
  //   accessorKey: "assessmentscount",
  //   header: ({ column }) => (
  //     <DataTableColumnHeader column={column} name="Assessments" />
  //   ),
  //   cell: ({ row }) => {
  //     return (
  //       <div className="flex space-x-2">
  //         <span className="max-w-[20px] truncate font-medium ">
  //           {row.getValue("assessmentscount")}
  //         </span>
  //       </div>
  //     )
  //   },
  // },
  {
    accessorKey: "id",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} name="Actions" />
    ),
    cell: ({ row }) => {
      const cid: string = row.getValue("id")
      if (!cid) {
        return null
      }

      return (
        <div className="flex items-center w-fit">
          <span className="flex gap-2">
            <CModules cid={cid} count={row.original.modulescount} />
            <CAssessments cid={cid} count={row.original.assessmentscount} />
            <CStudents cid={cid} count={row.original.studentscount} />
            <CStaffs cid={cid} count={row.original.staffscount} />
            <CFeedbacks cid={cid} count={row.original.feedbackscount} />
            {canExport && <CourseExportDialog course={row.original} />}
            {canToggleHidden && (
              <CourseHiddenToggle
                cid={cid}
                title={row.original.title}
                hidden={row.original.hidden}
              />
            )}
            <CEdit course={row.original} />
            <DeleteCourse cid={cid} />
          </span>
        </div>
      )
    },
    enableSorting: false,
    // enableHiding: false,
  },
  // {
  //   id: "actions",
  //   cell: ({ row }) => <div>{row.getValue("id")}</div>,
  //   enableSorting: false,
  //   enableHiding: false,
  // },
]
