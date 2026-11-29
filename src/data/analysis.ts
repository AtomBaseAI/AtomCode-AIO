import { db } from "@/lib/db";
import { formatDuration } from "@/lib/utils";

export const getmoduleresults = async (cid: string) => {
    try {
        const modules = await db.module.findMany({
            where: {
                courseId: cid,
            },
            include: {
                userModuleData: {
                    select: {
                        modulestatus: true,
                    },
                }
            }
        });
        const totalStudentsCount = await db.userCourse.count({
            where: { courseId: cid },
        });
        const moduleResults = modules.map(module => {
            const studentsEnrolled = totalStudentsCount
            const studentsCompleted = module.userModuleData.filter(umd => umd.modulestatus === 'submitted').length;
            const studentsInProgress = module.userModuleData.filter(umd => umd.modulestatus === 'started').length;
            const studentsRetake = module.userModuleData.filter(umd => umd.modulestatus === 'retake').length;
            const studentsNotStarted = totalStudentsCount - module.userModuleData.length
            let courseId: string = cid
            return {
                id: module.id,
                title: module.title,
                moduledate: module.moduledate,
                studentsEnrolled,
                studentsCompleted,
                studentsInProgress,
                studentsNotStarted,
                studentsRetake,
                courseId
            };
        });

        return moduleResults;
    } catch (error) {
        console.error("Error fetching module results:", error);
        return [];
    }
};

export const getStudentsDataByCourseIdByModule = async (courseId: string, moduleId: string) => {
    try {
        const students = await db.userCourse.findMany({
            where: { courseId },
            include: {
                user: {
                    select: {
                        rollnumber: true,
                        name: true,
                        department: true,
                        batch: true,
                        section: true,
                        userModuleData: {
                            where: {
                                courseId,
                                moduleId,
                            },
                            select: {
                                modulestatus: true,
                                totalmcqscore: true,
                                usermcqscore: true,
                                totalquestionscore: true,
                                userquestionscore: true,
                                mcqtime: true,
                                questiontime: true,
                                mcqstatus: true,
                                questionstatus: true,
                            },
                        },
                    },
                },
            },
        });

        const result = students.map((student) => {
            const userModuleData = student.user.userModuleData?.[0] || {};
            // console.log(userModuleData);

            return {
                userid: student.userId,
                rollnumber: student.user.rollnumber,
                name: student.user.name,
                batch: student.user.batch,
                department: student.user.department,
                section: student.user.section,
                status: userModuleData?.modulestatus ?? "not started",
                mcqstatus: userModuleData?.mcqstatus ?? "not submitted",
                questionstatus: userModuleData?.questionstatus ?? "not submitted",
                maxScore: (userModuleData.totalquestionscore ?? 0) + (userModuleData.totalmcqscore ?? 0),
                maxmcqscore: userModuleData?.totalmcqscore ?? 0,
                maxcodescore: userModuleData?.totalquestionscore ?? 0,
                mcqScore: userModuleData?.usermcqscore ?? 0,
                codeScore: userModuleData?.userquestionscore ?? 0,
                totalScore: (userModuleData.userquestionscore ?? 0) + (userModuleData.usermcqscore ?? 0),
                time: (userModuleData.mcqtime ?? 0) + (userModuleData.questiontime ?? 0),
                cid: courseId,
                mid: moduleId,
            };
        });

        return result;
    } catch (error) {
        console.error("Error fetching students data:", error);
        return [];
    }
};


export const getPerformanceAnalysisInsights = async (courseId: string, moduleId: string, userId: string) => {
    try {
        // All five lookups are independent — run them in parallel
        const [codeQuestionsData, courseModuleData, course, module, student] = await Promise.all([
            db.userCodeQuestionData.findMany({
                where: {
                    userId,
                    moduleId
                },
                include: {
                    codeQuestion: {
                        select: {
                            id: true,
                            title: true,
                            description: true
                        }
                    }
                }
            }),
            db.userModuleData.findFirst({
                where: {
                    userId,
                    moduleId,
                    courseId
                },
                select: {
                    mcqtime: true,
                    mcqstatus: true,
                    usermcqscore: true,
                    totalmcqscore: true,
                    questiontime: true,
                    questionstatus: true,
                    userquestionscore: true,
                    totalquestionscore: true,
                    errors: true,
                    compiles: true,
                    modulemaxscore: true,
                    modulestatus: true
                }
            }),
            db.course.findUnique({
                where: { id: courseId },
                select: { title: true }
            }),
            db.module.findUnique({
                where: { id: moduleId },
                select: { title: true, language: true }
            }),
            db.user.findUnique({
                where: { id: userId },
                select: { name: true, rollnumber: true }
            }),
        ]);

        const codeData = codeQuestionsData.map((data) => ({
            questionid: data.codeQuestion.id,
            questiontitle: data.codeQuestion.title,
            questiondesc: data.codeQuestion.description,
            time: data.duration ? parseInt(data.duration) : 0,
            errors: data.errors,
            compiles: data.compiles,
            score: data.score,
            usercode: data.usercode,
            testcase1data: data.testcase1status,
            testcase2data: data.testcase2status,
            testcase3data: data.testcase3status
        }));

        return {
            name: student?.name,
            rollnumber: student?.rollnumber,
            coursetitle: course?.title,
            moduletitle: module?.title,
            modulelang: module?.language,
            mcqquestionscount: courseModuleData?.totalmcqscore,
            mcqscore: courseModuleData?.usermcqscore,
            mcqtime: courseModuleData?.mcqtime,
            totalcodequestionscount: courseModuleData?.totalquestionscore ? courseModuleData.totalquestionscore / 10 : 0,
            totalcodequestionscore: courseModuleData?.userquestionscore,
            totalcodequestionstime: courseModuleData?.questiontime,
            totalcodequestionserrors: courseModuleData?.errors || 0,
            codedata: codeData,
            status: courseModuleData?.modulestatus
        };
    } catch (error) {
        console.error("Error fetching performance analysis insights:", error);
        return null;
    }
};

