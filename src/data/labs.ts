import { db } from "@/lib/db";
import { visibilityFilter } from "@/lib/visibility";
import { formatDuration } from "@/lib/utils";
import type {
    LabMatrixData,
    LabMatrixQuestion,
    LabMatrixStudent,
} from "@/schemas/lab-schema";

/* ────────────────────────────────────────────────────────────────────────
 * Lab CRUD reads
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * All labs with the card counts (users / code questions / MCQ questions).
 * Hidden labs are filtered out for every role except the super admin
 * (same visibility policy as courses / question groups).
 */
export const getLabs = async () => {
    try {
        return await db.lab.findMany({
            where: { ...(await visibilityFilter()) },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                title: true,
                logo: true,
                status: true,
                labType: true,
                hidden: true,
                locked: true,
                createdAt: true,
                _count: {
                    select: {
                        userLabs: true,
                        codeQuestions: true,
                        mcqQuestions: true,
                    },
                },
            },
        });
    } catch (error) {
        console.error("Error fetching labs:", error);
        return [];
    }
};

export const getLabById = async (id: string) => {
    try {
        // _count included for the lab overview pages (admin/staff mirrors);
        // additive for every other consumer. Hidden labs resolve as null
        // for every role except the super admin (deep links 404 for them).
        return await db.lab.findUnique({
            where: { id, ...(await visibilityFilter()) },
            include: {
                _count: {
                    select: { userLabs: true, codeQuestions: true, mcqQuestions: true },
                },
            },
        });
    } catch {
        return null;
    }
};

/** Students enrolled in a lab — safe-field whitelist (never leak hashes). */
export const getLabUsers = async (labId: string) => {
    try {
        const rows = await db.userLab.findMany({
            where: { labId },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        image: true,
                        department: true,
                        section: true,
                        batch: true,
                        rollnumber: true,
                        github: true,
                        linkedin: true,
                        isActive: true,
                    },
                },
            },
            orderBy: { user: { rollnumber: "asc" } },
        });
        return rows.map((row) => row.user);
    } catch (error) {
        console.error("Error fetching lab users:", error);
        return null;
    }
};

/* ────────────────────────────────────────────────────────────────────────
 * Question pools — LAB-type question groups only
 * ──────────────────────────────────────────────────────────────────────── */

/** Code questions already assigned to the lab (managed table). */
export const getLabCodeQuestions = async (labId: string) => {
    try {
        return await db.codeQuestion.findMany({
            where: { labs: { some: { id: labId } } },
            include: { questionGroup: { select: { title: true } } },
            orderBy: { title: "asc" },
        });
    } catch (error) {
        console.error("Error fetching lab code questions:", error);
        return [];
    }
};

/**
 * Code-question pool for the lab "Add Questions" picker:
 * lab-type groups only (course-group banks are intentionally excluded),
 * minus the questions this lab already has.
 */
export const getLabCodeQuestionPool = async (labId: string) => {
    try {
        return await db.codeQuestion.findMany({
            where: {
                questionGroup: { type: "lab", ...(await visibilityFilter()) },
                labs: { none: { id: labId } },
            },
            include: { questionGroup: { select: { title: true } } },
            orderBy: { title: "asc" },
        });
    } catch (error) {
        console.error("Error fetching lab code question pool:", error);
        return [];
    }
};

/** MCQs already assigned to the lab (managed table). */
export const getLabMcqs = async (labId: string) => {
    try {
        return await db.mCQQuestion.findMany({
            where: { labs: { some: { id: labId } } },
            include: { questionGroup: { select: { title: true } } },
            orderBy: { title: "asc" },
        });
    } catch (error) {
        console.error("Error fetching lab MCQs:", error);
        return [];
    }
};

/** MCQ pool for the lab "Add MCQs" picker — lab-type groups only. */
export const getLabMcqPool = async (labId: string) => {
    try {
        return await db.mCQQuestion.findMany({
            where: {
                questionGroup: { type: "lab", ...(await visibilityFilter()) },
                labs: { none: { id: labId } },
            },
            include: { questionGroup: { select: { title: true } } },
            orderBy: { title: "asc" },
        });
    } catch (error) {
        console.error("Error fetching lab MCQ pool:", error);
        return [];
    }
};

