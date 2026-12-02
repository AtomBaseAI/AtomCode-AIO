import * as z from "zod"

/**
 * Lab type — controls which sections the lab exposes:
 *   "code"     — code questions only (no MCQ section anywhere in the UI)
 *   "code-mcq" — code + MCQ questions (MCQ icon, page and results columns)
 */
export const LabTypeSchema = z.enum(["code", "code-mcq"], {
    message: "Lab type is required",
})

/** Lab status — inactive labs stay visible to admins but are excluded
 *  from student-facing flows. */
export const LabStatusSchema = z.enum(["active", "inactive"], {
    message: "Status is required",
})

export const AddLabSchema = z.object({
    title: z.string().min(1, {
        message: "Lab title is required",
    }).max(120, {
        message: "Lab title is too long",
    }),
    // ImageKit CDN URL (upload) or any https image URL (paste) — optional.
    logo: z.string().url().optional().or(z.literal("")),
    status: LabStatusSchema.default("active"),
    labType: LabTypeSchema.default("code"),
})

export const UpdateLabSchema = AddLabSchema.extend({
    id: z.string().min(1, {
        message: "Lab id is required",
    }),
})

export const DeleteLabSchema = z.object({
    id: z.string(),
})

/** Row shape behind the Labs cards page (/admin/labs). */
export const LabTableSchema = z.object({
    id: z.string(),
    title: z.string(),
    logo: z.string().nullable(),
    status: z.string(),
    labType: z.string(),
    /** Super-admin-only hide switch — hidden labs are invisible to every
     *  other role (admins, staff, students). */
    hidden: z.boolean(),
    /** Super-admin-only lock switch — locked labs stay visible (with a
     *  Locked badge) but are read-only for every role except super admin. */
    locked: z.boolean(),
    createdAt: z.date(),
    usersCount: z.number(),
    codeQuestionsCount: z.number(),
    mcqQuestionsCount: z.number(),
})

export type LabTableType = z.infer<typeof LabTableSchema>

/** Code-question pool row for the lab "Add Questions" picker — only
 *  questions from LAB-type question groups are surfaced here. */
export const LabQuestionPoolSchema = z.object({
    id: z.string(),
    title: z.string(),
    maxscore: z.number(),
    difficulty: z.string(),
    lang: z.string(),
    topic: z.string().nullable(),
    subtopic: z.string().nullable(),
    questionType: z.string(),
    company: z.string().nullable(),
    frequency: z.string().nullable(),
    acceptanceRate: z.number().nullable(),
    questionGroup: z
        .object({
            title: z.string(),
        })
        .nullable()
        .optional(),
})

export type LabQuestionPoolType = z.infer<typeof LabQuestionPoolSchema>

/** MCQ pool row for the lab "Add MCQs" picker — lab-type groups only. */
export const LabMcqPoolSchema = z.object({
    id: z.string(),
    title: z.string(),
    difficulty: z.string(),
    topic: z.string().nullable(),
    subtopic: z.string().nullable(),
    questionType: z.string(),
    company: z.string().nullable(),
    frequency: z.string().nullable(),
    acceptanceRate: z.number().nullable(),
    questionGroup: z
        .object({
            title: z.string(),
        })
        .nullable()
        .optional(),
})

export type LabMcqPoolType = z.infer<typeof LabMcqPoolSchema>

/** Per-question performance row for the lab performance page. */
export const LabQuestionResultSchema = z.object({
    id: z.string(),
    title: z.string(),
    /** "code" | "mcq" — which table the row came from. */
    kind: z.enum(["code", "mcq"]),
    difficulty: z.string(),
    maxscore: z.number(),
    company: z.string().nullable(),
    frequency: z.string().nullable(),
    acceptanceRate: z.number().nullable(),
    studentsEnrolled: z.number(),
    studentsAttempted: z.number(),
    studentsCompleted: z.number(),
    studentsNotStarted: z.number(),
    averageScore: z.number(),
    successRate: z.number(),
    lid: z.string(),
})

export type LabQuestionResultType = z.infer<typeof LabQuestionResultSchema>

/** Per-student row for the performance drill-down (one question). */
export const LabQuestionStudentSchema = z.object({
    userid: z.string(),
    rollnumber: z.string().nullable(),
    name: z.string().nullable(),
    batch: z.string().nullable(),
    department: z.string().nullable(),
    section: z.string().nullable(),
    status: z.string(),
    score: z.number(),
    maxscore: z.number(),
    errors: z.number(),
    compiles: z.number(),
    time: z.string(),
})

export type LabQuestionStudentType = z.infer<typeof LabQuestionStudentSchema>

/** Result-matrix payload: students × questions for one lab. */
export interface LabMatrixQuestion {
    id: string
    title: string
    /** "code" | "mcq" */
    kind: "code" | "mcq"
    maxscore: number
}

export interface LabMatrixStudent {
    userid: string
    studentname: string | null
    rollnumber: string | null
    batch: string | null
    department: string | null
    section: string | null
    /** questionId → { score, status } for every lab question. */
    questionData: Record<
        string,
        { score: number; status: string } | undefined
    >
    totalScore: number
    solvedCount: number
    completionPercentage: number
}

export interface LabMatrixData {
    labname: string
    totalQuestions: number
    questions: LabMatrixQuestion[]
    data: LabMatrixStudent[]
}
