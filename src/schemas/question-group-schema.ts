import * as z from "zod";

/**
 * Group type — drives the question authoring experience inside the group:
 *   - "course": plain practice bank (questions are practice questions; no
 *     company metadata).
 *   - "lab": interview-prep bank — the group manages a company registry and
 *     every question inside it is a lab question carrying
 *     company / frequency / acceptance-rate metadata.
 */
export const QuestionGroupTypeSchema = z.enum(["course", "lab"]);

export const AddQuestionGroupSchema = z.object({
    title: z.string().min(1, {
        message: "Title is required"
    }).max(120, {
        message: "Title is too long"
    }),
    type: QuestionGroupTypeSchema.default("course")
});

export const UpdateQuestionGroupSchema = z.object({
    id: z.string().min(1, {
        message: "Group id is required"
    }),
    title: z.string().min(1, {
        message: "Title is required"
    }).max(120, {
        message: "Title is too long"
    }),
    type: QuestionGroupTypeSchema.default("course")
});

/** Row shape used by the groups table on /admin/questions-groups. */
export type QuestionGroupRow = {
    id: string;
    title: string;
    /** "course" | "lab" — drives lab metadata on the group's questions. */
    type: string;
    createdAt: string;
    /** Super-admin-only visibility flag (always false for non-superadmins). */
    hidden: boolean;
    /** Code questions (CodeQuestion) inside the group. */
    questionCount: number;
    /** MCQ questions (MCQQuestion) inside the group. */
    mcqCount: number;
    /** Topics (Topic) inside the group. */
    topicCount: number;
};

/** Slim question shape used inside group pickers / group question tables. */
export type GroupQuestionRow = {
    id: string;
    title: string;
    lang: string;
    difficulty: string;
    maxscore: number;
    topic: string | null;
    subtopic: string | null;
    groupTitle: string | null;
    /** Overall judge verdict: "passed" | "failed" | null (never tested). */
    testStatus: string | null;
    /** Per-case JSON: [sample1, sample2, hidden1, hidden2, hidden3] booleans. */
    testResults: string | null;
    testedAt: string | null;
};
