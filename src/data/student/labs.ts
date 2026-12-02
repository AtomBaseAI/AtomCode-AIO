// AtomCode — student-side labs data layer.
//
// Labs are standalone interview-prep containers: a student's access is the
// UserLab enrollment row, and their attempt data lives in the lab-isolated
// UserLabCodeData / UserLabMcqData tables (separate from course flows).
// Inactive labs are excluded from every student surface here.

import { db } from "@/lib/db"

/** Card shape behind /student/lab. */
export interface StudentLabCardData {
    labId: string
    title: string
    logo: string | null
    labType: string
    codeQuestionsCount: number
    mcqQuestionsCount: number
    /** 0..100 — submitted questions / total questions (MCQs only count for code-mcq labs). */
    progress: number
    mcqSubmitted: boolean
    /** Super-admin lock — frozen content; still visible and practiceable. */
    locked: boolean
}

/**
 * Enrolled labs for the signed-in student with progress aggregates.
 * Progress = graded questions (code submissions + MCQ rows, MCQ section
 * only for code-mcq labs) over the lab's total question count.
 * Hidden labs are excluded (invisible to every role but super admin);
 * locked labs stay visible — content is frozen but practiceable.
 */
export const getUserLabsWithProgress = async (uid: string): Promise<StudentLabCardData[]> => {
    try {
        const userLabs = await db.userLab.findMany({
            where: {
                userId: uid,
                active: true,
                lab: { status: "active", hidden: false },
            },
            include: {
                lab: {
                    include: {
                        _count: { select: { codeQuestions: true, mcqQuestions: true } },
                    },
                },
            },
        })

        if (userLabs.length === 0) return []

        const labIds = userLabs.map((ul) => ul.labId)

        const [codeSubmissions, mcqSubmissions] = await Promise.all([
            db.userLabCodeData.findMany({
                where: { userId: uid, labId: { in: labIds }, status: "submitted" },
                select: { labId: true, questionId: true },
            }),
            db.userLabMcqData.findMany({
                where: { userId: uid, labId: { in: labIds }, status: "submitted" },
                select: { labId: true },
            }),
        ])

        const codeSubmittedPerLab = new Map<string, Set<string>>()
        for (const row of codeSubmissions) {
            if (!codeSubmittedPerLab.has(row.labId)) {
                codeSubmittedPerLab.set(row.labId, new Set())
            }
            codeSubmittedPerLab.get(row.labId)!.add(row.questionId)
        }
        const mcqSubmittedPerLab = new Map<string, number>()
        for (const row of mcqSubmissions) {
            mcqSubmittedPerLab.set(row.labId, (mcqSubmittedPerLab.get(row.labId) ?? 0) + 1)
        }

        return userLabs.map(({ lab }) => {
            const isMcq = lab.labType === "code-mcq"
            const codeSubmitted = codeSubmittedPerLab.get(lab.id)?.size ?? 0
            const mcqSubmittedCount = mcqSubmittedPerLab.get(lab.id) ?? 0
            const total = lab._count.codeQuestions + (isMcq ? lab._count.mcqQuestions : 0)
            const graded = codeSubmitted + (isMcq ? mcqSubmittedCount : 0)
            const progress = total > 0 ? Math.round((graded / total) * 100) : 0

            return {
                labId: lab.id,
                title: lab.title,
                logo: lab.logo,
                labType: lab.labType,
                codeQuestionsCount: lab._count.codeQuestions,
                mcqQuestionsCount: lab._count.mcqQuestions,
                progress,
                mcqSubmitted: mcqSubmittedCount > 0,
                locked: lab.locked,
            }
        })
    } catch (error) {
        console.error("Error fetching student labs:", error)
        return []
    }
}

/** Overview payload behind /student/lab/[lid]. */
export interface StudentLabDetailData {
    lab: {
        id: string
        title: string
        logo: string | null
        labType: string
        status: string
        locked: boolean
    }
    codeQuestions: Array<{
        id: string
        title: string
        maxscore: number
        difficulty: string
        lang: string
        topic: string | null
        subtopic: string | null
        company: string | null
        status: string | null
        score: number | null
    }>
    mcq: {
        total: number
        submitted: boolean
        score: number
    }
}

/**
 * One lab's overview for the enrolled student: lean question metadata +
 * the student's own attempt status. Returns null when the student is not
 * enrolled (or the lab is inactive/missing) — deep links resolve as
 * "not found" instead of leaking data.
 */
