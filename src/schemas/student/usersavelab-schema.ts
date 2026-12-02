import { z } from 'zod';

/**
 * Per-question lab code submission — mirrors UserQuestionDataSchema with
 * `labId` replacing `moduleId` (labs are standalone; no course/module
 * context). The server re-judges the code and never trusts the client
 * score beyond the judge-unavailable fallback.
 */
export const LabQuestionDataSchema = z.object({
    userId: z.string(),
    questionId: z.string(),
    labId: z.string(),
    score: z.number(),
    compiles: z.number(),
    errors: z.number(),
    submissiontype: z.string(),
    tabswitches: z.number(),
    status: z.string(),
    usercode: z.string().optional(),
    duration: z.string().optional(),
    testcase1status: z.string(),
    testcase2status: z.string(),
    testcase3status: z.string(),
});

/**
 * Lab MCQ section submission — one call per sitting carries every answer
 * (rows are written per question into UserLabMcqData, MCQs score 1 point
 * each; unanswered questions store a 0). Unanswered answers may arrive as
 * null userOption.
 */
export const LabMcqSubmissionSchema = z.object({
    labId: z.string(),
    duration: z.string(),
    answers: z
        .array(
            z.object({
                mcqId: z.string(),
                userOption: z.number().nullable(),
            })
        )
        .min(1),
});
