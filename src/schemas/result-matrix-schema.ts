import * as z from "zod"

export const ModuleDataSchema = z.object({
    modulename: z.string(),
    mcqscore: z.number(),
    codescore: z.number(),
    totalscore: z.number(),
    maxscore: z.number(),
    errors: z.number(),
    compiles: z.number(),
    time: z.number()
})

export const StudentDataSchema = z.object({
    studentname: z.string(),
    rollnumber: z.string(),
    department: z.string(),
    batch: z.string(),
    section: z.string(),
    email: z.string(),
    completionpercentage: z.number(),
    moduledata: z.array(ModuleDataSchema)
})

export type ResultTableStudentType = z.infer<typeof StudentDataSchema>
export type ResultTableModuleType = z.infer<typeof ModuleDataSchema>

// ── Assessment result matrix ─────────────────────────────────────────────
// One row per student for a SINGLE assessment. Question data powers the
// per-question breakdown charts inside the redesigned performance popup.

export const AssessmentQuestionDataSchema = z.object({
    title: z.string(),
    score: z.number(),
    maxscore: z.number(),
    compiles: z.number(),
    errors: z.number(),
})

export const AssessmentStudentDataSchema = z.object({
    studentname: z.string(),
    rollnumber: z.string(),
    department: z.string(),
    batch: z.string(),
    section: z.string(),
    email: z.string(),
    mcqScore: z.number(),
    maxMcqScore: z.number(),
    mcqStatus: z.string(),
    codeScore: z.number(),
    maxCodeScore: z.number(),
    codeStatus: z.string(),
    totalScore: z.number(),
    maxScore: z.number(),
    completionpercentage: z.number(),
    status: z.string(),
    errors: z.number(),
    compiles: z.number(),
    time: z.number(), // seconds (mcq + code)
    mcqTime: z.number(), // seconds
    codeTime: z.number(), // seconds
    questiondata: z.array(AssessmentQuestionDataSchema),
})

export type ResultTableAssessmentStudentType = z.infer<typeof AssessmentStudentDataSchema>
export type ResultTableAssessmentQuestionType = z.infer<typeof AssessmentQuestionDataSchema>