/* ────────────────────────────────────────────────────────────────────────
 * Results — leaderboard / performance / result matrix (lab-scoped data)
 * ──────────────────────────────────────────────────────────────────────── */

export interface LabLeaderboardRow {
    Rank: number;
    Rollnumber: string | null;
    StudentName: string | null;
    TotalScore: number;
    McqScore: number;
    CodeScore: number;
    TotalTime: string;
    TotalErrors: number;
    TotalCompiles: number;
}

/**
 * Lab leaderboard — every enrolled student gets a row (zeros when they
 * have not attempted anything yet), ranked by total score desc, then
 * errors asc, then time asc — same tiebreakers as the course leaderboard.
 */
export const labLeaderboardData = async (
    labId: string
): Promise<LabLeaderboardRow[] | null> => {
    try {
        const [enrolled, codeData, mcqData] = await Promise.all([
            db.userLab.findMany({
                where: { labId },
                select: {
                    userId: true,
                    user: { select: { rollnumber: true, name: true } },
                },
            }),
            db.userLabCodeData.findMany({
                where: { labId },
                select: {
                    userId: true,
                    score: true,
                    errors: true,
                    compiles: true,
                    duration: true,
                },
            }),
            db.userLabMcqData.findMany({
                where: { labId },
                select: {
                    userId: true,
                    score: true,
                    errors: true,
                    duration: true,
                },
            }),
        ]);

        const aggregates = new Map<
            string,
            {
                rollnumber: string | null;
                name: string | null;
                codeScore: number;
                mcqScore: number;
                time: number;
                errors: number;
                compiles: number;
            }
        >();

        // Seed every enrolled student so the leaderboard never hides
        // students that simply haven't started yet.
        for (const row of enrolled) {
            aggregates.set(row.userId, {
                rollnumber: row.user.rollnumber,
                name: row.user.name,
                codeScore: 0,
                mcqScore: 0,
                time: 0,
                errors: 0,
                compiles: 0,
            });
        }

        for (const row of codeData) {
            const agg = aggregates.get(row.userId);
            if (!agg) continue;
            agg.codeScore += row.score ?? 0;
            agg.time += Number(row.duration ?? 0) || 0;
            agg.errors += row.errors ?? 0;
            agg.compiles += row.compiles ?? 0;
        }
        for (const row of mcqData) {
            const agg = aggregates.get(row.userId);
            if (!agg) continue;
            agg.mcqScore += row.score ?? 0;
            agg.time += Number(row.duration ?? 0) || 0;
            agg.errors += row.errors ?? 0;
        }

        const leaderboard = Array.from(aggregates.entries())
            .map(([userId, agg]) => ({ userId, ...agg }))
            .sort((a, b) => {
                const totalA = a.codeScore + a.mcqScore;
                const totalB = b.codeScore + b.mcqScore;
                if (totalB !== totalA) return totalB - totalA;
                if (a.errors !== b.errors) return a.errors - b.errors;
                return a.time - b.time;
            });

        return leaderboard.map((row, index) => ({
            Rank: index + 1,
            Rollnumber: row.rollnumber,
            StudentName: row.name,
            TotalScore: row.codeScore + row.mcqScore,
            McqScore: row.mcqScore,
            CodeScore: row.codeScore,
            TotalTime: formatDuration(row.time),
            TotalErrors: row.errors,
            TotalCompiles: row.compiles,
        }));
    } catch (error) {
        console.error("labLeaderboardData failed:", error);
        return null;
    }
};

/**
 * Per-question performance rows for the lab performance page — code and
 * MCQ questions are merged into one table (kind column distinguishes
 * them), mirroring the module-analysis structure of /results.
 */