export const getStudentLabDetail = async (labId: string, uid: string): Promise<StudentLabDetailData | null> => {
    try {
        const enrollment = await db.userLab.findFirst({
            where: { userId: uid, labId, active: true },
            select: { id: true },
        })
        if (!enrollment) return null

        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: {
                id: true,
                title: true,
                logo: true,
                labType: true,
                status: true,
                hidden: true,
                locked: true,
            },
        })
        if (!lab || lab.status !== "active" || lab.hidden) return null

        const [codeQuestions, attempts, mcqQuestions, mcqAttempts] = await Promise.all([
            db.codeQuestion.findMany({
                where: { labs: { some: { id: labId } } },
                select: {
                    id: true,
                    title: true,
                    maxscore: true,
                    difficulty: true,
                    lang: true,
                    topic: true,
                    subtopic: true,
                    company: true,
                },
            }),
            db.userLabCodeData.findMany({
                where: { userId: uid, labId },
                select: { questionId: true, status: true, score: true },
            }),
            lab.labType === "code-mcq"
                ? db.mCQQuestion.findMany({
                      where: { labs: { some: { id: labId } } },
                      select: { id: true },
                  })
                : Promise.resolve([] as Array<{ id: string }>),
            lab.labType === "code-mcq"
                ? db.userLabMcqData.findMany({
                      where: { userId: uid, labId },
                      select: { score: true, status: true },
                  })
                : Promise.resolve([] as Array<{ score: number; status: string }>),
        ])

        const attemptMap = new Map(attempts.map((a) => [a.questionId, a]))

        const mcqSubmittedRows = mcqAttempts.filter((a) => a.status === "submitted")

        return {
            lab: {
                id: lab.id,
                title: lab.title,
                logo: lab.logo,
                labType: lab.labType,
                status: lab.status,
                locked: lab.locked,
            },
            codeQuestions: codeQuestions.map((q) => {
                const attempt = attemptMap.get(q.id)
                return {
                    ...q,
                    status: attempt?.status ?? null,
                    score: attempt?.score ?? null,
                }
            }),
            mcq: {
                total: mcqQuestions.length,
                submitted: mcqSubmittedRows.length > 0,
                score: mcqSubmittedRows.reduce((sum, a) => sum + a.score, 0),
            },
        }
    } catch (error) {
        console.error("Error fetching student lab detail:", error)
        return null
    }
}

/**
 * Code-practice session payload for /student/lab/[lid]/code — the full
 * editor shape (mirrors getModuleQuestionsByModuleId) with the student's
 * per-question submission flags. The PAGE strips hidden test inputs /
 * expected outputs / reference solutions before handing the rows to the
 * client, exactly like the course practice flow.
 */
export const getStudentLabCodeQuestions = async (labId: string, uid: string) => {
    try {
        const enrollment = await db.userLab.findFirst({
            where: { userId: uid, labId, active: true },
            select: { id: true },
        })
        if (!enrollment) return null

        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: { id: true, title: true, status: true, labType: true, hidden: true },
        })
        if (!lab || lab.status !== "active" || lab.hidden) return null

        const labWithQuestions = await db.lab.findUnique({
            where: { id: labId },
            include: { codeQuestions: true },
        })
        if (!labWithQuestions) return null

        const attempts = await db.userLabCodeData.findMany({
            where: { userId: uid, labId, status: "submitted" },
            select: { questionId: true, score: true },
        })
        const submittedIds = new Set(attempts.map((a) => a.questionId))

        return {
            lab,
            questions: labWithQuestions.codeQuestions.map((question) => ({
                ...question,
                submissionstatus: submittedIds.has(question.id),
            })),
        }
    } catch (error) {
        console.error("Error fetching student lab code questions:", error)
        return null
    }
}

/** MCQ-session payload behind /student/lab/[lid]/mcq. */
export const getStudentLabMcqs = async (labId: string, uid: string) => {
    try {
        const enrollment = await db.userLab.findFirst({
            where: { userId: uid, labId, active: true },
            select: { id: true },
        })
        if (!enrollment) return null

        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: { id: true, title: true, status: true, labType: true, hidden: true },
        })
        if (!lab || lab.status !== "active" || lab.hidden) return null
        if (lab.labType !== "code-mcq") return { lab, mcqs: [], submitted: false, score: 0 }

        const [mcqs, attempts] = await Promise.all([
            db.mCQQuestion.findMany({
                where: { labs: { some: { id: labId } } },
                select: {
                    id: true,
                    title: true,
                    description: true,
                    topic: true,
                    subtopic: true,
                    Option1: true,
                    Option2: true,
                    Option3: true,
                    Option4: true,
                    CorrectOption: true,
                    referenceimg: true,
                    codesnippet: true,
                    iscodesnippet: true,
                },
            }),
            db.userLabMcqData.findMany({
                where: { userId: uid, labId },
                select: { status: true, score: true },
            }),
        ])

        const submittedRows = attempts.filter((a) => a.status === "submitted")

        return {
            lab,
            mcqs,
            submitted: submittedRows.length > 0,
            score: submittedRows.reduce((sum, a) => sum + a.score, 0),
        }
    } catch (error) {
        console.error("Error fetching student lab MCQs:", error)
        return null
    }
}
