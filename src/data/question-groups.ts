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


