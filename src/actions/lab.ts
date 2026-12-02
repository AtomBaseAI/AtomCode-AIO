"use server"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { requireAdmin } from "@/lib/action-guards"
import {
    AddLabSchema,
    UpdateLabSchema,
} from "@/schemas/lab-schema"

/**
 * Invalidate every surface that renders this lab's state — in BOTH URL
 * namespaces the UI can be browsed under (admin panel and the /superadmin
 * mirror the super admin is canonicalized to). Without the per-lab paths
 * the client router cache keeps serving the pre-mutation page.
 */
function revalidateLab(labId?: string) {
    revalidatePath("/admin/labs");
    if (labId) {
        revalidatePath(`/admin/labs/${labId}`);
        revalidatePath(`/admin/labs/${labId}/users`);
        revalidatePath(`/admin/labs/${labId}/users/add`);
        revalidatePath(`/admin/labs/${labId}/code-questions`);
        revalidatePath(`/admin/labs/${labId}/code-questions/add`);
        revalidatePath(`/admin/labs/${labId}/mcq-questions`);
        revalidatePath(`/admin/labs/${labId}/mcq-questions/add`);
        revalidatePath(`/admin/labs/${labId}/leaderboard`);
        revalidatePath(`/admin/labs/${labId}/performance`);
        revalidatePath(`/admin/labs/${labId}/result-matrix`);
        revalidatePath(`/superadmin/labs/${labId}`);
        revalidatePath(`/superadmin/labs/${labId}/users`);
        revalidatePath(`/superadmin/labs/${labId}/users/add`);
        revalidatePath(`/superadmin/labs/${labId}/code-questions`);
        revalidatePath(`/superadmin/labs/${labId}/code-questions/add`);
        revalidatePath(`/superadmin/labs/${labId}/mcq-questions`);
        revalidatePath(`/superadmin/labs/${labId}/mcq-questions/add`);
        revalidatePath(`/superadmin/labs/${labId}/leaderboard`);
        revalidatePath(`/superadmin/labs/${labId}/performance`);
        revalidatePath(`/superadmin/labs/${labId}/result-matrix`);
        // Staff mirror (read-only surface) — enrolled lists, question
        // tables and results must refresh after admin mutations too.
        revalidatePath(`/staff/labs/${labId}`);
        revalidatePath(`/staff/labs/${labId}/users`);
        revalidatePath(`/staff/labs/${labId}/code-questions`);
        revalidatePath(`/staff/labs/${labId}/mcq-questions`);
        revalidatePath(`/staff/labs/${labId}/leaderboard`);
        revalidatePath(`/staff/labs/${labId}/performance`);
        revalidatePath(`/staff/labs/${labId}/result-matrix`);
        // Student surface — enrolled lab cards + overview show live
        // question counts and progress.
        revalidatePath(`/student/lab`);
        revalidatePath(`/student/lab/${labId}`);
    }
    revalidatePath("/superadmin/labs");
    revalidatePath("/staff/labs");
}

/**
 * Lock guard — locked labs are read-only for every role except the super
 * admin (that is the point of the lock: the super admin freezes curated
 * lab content while admins/staff keep view access and students keep
 * practicing). Returns an error message when the caller must be blocked,
 * else null. Every lab-mutating action composes this in.
 */
async function lockedGuardError(
    labId: string,
    role?: string
): Promise<string | null> {
    const lab = await db.lab.findUnique({
        where: { id: labId },
        select: { locked: true },
    });
    if (!lab) return "Lab not found.";
    if (lab.locked && role !== "superadmin") {
        return "This lab is locked — only the super admin can modify it.";
    }
    return null;
}

/* ────────────────────────────────────────────────────────────────────────
 * Lab CRUD
 * ──────────────────────────────────────────────────────────────────────── */

export const addlab = async (values: zInferAddLab) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage labs." };
    }

    const validated = AddLabSchema.safeParse(values);
    if (!validated.success) {
        return { error: "Invalid lab data." };
    }

    try {
        await db.lab.create({
            data: {
                title: validated.data.title,
                logo: validated.data.logo || null,
                status: validated.data.status,
                labType: validated.data.labType,
            },
        });
        revalidateLab();
        return { success: "Lab created successfully!" };
    } catch (error) {
        console.error("Error creating lab:", error);
        return { error: "Something went wrong while creating the lab." };
    }
}

