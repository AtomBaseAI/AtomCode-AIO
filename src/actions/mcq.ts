"use server";

import Papa from "papaparse";
import { db } from "@/lib/db";
import * as z from "zod";
import { revalidatePath } from "next/cache";
import { AddMCQSchema, BulkImportMCQSchema, DeleteMCQSchema, MCQUpdateSchema } from "@/schemas/mcq-schema";
import { requireAdmin } from "@/lib/action-guards";
import { recalcAssessmentMaxScore } from "@/lib/maxscore";

/** "Easy"/"HARD"/unknown → "easy" | "medium" | "hard" (default "easy"). */
function normalizeDifficulty(raw: unknown): string {
    const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    return value === "medium" || value === "hard" ? value : "easy";
}

export const addMCQ = async (
    values: z.infer<typeof AddMCQSchema>,
    mcqtype: string
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can add MCQs." };

    const parsedData = {
        title: values.title,
        description: values.description,
        difficulty: normalizeDifficulty(values.difficulty),
        Option1: values.Option1,
        Option2: values.Option2,
        Option3: values.Option3,
        Option4: values.Option4,
        CorrectOption: values.CorrectOption,
        referenceimg: values.referenceimg,
        codesnippet: values.codesnippet,
        iscodesnippet: values.iscodesnippet,
        topic: values.topic,
        subtopic: values.subtopic,
        // Every MCQ lives in a question-group bank (required by schema).
        questionGroupId: values.questionGroupId,
        tags: values.tags,
    };

    if (mcqtype === "module" && values.moduleId) {
        await db.mCQQuestion.create({
            data: {
                ...parsedData,
                // Many-to-many attach: the MCQ connects to the module via the
                // join relation (the same MCQ may also serve other modules).
                modules: { connect: { id: values.moduleId } },
            },
        });
    } else if (mcqtype === "assessment" && values.assessmentId) {
        await db.mCQQuestion.create({
            data: {
                ...parsedData,
                assessmentsId: values.assessmentId,
            },
        });
    } else {
        throw new Error("Missing moduleId or assessmentsId for the selected type");
    }

    await revalidatePath("/admin/courses");
    return { success: "MCQ Added!" };
};

export const deleteMCQ = async (
    values: z.infer<typeof DeleteMCQSchema>
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can delete MCQs." };

    const mcqId = values.id;
    await db.mCQQuestion.delete({
        where: {
            id: mcqId
        }
    });

    revalidatePath("/admin/courses");
    revalidatePath("/admin/questions-groups", "layout");
    return { success: "MCQ Deleted!" };
}

export const updateMCQ = async (
    values: z.infer<typeof MCQUpdateSchema>
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can update MCQs." };

    // Strip the id from the written data — it is only the where-key.
    // moduleId/assessmentId are routing hints, not writable columns
    // (questions attach to modules via the many-to-many join; assessment
    // attachment lives in assessmentsId and is managed elsewhere).
    const { id: mcqId, moduleId: _moduleId, assessmentId: _assessmentId, ...data } = values;
    await db.mCQQuestion.update({
        where: {
            id: mcqId
        },
        data: {
            ...data,
            // undefined stays undefined (prisma ignores it) — only a
            // provided value is normalized into easy/medium/hard.
            difficulty: values.difficulty
                ? normalizeDifficulty(values.difficulty)
                : undefined,
        }
    });

    revalidatePath("/admin/courses");
    return { success: "MCQ Updated!" };
}

// export const importmcqs = async (csvData: string, mid: string, aid: string, mcqtype: string) => {
//     const parsedData = Papa.parse(csvData, {
//         header: true,
//         skipEmptyLines: true,
//     });
//     const rawData = parsedData.data;

//     const mcqdata = rawData.map((row: any) => ({
//         moduleId: row.moduleId || mid || null,
//         assessmentsId: row.assessmentsId || aid || null,
//         title: row.title?.trim(),
//         description: row.description?.trim(),
//         Option1: row.Option1?.trim(),
//         Option2: row.Option2?.trim(),
//         Option3: row.Option3?.trim(),
//         Option4: row.Option4?.trim(),
//         CorrectOption: parseInt(row.CorrectOption, 10),
//         referenceimg: row.referenceimg || null,
//         codesnippet: row.codesnippet || null,
//         iscodesnippet: row.iscodesnippet === "true",
//         topic: row.topic?.trim() || null,
//         subtopic: row.subtopic?.trim() || null,
//     }));

