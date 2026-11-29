import * as z from "zod";

/**
 * Group-scoped MCQ questions (admin/questions-groups/[gid]/mcq-questions).
 *
 * MCQQuestion rows are shared with modules/assessments — a question group
 * membership is a soft grouping (questionGroupId) that never touches the
 * module/assessment relations.
 */

export const GroupMcqSchema = z.object({
    title: z.string().min(1, {
        message: "Title is required",
    }),
    /** "easy" | "medium" | "hard" — same options as code questions. */
    difficulty: z.string().optional(),
    description: z.string().min(1, {
        message: "Description is required",
    }),
    Option1: z.string().min(1, {
        message: "Option 1 is required",
    }),
    Option2: z.string().min(1, {
        message: "Option 2 is required",
    }),
    Option3: z.string().min(1, {
        message: "Option 3 is required",
    }),
    Option4: z.string().min(1, {
        message: "Option 4 is required",
    }),
    CorrectOption: z.number().int().min(1).max(4, {
        message: "Correct Option must be between 1 and 4",
    }),
    referenceimg: z.string().optional().nullable(),
    codesnippet: z.string().optional().nullable(),
    iscodesnippet: z.boolean(),
    /** Language of the code snippet (runtime-registry id, e.g. "python"). */
    snippetLang: z.string().optional().nullable(),
    topic: z.string().optional().nullable(),
    subtopic: z.string().optional().nullable(),
    /** Comma-separated topic tags. */
    tags: z.string().optional().nullable(),
    // ── Lab-question metadata (question groups of type "lab") ──────────
    // Filled by the create/edit forms when the owning group is a lab
    // group; the API derives questionType from the group and clears these
    // fields for course groups.
    company: z.string().optional().nullable(),
    frequency: z.string().optional().nullable(),
    acceptanceRate: z.number().min(0).max(100).nullable().optional(),
});

export const GroupMcqUpdateSchema = GroupMcqSchema.extend({
    id: z.string().min(1, {
        message: "MCQ id is required",
    }),
});

/** Row shape used by the group MCQ questions table. */
export type GroupMcqRow = {
    id: string;
    title: string;
    description: string;
    difficulty: string;
    topic: string | null;
    subtopic: string | null;
    Option1: string;
    Option2: string;
    Option3: string;
    Option4: string;
    CorrectOption: number;
    referenceimg: string | null;
    codesnippet: string | null;
    iscodesnippet: boolean;
    snippetLang: string | null;
    tags: string | null;
    groupTitle: string | null;
    /** "practice" | "lab" — derived from the owning group's type. */
    questionType?: string;
    company?: string | null;
    frequency?: string | null;
    acceptanceRate?: number | null;
};
