import { db } from "@/lib/db";

/**
 * Derived max-score helpers.
 *
 * Module / Assessment max scores are no longer typed by admins — they are
 * DERIVED from the questions attached to them:
 *   maxscore = (MCQ count × 1) + Σ code-question.maxscore
 *
 * Every attach / detach of a question (single or bulk) recalculates the
 * parent's maxscore, so the value always matches the current question set.
 * The recalc helpers are fault-tolerant: a failure to recompute must never
 * break the enclosing action, so they swallow + log errors.
 */

export const MCQ_SCORE = 1;

/** 1 point per attached MCQ + each code question's own maxscore. */
function computeTotal(
    mcqCount: number,
    codeScores: number[]
): number {
    const codeTotal = codeScores.reduce((sum, s) => sum + (Number.isFinite(s) ? s : 0), 0);
    return mcqCount * MCQ_SCORE + codeTotal;
}

/**
 * Recompute Module.maxscore from its currently attached questions.
 * Safe to call with a non-existent id (no-op).
 */
export async function recalcModuleMaxScore(moduleId: string): Promise<void> {
    try {
        const module_ = await db.module.findUnique({
            where: { id: moduleId },
            select: {
                _count: { select: { mcqQuestions: true } },
                codeQuestions: { select: { maxscore: true } },
            },
        });
        if (!module_) return;

        const maxscore = computeTotal(
            module_._count.mcqQuestions,
            module_.codeQuestions.map((q) => q.maxscore)
        );

        await db.module.update({
            where: { id: moduleId },
            data: { maxscore },
        });
    } catch (error) {
        console.error(`recalcModuleMaxScore(${moduleId}) failed:`, error);
    }
}

/**
 * Recompute Assessments.maxscore from its currently attached questions.
 * Safe to call with a non-existent id (no-op).
 */
export async function recalcAssessmentMaxScore(
    assessmentId: string
): Promise<void> {
    try {
        const assessment = await db.assessments.findUnique({
            where: { id: assessmentId },
            select: {
                _count: { select: { mcqQuestions: true } },
                codeQuestions: { select: { maxscore: true } },
            },
        });
        if (!assessment) return;

        const maxscore = computeTotal(
            assessment._count.mcqQuestions,
            assessment.codeQuestions.map((q) => q.maxscore)
        );

        await db.assessments.update({
            where: { id: assessmentId },
            data: { maxscore },
        });
    } catch (error) {
        console.error(`recalcAssessmentMaxScore(${assessmentId}) failed:`, error);
    }
}

/** Σ code-question.maxscore for a module (server-authoritative section total). */
export async function moduleCodeQuestionsTotal(moduleId: string): Promise<number> {
    const rows = await db.codeQuestion.findMany({
        where: { modules: { some: { id: moduleId } } },
        select: { maxscore: true },
    });
    return rows.reduce((sum, q) => sum + Math.max(q.maxscore, 0), 0);
}

/** Σ code-question.maxscore for an assessment. */
export async function assessmentCodeQuestionsTotal(
    assessmentId: string
): Promise<number> {
    const rows = await db.codeQuestion.findMany({
        where: { assessmentsId: assessmentId },
        select: { maxscore: true },
    });
    return rows.reduce((sum, q) => sum + Math.max(q.maxscore, 0), 0);
}
