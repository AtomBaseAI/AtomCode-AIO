"use client"

import * as React from "react"

import { CourseDataTable } from "@/components/course/course-table/c-data-table"
import { getCourseColumns } from "@/components/course/course-table/c-columns"
import type { CourseTableType } from "@/schemas/course-schema"

interface AdminCourseTableProps {
  data: CourseTableType[]
  /**
   * Super-admin-only: true renders the per-row course export dialog.
   * The columns are built client-side because a server page cannot call
   * a factory exported from a "use client" module directly.
   */
  canExport: boolean
  /** Super-admin-only: renders the per-row hide/unhide toggle. */
  canToggleHidden?: boolean
}

/**
 * Client wrapper around CourseDataTable for the admin /admin/courses page.
 * Builds the course columns from the canExport flag (super admin only)
 * before handing them to the shared table component.
 */
export function AdminCourseTable({ data, canExport, canToggleHidden = false }: AdminCourseTableProps) {
  const columns = React.useMemo(
    () => getCourseColumns(canExport, canToggleHidden),
    [canExport, canToggleHidden]
  )
  return <CourseDataTable data={data} columns={columns} />
}

export default AdminCourseTable