export const updatelab = async (values: zInferUpdateLab) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage labs." };
    }

    const validated = UpdateLabSchema.safeParse(values);
    if (!validated.success) {
        return { error: "Invalid lab data." };
    }

    try {
        const existing = await db.lab.findUnique({
            where: { id: validated.data.id },
        });
        if (!existing) {
            return { error: "Lab not found." };
        }
        const role = (session.user as { role?: string }).role;
        if (existing.locked && role !== "superadmin") {
            return {
                error: "This lab is locked — only the super admin can modify it.",
            };
        }

        await db.lab.update({
            where: { id: validated.data.id },
            data: {
                title: validated.data.title,
                logo: validated.data.logo || null,
                status: validated.data.status,
                labType: validated.data.labType,
            },
        });
        revalidateLab(validated.data.id);
        return { success: "Lab updated successfully!" };
    } catch (error) {
        console.error("Error updating lab:", error);
        return { error: "Something went wrong while updating the lab." };
    }
}

/**
 * Deletes a lab inside one transaction: enrollments, lab-scoped attempt
 * data (never shared with course modules) and the lab row itself.
 * Questions stay in their question-group banks — the many-to-many join
 * rows are removed automatically with the lab.
 */
export const deletelab = async (labId: string) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage labs." };
    }

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        await db.$transaction(async (tx) => {
            await tx.userLabMcqData.deleteMany({ where: { labId } });
            await tx.userLabCodeData.deleteMany({ where: { labId } });
            await tx.userLab.deleteMany({ where: { labId } });

            const existing = await tx.lab.findUnique({ where: { id: labId } });
            if (!existing) {
                throw new Error("Lab not found.");
            }
            await tx.lab.delete({ where: { id: labId } });
        });
        revalidateLab(labId);
        return { success: "Lab deleted successfully!" };
    } catch (error) {
        console.error("Error deleting lab:", error);
        return { error: "Something went wrong while deleting the lab." };
    }
}

/* ────────────────────────────────────────────────────────────────────────
 * Enrollment — mirrors the course-student actions
 * ──────────────────────────────────────────────────────────────────────── */

export const addlabusers = async (labId: string, userIds: string[]) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab enrollments." };
    }

    const validIds = (userIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No students selected." };

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        await db.userLab.createMany({
            data: validIds.map((userId) => ({
                userId,
                labId,
                active: true,
            })),
            // Re-assigning an already enrolled student is a no-op
            // (unique (userId, labId)) — repeated Assign clicks stay idempotent.
            skipDuplicates: true,
        });
        revalidateLab(labId);
        return { success: "Students enrolled in the lab successfully!" };
    } catch (error) {
        console.error("Error adding users to lab:", error);
        return { error: "Something went wrong while enrolling students." };
    }
}

/**
 * Removes a student from a lab and wipes their lab-scoped attempt data
 * (never touches course/module practice data — labs are isolated).
 */
export const deletelabuser = async (userId: string, labId: string) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab enrollments." };
    }

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        await db.$transaction(async (tx) => {
            await tx.userLabCodeData.deleteMany({
                where: { userId, labId },
            });
            await tx.userLabMcqData.deleteMany({
                where: { userId, labId },
            });
            const existing = await tx.userLab.findFirst({
                where: { userId, labId },
            });
            if (!existing) {
                throw new Error("Record to delete does not exist.");
            }
            await tx.userLab.delete({ where: { id: existing.id } });
        });
        revalidateLab(labId);
        return { success: "Student unassigned from lab successfully!" };
    } catch (error) {
        console.error("Error deleting user from lab:", error);
        return { error: "Something went wrong while unassigning the student." };
    }
}

export const deletelabusersbulk = async (userIds: string[], labId: string) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab enrollments." };
    }

    const validIds = (userIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No students selected." };

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        const result = await db.$transaction(async (tx) => {
            await tx.userLabCodeData.deleteMany({
                where: { labId, userId: { in: validIds } },
            });
            await tx.userLabMcqData.deleteMany({
                where: { labId, userId: { in: validIds } },
            });
            return tx.userLab.deleteMany({
                where: { labId, userId: { in: validIds } },
            });
        });
        revalidateLab(labId);
        return {
            success: `${result.count} student(s) unassigned from the lab.`,
        };
    } catch (error) {
        console.error("Error bulk deleting users from lab:", error);
        return { error: "Something went wrong while unassigning students." };
    }
}

/* ────────────────────────────────────────────────────────────────────────
 * Code questions — attach / detach (lab-type groups only are pooled)
 * ──────────────────────────────────────────────────────────────────────── */

export const addlabquestions = async (labId: string, questionIds: string[]) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab questions." };
    }

    const validIds = (questionIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No questions selected." };

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        await db.lab.update({
            where: { id: labId },
            data: {
                codeQuestions: {
                    connect: validIds.map((id) => ({ id })),
                },
            },
        });
        revalidateLab(labId);
        return { success: "Questions added to the lab successfully!" };
    } catch (error) {
        console.error("Error adding questions to lab:", error);
        return { error: "Something went wrong while adding questions." };
    }
}