export const labQuestionResults = async (labId: string) => {
    try {
        const [lab, enrolledCount, codeAttempts, mcqAttempts] =
            await Promise.all([
                db.lab.findUnique({
                    where: { id: labId },
                    select: {
                        codeQuestions: {
                            select: {
                                id: true,
                                title: true,
                                difficulty: true,
                                maxscore: true,
                                company: true,
                                frequency: true,
                                acceptanceRate: true,
                            },
                        },
                        mcqQuestions: {
                            select: {
                                id: true,
                                title: true,
                                difficulty: true,
                                company: true,
                                frequency: true,
                                acceptanceRate: true,
                            },
                        },
                    },
                }),
                db.userLab.count({ where: { labId } }),
                db.userLabCodeData.findMany({
                    where: { labId },
                    select: { questionId: true, status: true, score: true },
                }),
                db.userLabMcqData.findMany({
                    where: { labId },
                    select: { mcqId: true, status: true, score: true },
                }),
            ]);

        if (!lab) return [];

        const buildRow = (
            q: {
                id: string;
                title: string;
                difficulty: string;
                maxscore: number;
                company: string | null;
                frequency: string | null;
                acceptanceRate: number | null;
            },
            kind: "code" | "mcq",
            attempts: { questionId?: string; mcqId?: string; status: string; score: number }[]
        ) => {
            const rows = attempts.filter(
                (a) => (a.questionId ?? a.mcqId) === q.id
            );
            const attempted = rows.length;
            const completed = rows.filter((a) => a.status === "submitted").length;
            const totalScore = rows.reduce((sum, a) => sum + (a.score ?? 0), 0);
            return {
                id: q.id,
                title: q.title,
                kind,
                difficulty: q.difficulty,
                maxscore: q.maxscore,
                company: q.company,
                frequency: q.frequency,
                acceptanceRate: q.acceptanceRate,
                studentsEnrolled: enrolledCount,
                studentsAttempted: attempted,
                studentsCompleted: completed,
                studentsNotStarted: Math.max(enrolledCount - attempted, 0),
                averageScore: attempted > 0 ? Math.round(totalScore / attempted) : 0,
                // Success = score > 0 (partially correct submissions count).
                successRate:
                    attempted > 0
                        ? Math.round(
                              (rows.filter((a) => (a.score ?? 0) > 0).length /
                                  attempted) *
                                  100
                          )
                        : 0,
                lid: labId,
            };
        };

        return [
            // MCQs score 1 point each — MCQQuestion has no maxscore column
            // (same convention as the overall leaderboard).
            ...lab.codeQuestions.map((q) => buildRow(q, "code", codeAttempts)),
            ...lab.mcqQuestions.map((q) =>
                buildRow({ ...q, maxscore: 1 }, "mcq", mcqAttempts)
            ),
        ];
    } catch (error) {
        console.error("labQuestionResults failed:", error);
        return [];
    }
};

/** Per-student results for ONE lab question (performance drill-down). */
export const getLabStudentsByQuestion = async (
    labId: string,
    questionId: string
) => {
    try {
        const lab = await db.lab.findUnique({
            where: { id: labId },
            select: {
                codeQuestions: {
                    where: { id: questionId },
                    select: { id: true, maxscore: true, title: true },
                },
                // MCQs have no maxscore column — 1 point each.
                mcqQuestions: {
                    where: { id: questionId },
                    select: { id: true, title: true },
                },
            },
        });
        if (!lab) return null;

        const isCode = lab.codeQuestions.length > 0;
        const maxscore = isCode ? (lab.codeQuestions[0]?.maxscore ?? 0) : 1;
        const questionTitle =
            (isCode ? lab.codeQuestions[0]?.title : lab.mcqQuestions[0]?.title) ?? "Question";

        const enrolled = await db.userLab.findMany({
            where: { labId },
            select: {
                userId: true,
                user: {
                    select: {
                        rollnumber: true,
                        name: true,
                        batch: true,
                        department: true,
                        section: true,
                        userLabCodeData: {
                            where: { labId, questionId },
                            select: {
                                status: true,
                                score: true,
                                errors: true,
                                compiles: true,
                                duration: true,
                            },
                        },
                        userLabMcqData: {
                            where: { labId, mcqId: questionId },
                            select: {
                                status: true,
                                score: true,
                                errors: true,
                                duration: true,
                            },
                        },
                    },
                },
            },
            orderBy: { user: { rollnumber: "asc" } },
        });

        return {
            isCode,
            maxscore,
            questionTitle,
            students: enrolled.map((row) => {
                // Pick the attempt from the matching table explicitly — the
                // two attempt shapes differ (code rows carry compiles).
                const codeAttempt = row.user.userLabCodeData[0];
                const mcqAttempt = row.user.userLabMcqData[0];
                const attempt = isCode ? codeAttempt : mcqAttempt;
                return {
                    userid: row.userId,
                    rollnumber: row.user.rollnumber,
                    name: row.user.name,
                    batch: row.user.batch,
                    department: row.user.department,
                    section: row.user.section,
                    status: attempt?.status ?? "not started",
                    score: attempt?.score ?? 0,
                    maxscore,
                    errors: (isCode ? codeAttempt?.errors : mcqAttempt?.errors) ?? 0,
                    // Only code attempts track compiles — MCQ attempts have none.
                    compiles: codeAttempt?.compiles ?? 0,
                    time: formatDuration(Number(attempt?.duration ?? 0) || 0),
                };
            }),
        };
    } catch (error) {
        console.error("getLabStudentsByQuestion failed:", error);
        return null;
    }
};

