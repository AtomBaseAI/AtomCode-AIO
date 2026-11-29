import { db } from "@/lib/db";
import { visibilityFilter } from "@/lib/visibility";

export const getAllQuestionGroups = async () => {
    try {
        const groups = await db.questionGroup.findMany({
            // Super-admin-only visibility: hidden groups are filtered out for
            // every role except the super admin (see src/lib/visibility.ts).
            where: { ...(await visibilityFilter()) },
            orderBy: { createdAt: "desc" },
            include: {
                _count: {
                    select: { questions: true, mcqQuestions: true, topics: true }
                }
            }
        })
        return groups
    }
    catch {
        return null
    }
}

export const getQuestionGroupById = async (id: string) => {
    try {
        // Deep-link guard: hidden groups resolve as not-found for every role
        // except the super admin.
        const group = await db.questionGroup.findFirst({
            where: { id, ...(await visibilityFilter()) },
            include: {
                questions: {
                    orderBy: { title: "asc" }
                },
                _count: {
                    select: { questions: true }
                }
            }
        })
        return group
    }
    catch {
        return null
    }
}

export const getQuestionGroupsCount = () => {
    try {
        const count = db.questionGroup.count()
        return count
    }
    catch {
        return null
    }
}

/**
 * MCQ questions currently inside the given group.
 */
export const getMcqQuestionsForGroup = async (gid: string) => {
    try {
        const mcqs = await db.mCQQuestion.findMany({
            where: { questionGroupId: gid },
            orderBy: { title: "asc" },
            select: {
                id: true,
                title: true,
                description: true,
                difficulty: true,
                topic: true,
                subtopic: true,
                Option1: true,
                Option2: true,
                Option3: true,
                Option4: true,
                CorrectOption: true,
                referenceimg: true,
                codesnippet: true,
                snippetLang: true,
                iscodesnippet: true,
                tags: true,
                questionType: true,
                company: true,
                frequency: true,
                acceptanceRate: true,
                questionGroup: { select: { title: true } },
            },
        })
        return mcqs
    }
    catch {
        return null
    }
}

/**
 * Topics of a question group with their subtopics. Used by the topics page.
 * Ordered alphabetically — the UI promotes the default "general" topic.
 */
export const getTopicsForGroup = async (gid: string) => {
    try {
        const topics = await db.topic.findMany({
            where: { groupId: gid },
            orderBy: { name: "asc" },
            include: { subtopics: { orderBy: { name: "asc" } } },
        })
        return topics
    }
    catch {
        return null
    }
}

/**
 * Topic / sub topic usage rows for every question in a group (code
 * questions AND mcq questions — both store topic & subtopic by name).
 * Each row is tagged with its question kind so the topics page can show
 * code vs mcq counts separately in the topic accordion header and on
 * each sub topic row.
 */
export type TopicQuestionKind = "code" | "mcq"

export interface TopicQuestionCountRow {
    topic: string | null
    subtopic: string | null
    kind: TopicQuestionKind
}

export const getTopicQuestionCounts = async (
    gid: string
): Promise<TopicQuestionCountRow[] | null> => {
    try {
        const [codeQuestions, mcqQuestions] = await Promise.all([
            db.codeQuestion.findMany({
                where: { questionGroupId: gid },
                select: { topic: true, subtopic: true },
            }),
            db.mCQQuestion.findMany({
                where: { questionGroupId: gid },
                select: { topic: true, subtopic: true },
            }),
        ])
        return [
            ...codeQuestions.map((q) => ({
                topic: q.topic,
                subtopic: q.subtopic,
                kind: "code" as const,
            })),
            ...mcqQuestions.map((q) => ({
                topic: q.topic,
                subtopic: q.subtopic,
                kind: "mcq" as const,
            })),
        ]
    }
    catch {
        return null
    }
}

/**
 * Company registry of a question group with per-company question usage
 * counts (code + mcq). Counts are matched case-insensitively against the
 * stored company names on the questions.
 */
export interface CompanyViewRow {
    id: string
    name: string
    codeCount: number
    mcqCount: number
}

export const getCompaniesForGroup = async (
    gid: string
): Promise<CompanyViewRow[] | null> => {
    try {
        const [companies, codeQuestions, mcqQuestions] = await Promise.all([
            db.company.findMany({
                where: { groupId: gid },
                orderBy: { name: "asc" },
            }),
            db.codeQuestion.findMany({
                where: { questionGroupId: gid },
                select: { company: true },
            }),
            db.mCQQuestion.findMany({
                where: { questionGroupId: gid },
                select: { company: true },
            }),
        ])

        const countFor = (rows: { company: string | null }[]) => {
            const map = new Map<string, number>()
            for (const row of rows) {
                const key = (row.company ?? "").trim().toLowerCase()
                if (!key) continue
                map.set(key, (map.get(key) ?? 0) + 1)
            }
            return map
        }

        const codeCounts = countFor(codeQuestions)
        const mcqCounts = countFor(mcqQuestions)

        return companies.map((c) => ({
            id: c.id,
            name: c.name,
            codeCount: codeCounts.get(c.name.trim().toLowerCase()) ?? 0,
            mcqCount: mcqCounts.get(c.name.trim().toLowerCase()) ?? 0,
        }))
    }
    catch {
        return null
    }
}