// ── Assessment results (per-assessment essentials) ───────────────────────
// Assessments have no child modules, so each of these works on a single
// UserAssessmentData dimension. Times stored in these tables are SECONDS
// (same convention as the module tables).

export interface AssessmentLeaderboardRow {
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
 * Per-assessment leaderboard — ranks every student who attempted the
 * assessment. Sorted by total score desc, then errors asc, then time asc
 * (same tiebreakers as the course leaderboard).
 */
export const assessmentLeaderboardData = async (
    courseId: string,
    assessmentId: string
): Promise<AssessmentLeaderboardRow[] | null> => {
    try {
        const assessmentData = await db.userAssessmentData.findMany({
            where: { assessmentId, courseId },
            select: {
                userId: true,
                usermcqscore: true,
                userquestionscore: true,
                mcqtime: true,
                questiontime: true,
                errors: true,
                compiles: true,
                user: {
                    select: {
                        rollnumber: true,
                        name: true,
                    },
                },
            },
        });

        const aggregates = new Map<
            string,
            {
                userId: string;
                rollnumber: string | null;
                name: string | null;
                totalScore: number;
                mcqScore: number;
                codeScore: number;
                totalTime: number;
                totalErrors: number;
                totalCompiles: number;
            }
        >();

        for (const row of assessmentData) {
            const agg = aggregates.get(row.userId) ?? {
                userId: row.userId,
                rollnumber: row.user.rollnumber,
                name: row.user.name,
                totalScore: 0,
                mcqScore: 0,
                codeScore: 0,
                totalTime: 0,
                totalErrors: 0,
                totalCompiles: 0,
            };
            agg.totalScore += (row.usermcqscore ?? 0) + (row.userquestionscore ?? 0);
            agg.mcqScore += row.usermcqscore ?? 0;
            agg.codeScore += row.userquestionscore ?? 0;
            agg.totalTime += (row.mcqtime ?? 0) + (row.questiontime ?? 0);
            agg.totalErrors += row.errors ?? 0;
            agg.totalCompiles += row.compiles ?? 0;
            aggregates.set(row.userId, agg);
        }

        const leaderboard = Array.from(aggregates.values()).sort((a, b) => {
            if (b.totalScore !== a.totalScore) {
                return b.totalScore - a.totalScore;
            }
            if (a.totalErrors !== b.totalErrors) {
                return a.totalErrors - b.totalErrors;
            }
            return a.totalTime - b.totalTime;
        });

        return leaderboard.map((user, index) => ({
            Rank: index + 1,
            Rollnumber: user.rollnumber,
            StudentName: user.name,
            TotalScore: user.totalScore,
            McqScore: user.mcqScore,
            CodeScore: user.codeScore,
            TotalTime: formatDuration(user.totalTime),
            TotalErrors: user.totalErrors,
            TotalCompiles: user.totalCompiles,
        }));
    } catch (error) {
        console.error("Error fetching assessment leaderboard:", error);
        return null;
    }
};

/**
 * Per-student results for ONE assessment — the assessment equivalent of
 * getStudentsDataByCourseIdByModule. Every enrolled student gets a row,
 * even those who never opened the assessment ("not started").
 */
export const getStudentsDataByCourseIdByAssessment = async (
    courseId: string,
    assessmentId: string
) => {
    try {
        const students = await db.userCourse.findMany({
            where: { courseId },
            include: {
                user: {
                    select: {
                        rollnumber: true,
                        name: true,
                        department: true,
                        batch: true,
                        section: true,
                        UserAssessmentData: {
                            where: { courseId, assessmentId },
                            select: {
                                status: true,
                                totalmcqscore: true,
                                usermcqscore: true,
                                totalquestionscore: true,
                                userquestionscore: true,
                                mcqtime: true,
                                questiontime: true,
                                mcqstatus: true,
                                questionstatus: true,
                                errors: true,
                                compiles: true,
                            },
                        },
                    },
                },
            },
        });

        return students.map((student) => {
            const assessmentData = student.user.UserAssessmentData?.[0] ?? undefined;

            return {
                userid: student.userId,
                rollnumber: student.user.rollnumber,
                name: student.user.name,
                batch: student.user.batch,
                department: student.user.department,
                section: student.user.section,
                status: assessmentData?.status ?? "not started",
                mcqstatus: assessmentData?.mcqstatus ?? "not submitted",
                questionstatus: assessmentData?.questionstatus ?? "not submitted",
                maxScore:
                    (assessmentData?.totalquestionscore ?? 0) +
                    (assessmentData?.totalmcqscore ?? 0),
                maxmcqscore: assessmentData?.totalmcqscore ?? 0,
                maxcodescore: assessmentData?.totalquestionscore ?? 0,
                mcqScore: assessmentData?.usermcqscore ?? 0,
                codeScore: assessmentData?.userquestionscore ?? 0,
                totalScore:
                    (assessmentData?.userquestionscore ?? 0) +
                    (assessmentData?.usermcqscore ?? 0),
                time: (assessmentData?.mcqtime ?? 0) + (assessmentData?.questiontime ?? 0),
                errors: assessmentData?.errors ?? 0,
                compiles: assessmentData?.compiles ?? 0,
                cid: courseId,
                aid: assessmentId,
            };
        });
    } catch (error) {
        console.error("Error fetching assessment student results:", error);
        return [];
    }
};

/**
 * Assessment result matrix — one row per enrolled student for a single
 * assessment, with MCQ/Code section breakdowns, per-code-question data
 * (for the popup charts) and a guarded completion percentage.
 */
export const assessmentCompletionData = async (
    courseId: string,
    assessmentId: string
) => {
    try {
        const [assessment, enrolled, assessmentDataRows, codeRows] = await Promise.all([
            db.assessments.findUnique({
                where: { id: assessmentId },
                select: { title: true },
            }),
            db.userCourse.findMany({
                where: { courseId },
                select: {
                    userId: true,
                    user: {
                        select: {
                            name: true,
                            rollnumber: true,
                            department: true,
                            batch: true,
                            section: true,
                            email: true,
                        },
                    },
                },
            }),
            db.userAssessmentData.findMany({
                where: { courseId, assessmentId },
            }),
            db.userAssessmentCodeData.findMany({
                where: { assessmentId },
                include: {
                    codeQuestion: {
                        select: { id: true, title: true, maxscore: true },
                    },
                },
            }),
        ]);

        if (!assessment) {
            return null;
        }

        // Per-user lookup maps
        const dataByUser = new Map(assessmentDataRows.map((r) => [r.userId, r]));
        const codeByUser = new Map<string, typeof codeRows>();
        for (const row of codeRows) {
            const list = codeByUser.get(row.userId) ?? [];
            list.push(row);
            codeByUser.set(row.userId, list);
        }

        const rows = enrolled.map((enrollment) => {
            const user = enrollment.user;
            const data = dataByUser.get(enrollment.userId);
            const questiondata = (codeByUser.get(enrollment.userId) ?? []).map((row) => ({
                title: row.codeQuestion.title,
                score: row.score ?? 0,
                maxscore: row.codeQuestion.maxscore ?? 0,
                compiles: row.compiles ?? 0,
                errors: row.errors ?? 0,
            }));

            const mcqScore = data?.usermcqscore ?? 0;
            const maxMcqScore = data?.totalmcqscore ?? 0;
            const codeScore = data?.userquestionscore ?? 0;
            const maxCodeScore = data?.totalquestionscore ?? 0;
            const totalScore = mcqScore + codeScore;
            const maxScore = maxMcqScore + maxCodeScore;

            return {
                studentname: user.name ?? "",
                rollnumber: user.rollnumber ?? "",
                department: user.department ?? "",
                batch: user.batch ?? "",
                section: user.section ?? "",
                email: user.email,
                mcqScore,
                maxMcqScore,
                mcqStatus: data?.mcqstatus ?? "not submitted",
                codeScore,
                maxCodeScore,
                codeStatus: data?.questionstatus ?? "not submitted",
                totalScore,
                maxScore,
                // Guard: assessments/modules with no questions have max 0
                completionpercentage:
                    maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
                status: data?.status ?? "not started",
                errors: data?.errors ?? 0,
                compiles: data?.compiles ?? 0,
                time: (data?.mcqtime ?? 0) + (data?.questiontime ?? 0),
                mcqTime: data?.mcqtime ?? 0,
                codeTime: data?.questiontime ?? 0,
                questiondata,
            };
        });

        return {
            assessmentname: assessment.title,
            data: rows,
        };
    } catch (error) {
        console.error("Error fetching assessment completion data:", error);
        return null;
    }
};
