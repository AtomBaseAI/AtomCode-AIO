"use server";

// AtomCode — super-admin-only visibility toggles for courses & question
// groups. Hiding is a platform-wide content decision, so only the super
// admin may flip these: hidden items disappear from every other role's
// lists, dashboards, pickers and the desktop API.

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/action-guards";

const ToggleHiddenSchema = z.object({
  id: z.string().min(1),
  hidden: z.boolean(),
});

/** Hide or unhide a course (super admin only). */
export const toggleCourseHidden = async (
  values: z.infer<typeof ToggleHiddenSchema>
) => {
  const session = await requireSuperAdmin();
  if (!session) return { error: "Unauthorized" };

  const parsed = ToggleHiddenSchema.safeParse(values);
  if (!parsed.success) return { error: "Invalid request" };

  try {
    const existing = await db.course.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });
    if (!existing) return { error: "Course not found" };

    await db.course.update({
      where: { id: parsed.data.id },
      data: { hidden: parsed.data.hidden },
    });
    revalidatePath("/admin/courses");
    revalidatePath("/student/courses");
    return {
      success: parsed.data.hidden
        ? "Course hidden — visible only to super admin"
        : "Course visible to everyone again",
    };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/** Hide or unhide a question group (super admin only). */
export const toggleQuestionGroupHidden = async (
  values: z.infer<typeof ToggleHiddenSchema>
) => {
  const session = await requireSuperAdmin();
  if (!session) return { error: "Unauthorized" };

  const parsed = ToggleHiddenSchema.safeParse(values);
  if (!parsed.success) return { error: "Invalid request" };

  try {
    const existing = await db.questionGroup.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });
    if (!existing) return { error: "Question group not found" };

    await db.questionGroup.update({
      where: { id: parsed.data.id },
      data: { hidden: parsed.data.hidden },
    });
    revalidatePath("/admin/questions-groups");
    return {
      success: parsed.data.hidden
        ? "Question group hidden — visible only to super admin"
        : "Question group visible to everyone again",
    };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/* ────────────────────────────────────────────────────────────────────────
 * Labs — super-admin-only hide + lock toggles.
 *
 *   hidden → the lab disappears from every role except the super admin
 *            (admin labs grid, staff labs grid, student lab cards, deep
 *            links resolve as "not found" for them).
 *   locked → the lab stays VISIBLE to everyone (with a Locked badge) but
 *            is read-only: edit, delete, enrollments and question
 *            attach/detach are blocked for non-super-admins. Students can
 *            still practice the frozen content.
 * ──────────────────────────────────────────────────────────────────────── */

const ToggleLabStateSchema = z.object({
  id: z.string().min(1),
  value: z.boolean(),
});

/** Lab-scoped cache invalidation for visibility toggles. */
function revalidateLabVisibility(labId: string) {
  revalidatePath("/admin/labs");
  revalidatePath("/staff/labs");
  revalidatePath("/superadmin/labs");
  revalidatePath("/student/lab");
  revalidatePath(`/admin/labs/${labId}`);
  revalidatePath(`/staff/labs/${labId}`);
  revalidatePath(`/superadmin/labs/${labId}`);
  revalidatePath(`/student/lab/${labId}`);
}

/** Hide or unhide a lab (super admin only). */
export const toggleLabHidden = async (
  values: z.infer<typeof ToggleLabStateSchema>
) => {
  const session = await requireSuperAdmin();
  if (!session) return { error: "Unauthorized" };

  const parsed = ToggleLabStateSchema.safeParse(values);
  if (!parsed.success) return { error: "Invalid request" };

  try {
    const existing = await db.lab.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });
    if (!existing) return { error: "Lab not found" };

    await db.lab.update({
      where: { id: parsed.data.id },
      data: { hidden: parsed.data.value },
    });
    revalidateLabVisibility(parsed.data.id);
    return {
      success: parsed.data.value
        ? "Lab hidden — visible only to super admin"
        : "Lab visible to everyone again",
    };
  } catch {
    return { error: "Something went wrong!" };
  }
};

/** Lock or unlock a lab (super admin only). */
export const toggleLabLocked = async (
  values: z.infer<typeof ToggleLabStateSchema>
) => {
  const session = await requireSuperAdmin();
  if (!session) return { error: "Unauthorized" };

  const parsed = ToggleLabStateSchema.safeParse(values);
  if (!parsed.success) return { error: "Invalid request" };

  try {
    const existing = await db.lab.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });
    if (!existing) return { error: "Lab not found" };

    await db.lab.update({
      where: { id: parsed.data.id },
      data: { locked: parsed.data.value },
    });
    revalidateLabVisibility(parsed.data.id);
    return {
      success: parsed.data.value
        ? "Lab locked — read-only for admins and staff"
        : "Lab unlocked — admins can manage it again",
    };
  } catch {
    return { error: "Something went wrong!" };
  }
};
