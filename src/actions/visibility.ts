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