/**
 * Lab result matrix — one row per enrolled student, one data cell per
 * assigned question (code + MCQ merged in lab-question order), plus a
 * guarded completion percentage. Mirrors courseCompletionData's shape.
 */
export const labResultMatrixData = async (
    labId: string
): Promise<LabMatrixData | null> => {
    try {
        const [lab, enrolled, codeData, mcqData] = await Promise.all([
            db.lab.findUnique({
                where: { id: labId },
                select: {
                    title: true,
                    labType: true,
                    codeQuestions: {
                        select: { id: true, title: true, maxscore: true },
                        orderBy: { title: "asc" },
                    },
                    // MCQs score 1 point each — no maxscore column.
                    mcqQuestions: {
                        select: { id: true, title: true },
                        orderBy: { title: "asc" },
                    },
                },
            }),
            db.userLab.findMany({
                where: { labId },
                select: {
                    userId: true,
                    user: {
                        select: {
                            name: true,
                            rollnumber: true,
                            batch: true,
                            department: true,
                            section: true,
                        },
                    },
                },
                orderBy: { user: { rollnumber: "asc" } },
            }),
            db.userLabCodeData.findMany({
                where: { labId },
                select: { userId: true, questionId: true, score: true, status: true },
            }),
            db.userLabMcqData.findMany({
                where: { labId },
                select: { userId: true, mcqId: true, score: true, status: true },
            }),
        ]);

        if (!lab) return null;

        const questions: LabMatrixQuestion[] = [
            ...lab.codeQuestions.map((q) => ({
                id: q.id,
                title: q.title,
                kind: "code" as const,
                maxscore: q.maxscore,
            })),
            ...(lab.labType === "code-mcq"
                ? lab.mcqQuestions.map((q) => ({
                      id: q.id,
                      title: q.title,
                      kind: "mcq" as const,
                      maxscore: 1,
                  }))
                : []),
        ];

        const attemptsByUser = new Map<
            string,
            Record<string, { score: number; status: string } | undefined>
        >();
        for (const row of codeData) {
            const cell = attemptsByUser.get(row.userId) ?? {};
            cell[row.questionId] = { score: row.score ?? 0, status: row.status };
            attemptsByUser.set(row.userId, cell);
        }
        for (const row of mcqData) {
            const cell = attemptsByUser.get(row.userId) ?? {};
            cell[row.mcqId] = { score: row.score ?? 0, status: row.status };
            attemptsByUser.set(row.userId, cell);
        }

        const data: LabMatrixStudent[] = enrolled.map((row) => {
            const cell = attemptsByUser.get(row.userId) ?? {};
            const graded = questions
                .map((q) => cell[q.id]?.score ?? null)
                .filter((score): score is number => score !== null && score > 0);
            const totalScore = graded.reduce((sum, score) => sum + score, 0);
            return {
                userid: row.userId,
                studentname: row.user.name,
                rollnumber: row.user.rollnumber,
                batch: row.user.batch,
                department: row.user.department,
                section: row.user.section,
                questionData: cell,
                totalScore,
                solvedCount: graded.length,
                completionPercentage:
                    questions.length > 0
                        ? Math.round((graded.length / questions.length) * 100)
                        : 0,
            };
        });

        return {
            labname: lab.title,
            totalQuestions: questions.length,
            questions,
            data,
        };
    } catch (error) {
        console.error("labResultMatrixData failed:", error);
        return null;
    }
};