//     const validationResult = BulkImportMCQSchema.safeParse(mcqdata);
//     if (!validationResult.success) {
//         console.error("Validation Errors:", validationResult.error.issues);
//         return { error: "Invalid data in the CSV file", issues: validationResult.error.issues };
//     }

//     const mcqs = validationResult.data;

//     try {
//         await db.mCQQuestion.createMany({
//             data: mcqs,
//         });
//         revalidatePath("/admin/courses");
//         return { success: "All MCQs imported successfully!" };
//     } catch (error) {
//         console.error("Database Error:", error);
//         return { error: "Failed to import MCQs due to a database error" };
//     }
// };
export const importmcqs = async (
    csvData: string,
    mid: string,
    aid: string,
    mcqtype: string,
    questionGroupId?: string
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can import MCQs." };

    if (!questionGroupId) {
        return { error: "Select the question group the imported MCQs belong to" };
    }

    // Target validation BEFORE any parsing — the question group and the
    // target module/assessment must exist and match the selected type, so
    // a forged mid/aid pair can never attach rows to the wrong parent.
    if (mcqtype !== "module" && mcqtype !== "assessment") {
        return { error: "Invalid MCQ type — must be 'module' or 'assessment'." };
    }
    const [group, targetModule, targetAssessment] = await Promise.all([
        db.questionGroup.findUnique({
            where: { id: questionGroupId },
            select: { id: true },
        }),
        mcqtype === "module"
            ? db.module.findUnique({ where: { id: mid }, select: { id: true } })
            : Promise.resolve(null),
        mcqtype === "assessment"
            ? db.assessments.findUnique({ where: { id: aid }, select: { id: true } })
            : Promise.resolve(null),
    ]);
    if (!group) {
        return { error: "The selected question group does not exist." };
    }
    if (mcqtype === "module" && !targetModule) {
        return { error: "The target module for this import does not exist." };
    }
    if (mcqtype === "assessment" && !targetAssessment) {
        return { error: "The target assessment for this import does not exist." };
    }

    const parsedData = Papa.parse(csvData, {
        header: true,
        skipEmptyLines: true,
    });
    const rawData = parsedData.data;

    if (rawData.length === 0) {
        return { error: "The CSV file contains no MCQ rows." };
    }
    // Hard cap: one import may never create more than 1000 MCQs.
    if (rawData.length > 1000) {
        return {
            error: `CSV too large — import is limited to 1000 MCQs per batch (got ${rawData.length}).`,
        };
    }

    const mcqdata = rawData.map((row: any) => ({
        title: row.title?.trim(),
        description: row.description?.trim(),
        difficulty: normalizeDifficulty(row.difficulty),
        Option1: row.Option1?.trim(),
        Option2: row.Option2?.trim(),
        Option3: row.Option3?.trim(),
        Option4: row.Option4?.trim(),
        CorrectOption: parseInt(row.CorrectOption, 10),
        referenceimg: row.referenceimg || null,
        codesnippet: row.codesnippet || null,
        iscodesnippet: row.iscodesnippet === "true",
        topic: row.topic?.trim() || null,
        subtopic: row.subtopic?.trim() || null,
    }));

    const validationResult = BulkImportMCQSchema.safeParse(mcqdata);
    if (!validationResult.success) {
        console.error("Validation Errors:", validationResult.error.issues);
        return {
            error: "Invalid data in the CSV file",
            issues: validationResult.error.issues,
        };
    }

    const mcqs = validationResult.data;

    try {
        // One transaction — a failing row rolls back the whole batch so the
        // question bank never ends up half-imported.
        await db.$transaction(async (tx) => {
            for (const mcq of mcqs) {
                const data: any = {
                    title: mcq.title,
                    description: mcq.description,
                    difficulty: mcq.difficulty,
                    Option1: mcq.Option1,
                    Option2: mcq.Option2,
                    Option3: mcq.Option3,
                    Option4: mcq.Option4,
                    CorrectOption: mcq.CorrectOption,
                    referenceimg: mcq.referenceimg,
                    codesnippet: mcq.codesnippet,
                    iscodesnippet: mcq.iscodesnippet,
                    topic: mcq.topic,
                    subtopic: mcq.subtopic,
                    questionGroupId,
                };

                if (mcqtype === "module") {
                    data.module = { connect: { id: mid } };
                } else if (mcqtype === "assessment") {
                    data.Assessments = { connect: { id: aid} };
                }
                await tx.mCQQuestion.create({ data });
            }
        });

        await revalidatePath("/admin/courses");
        return { success: "All MCQs imported successfully!" };
    } catch (error) {
        console.error("Database Error:", error);
        return { error: "Failed to import MCQs due to a database error" };
    }
};

