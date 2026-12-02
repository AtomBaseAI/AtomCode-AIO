"use server"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { requireUser } from "@/lib/action-guards"
import { judgeQuestionTests, QuestionJudgeError } from "@/lib/question-judge"
import { recordUserActivitySafe } from "@/lib/activity"

import {
    LabQuestionDataSchema,
    LabMcqSubmissionSchema,
} from "@/schemas/student/usersavelab-schema"
import * as z from "zod"

type LabQuestionInput = z.infer<typeof LabQuestionDataSchema>
type LabMcqInput = z.infer<typeof LabMcqSubmissionSchema>

/** Invalidate the student lab surfaces after a submission. */
function revalidateStudentLab(labId?: string) {
    revalidatePath("/student/lab")
    if (labId) {
        revalidatePath(`/student/lab/${labId}`)
    }
}

/**
 * Lab code submission — upsert on (user, lab, question). Labs are practice
 * surfaces: the latest submission always wins, so students can retake a
 * question to improve their score (unlike one-shot course modules).
 *
 * The code is re-judged server-side against the question's hidden test
 * cases; the client score is only a clamped fallback when the judge
 * itself is unavailable.
 */
export const submitlabquestion = async (values: LabQuestionInput) => {
    const validatedFields = LabQuestionDataSchema.safeParse(values)
    if (!validatedFields.success) {
        return { error: "Invalid Submission" }
    }
    const session = await requireUser();
    if (!session) return { error: "Unauthorized" };

    // The submission always belongs to the signed-in student — a
    // client-supplied userId is never trusted.
    const userId = session.user.id;
    const {
        questionId,
        labId,
        score: clientScore,
        compiles,
        errors,
        submissiontype,
        tabswitches,
        status,
        usercode,
        duration,
    } = validatedFields.data;

    const question = await db.codeQuestion.findUnique({
        where: { id: questionId },
        select: {
            id: true,
            lang: true,
            maxscore: true,
            labs: { select: { id: true } },
        },
    });
    if (!question) {
        return { error: "Question not found." };
    }

    // Attachment gate: the question must belong to THIS lab...
    if (!question.labs.some((l) => l.id === labId)) {
        return { error: "This question is not part of the lab." };
    }

    // ...and the student must be enrolled in it.
    const enrollment = await db.userLab.findFirst({
        where: { userId, labId, active: true },
        select: { id: true },
    });
    if (!enrollment) {
        return { error: "You are not enrolled in this lab." };
    }

    // Server-side grading (same slot semantics as course practice:
    // sample → testcase1, hidden 1..2 → testcase2/3).
    let score = clientScore;
    let testcase1status = validatedFields.data.testcase1status;
    let testcase2status = validatedFields.data.testcase2status;
    let testcase3status = validatedFields.data.testcase3status;

    if (usercode && usercode.trim().length > 0) {
        try {
            const judged = await judgeQuestionTests(questionId, usercode, question.lang, {
                userId,
            });
            score = judged.score;
            testcase1status = judged.results[0]?.pass ? "pass" : "fail";
            testcase2status = judged.results[1]?.pass ? "pass" : "fail";
            testcase3status = judged.results[2]?.pass ? "pass" : "fail";
        } catch (error) {
            if (error instanceof QuestionJudgeError && error.status < 500) {
                // 4xx = bad input (language mismatch / quota / keywords) —
                // reject with the helper's message instead of a fake score.
                return { error: error.message };
            }
            // Judge infrastructure failure (5xx / network) — keep the flow
            // alive with a clamped client score.
            const cap = question.maxscore > 0 ? question.maxscore : 10;
            score = Math.max(0, Math.min(clientScore, cap));
        }
    } else {
        // Nothing to judge → no credit.
        score = 0;
    }

    // Upsert — labs are practice: the latest attempt wins.
    const existing = await db.userLabCodeData.findUnique({
        where: {
            userId_labId_questionId: {
                userId,
                labId,
                questionId,
            },
        },
    })

    if (existing) {
        await db.userLabCodeData.updateMany({
            where: { id: existing.id, userId },
            data: {
                score,
                compiles,
                errors,
                tabswitches,
                status,
                usercode,
                duration,
                testcase1status,
                testcase2status,
                testcase3status,
            }
        })
        revalidateStudentLab(labId);
        recordUserActivitySafe(userId);
        return { success: "Code Submitted !" }
    }

    await db.userLabCodeData.create({
        data: {
            userId,
            labId,
            questionId,
            score,
            compiles,
            errors,
            submissiontype,
            tabswitches,
            status,
            usercode,
            duration,
            testcase1status,
            testcase2status,
            testcase3status,
        }
    })

    revalidateStudentLab(labId);
    recordUserActivitySafe(userId);
    return { success: "Code Submitted !" }
}

/**
 * Lab MCQ section submission — one-shot per lab (mirrors the course module
 * MCQ flow). Every MCQ attached to the lab gets a row: 1 point for the
 * correct option, 0 otherwise; unanswered questions store a 0.
 */
export const submitlabmcqs = async (values: LabMcqInput) => {
    const validatedFields = LabMcqSubmissionSchema.safeParse(values)
    if (!validatedFields.success) {
        return { error: "Invalid Submission" }
    }
    const session = await requireUser();
    if (!session) return { error: "Unauthorized" };

    const userId = session.user.id;
    const { labId, duration, answers } = validatedFields.data;

    const lab = await db.lab.findUnique({
        where: { id: labId },
        select: { id: true, labType: true },
    });
    if (!lab) {
        return { error: "Lab not found." };
    }
    if (lab.labType !== "code-mcq") {
        return { error: "This lab is Code-only — MCQs are disabled." };
    }

    // Enrollment gate.
    const enrollment = await db.userLab.findFirst({
        where: { userId, labId, active: true },
        select: { id: true },
    });
    if (!enrollment) {
        return { error: "You are not enrolled in this lab." };
    }

    // One-shot per lab — a submitted attempt can't be overwritten.
    const existingSubmitted = await db.userLabMcqData.findFirst({
        where: { userId, labId, status: "submitted" },
        select: { id: true },
    });
    if (existingSubmitted) {
        return { error: "MCQ already Submitted !" };
    }

    // Correct answers never leave the server — the lab's own MCQ rows are
    // graded here from the stored CorrectOption values.
    const labMcqs = await db.mCQQuestion.findMany({
        where: { labs: { some: { id: labId } } },
        select: { id: true, CorrectOption: true },
    });
    if (labMcqs.length === 0) {
        return { error: "This lab has no MCQ questions yet." };
    }

    const answerMap = new Map(answers.map((a) => [a.mcqId, a.userOption]));

    const rows = labMcqs.map((mcq) => {
        const userOption = answerMap.get(mcq.id) ?? null;
        const score = userOption !== null && userOption === mcq.CorrectOption ? 1 : 0;
        return {
            userId,
            labId,
            mcqId: mcq.id,
            score,
            errors: score === 0 ? 1 : 0,
            submissiontype: "usersubmit",
            status: "submitted",
            duration,
        };
    });

    await db.userLabMcqData.createMany({ data: rows });

    const total = rows.reduce((sum, r) => sum + r.score, 0);
    revalidateStudentLab(labId);
    recordUserActivitySafe(userId);
    return { success: `MCQ Submitted ! Score: ${total}/${labMcqs.length}` }
}