/**
 * Detaches one question from the lab — the question itself stays in its
 * question-group bank and its lab attempt data is removed (scores for a
 * detached question no longer make sense in this lab's results).
 */
export const removelabquestion = async (questionId: string, labId: string) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab questions." };
    }

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: { codeQuestions: { where: { id: questionId }, select: { id: true } } },
        });
        if (!lab || lab.codeQuestions.length === 0) {
            return { error: "Question is not assigned to this lab." };
        }

        await db.$transaction(async (tx) => {
            await tx.userLabCodeData.deleteMany({
                where: { labId, questionId },
            });
            await tx.lab.update({
                where: { id: labId },
                data: { codeQuestions: { disconnect: { id: questionId } } },
            });
        });
        revalidateLab(labId);
        return { success: "Question unassigned from the lab." };
    } catch (error) {
        console.error("Error removing question from lab:", error);
        return { error: "Something went wrong while unassigning the question." };
    }
}

export const removelabquestionsbulk = async (
    questionIds: string[],
    labId: string
) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab questions." };
    }

    const validIds = (questionIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No questions selected." };

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        await db.$transaction(async (tx) => {
            await tx.userLabCodeData.deleteMany({
                where: { labId, questionId: { in: validIds } },
            });
            await tx.lab.update({
                where: { id: labId },
                data: {
                    codeQuestions: {
                        disconnect: validIds.map((id) => ({ id })),
                    },
                },
            });
        });
        revalidateLab(labId);
        return {
            success: `${validIds.length} question(s) unassigned from the lab.`,
        };
    } catch (error) {
        console.error("Error bulk removing questions from lab:", error);
        return { error: "Something went wrong while unassigning questions." };
    }
}

/* ────────────────────────────────────────────────────────────────────────
 * MCQ questions — attach / detach (code-mcq labs only)
 * ──────────────────────────────────────────────────────────────────────── */

export const addlabmcqs = async (labId: string, mcqIds: string[]) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab MCQs." };
    }

    const validIds = (mcqIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No MCQs selected." };

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: { labType: true },
        });
        if (!lab) return { error: "Lab not found." };
        if (lab.labType !== "code-mcq") {
            return { error: "This lab is Code-only — MCQs are disabled." };
        }

        await db.lab.update({
            where: { id: labId },
            data: {
                mcqQuestions: {
                    connect: validIds.map((id) => ({ id })),
                },
            },
        });
        revalidateLab(labId);
        return { success: "MCQs added to the lab successfully!" };
    } catch (error) {
        console.error("Error adding MCQs to lab:", error);
        return { error: "Something went wrong while adding MCQs." };
    }
}

export const removelabmcq = async (mcqId: string, labId: string) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab MCQs." };
    }

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: { mcqQuestions: { where: { id: mcqId }, select: { id: true } } },
        });
        if (!lab || lab.mcqQuestions.length === 0) {
            return { error: "MCQ is not assigned to this lab." };
        }

        await db.$transaction(async (tx) => {
            await tx.userLabMcqData.deleteMany({ where: { labId, mcqId } });
            await tx.lab.update({
                where: { id: labId },
                data: { mcqQuestions: { disconnect: { id: mcqId } } },
            });
        });
        revalidateLab(labId);
        return { success: "MCQ unassigned from the lab." };
    } catch (error) {
        console.error("Error removing MCQ from lab:", error);
        return { error: "Something went wrong while unassigning the MCQ." };
    }
}

export const removelabmcqsbulk = async (mcqIds: string[], labId: string) => {
    const session = await requireAdmin();
    if (!session) {
        return { error: "Only admins can manage lab MCQs." };
    }

    const validIds = (mcqIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No MCQs selected." };

    const role = (session.user as { role?: string }).role;
    const lockError = await lockedGuardError(labId, role);
    if (lockError) return { error: lockError };

    try {
        await db.$transaction(async (tx) => {
            await tx.userLabMcqData.deleteMany({
                where: { labId, mcqId: { in: validIds } },
            });
            await tx.lab.update({
                where: { id: labId },
                data: {
                    mcqQuestions: {
                        disconnect: validIds.map((id) => ({ id })),
                    },
                },
            });
        });
        revalidateLab(labId);
        return {
            success: `${validIds.length} MCQ(s) unassigned from the lab.`,
        };
    } catch (error) {
        console.error("Error bulk removing MCQs from lab:", error);
        return { error: "Something went wrong while unassigning MCQs." };
    }
}

/* Zod-inferred input types (kept local so the actions file stays
   tree-shakeable without importing server-only schema code paths). */
type zInferAddLab = {
    title: string;
    logo?: string;
    status: "active" | "inactive";
    labType: "code" | "code-mcq";
};
type zInferUpdateLab = zInferAddLab & { id: string };