export const deletemcqbulk = async (ids: string[]) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can delete MCQ questions." };

    const validIds = (ids ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No MCQ questions selected." };

    // MCQs referenced by student attempts cannot be deleted (FK restrict)
    // — delete what we can and report the rest as skipped.
    let deleted = 0;
    let skipped = 0;
    for (const id of validIds) {
        try {
            await db.mCQQuestion.delete({ where: { id } });
            deleted++;
        } catch {
            skipped++;
        }
    }

    await revalidatePath("/admin/courses");

    if (deleted === 0) {
        return {
            error:
                "None of the selected MCQs could be deleted — they are referenced by student attempts.",
        };
    }
    return { success: `${deleted} MCQ(s) deleted.`, skipped: skipped > 0 ? skipped : undefined };
}


/**
 * Attach existing bank MCQs to an assessment. MCQ→assessment is a nullable
 * FK (an MCQ lives in AT MOST one assessment), so only MCQs that are not
 * already assigned to any assessment can be attached; the rest are reported
 * as skipped so the picker can hide them next refresh.
 */
export const addassessmentmcqs = async (
    assessmentId: string,
    mcqIds: string[]
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can manage assessment MCQs." };

    const validIds = (mcqIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No MCQs selected." };

    const assessment = await db.assessments.findUnique({
        where: { id: assessmentId },
        select: { id: true },
    });
    if (!assessment) return { error: "Assessment not found." };

    // An MCQ belongs to at most one assessment — only unassigned MCQs are
    // attachable, and the guarded updateMany keeps that invariant even if
    // a stale client sends already-assigned ids.
    const result = await db.mCQQuestion.updateMany({
        where: {
            id: { in: validIds },
            assessmentsId: null,
        },
        data: { assessmentsId: assessmentId },
    });

    if (result.count === 0) {
        return {
            error:
                "Selected MCQ(s) are already assigned to an assessment. Unassign them first.",
        };
    }

    await recalcAssessmentMaxScore(assessmentId);
    revalidatePath("/admin/courses");

    const skipped = validIds.length - result.count;
    return {
        success: `${result.count} MCQ(s) added to the assessment.`,
        skipped: skipped > 0 ? skipped : undefined,
    };
};

/**
 * Unassign a single MCQ from an assessment — clears the nullable
 * assessmentsId FK; the MCQ itself stays in the question bank.
 */
export const unassignassessmentmcq = async (
    mcqId: string,
    assessmentId: string
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can manage assessment MCQs." };

    const mcq = await db.mCQQuestion.findUnique({
        where: { id: mcqId },
        select: { id: true, assessmentsId: true },
    });
    if (!mcq) return { error: "MCQ not found." };
    if (mcq.assessmentsId !== assessmentId) {
        return { error: "MCQ is not part of this assessment." };
    }

    await db.mCQQuestion.update({
        where: { id: mcqId },
        data: { assessmentsId: null },
    });

    await recalcAssessmentMaxScore(assessmentId);
    revalidatePath("/admin/courses");
    return {
        success: "MCQ unassigned from the assessment. It is still available in the question bank!",
    };
};

/**
 * Bulk-unassign MCQs from an assessment (the MCQs themselves stay in the
 * question bank — mirrors the row-level unassign behaviour).
 */
export const unassignassessmentmcqsbulk = async (
    assessmentId: string,
    mcqIds: string[]
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can manage assessment MCQs." };

    const validIds = (mcqIds ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No MCQs selected." };

    const result = await db.mCQQuestion.updateMany({
        where: {
            id: { in: validIds },
            assessmentsId: assessmentId,
        },
        data: { assessmentsId: null },
    });

    if (result.count === 0) {
        return { error: "Selected MCQs are not part of this assessment." };
    }

    await recalcAssessmentMaxScore(assessmentId);
    revalidatePath("/admin/courses");
    return { success: `${result.count} MCQ(s) unassigned from the assessment.` };
};
