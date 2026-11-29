import { db } from "@/lib/db";

// Completion-matrix types (consolidated here from the removed
// src/schemas/result-completion-schema.ts — results.ts is their only consumer)
interface ModuleData {
  modulename: string;
  mcqscore: number;
  codescore: number;
  totalscore: number;
  errors: number;
  compiles: number;
  time: number;
  maxscore: number;
}

interface UserAggregate {
  userId: string;
  rollnumber: string | null;
  name: string | null;
  totalModules: number;
  totalScore: number;
  mcqScore: number;
  codeScore: number;
  totalTime: number;
  totalErrors: number;
  totalCompiles: number;
  rank?: number;
}

interface StudentData {
  studentname: string | null;
  rollnumber: string | null;
  department: string | null;
  batch: string | null;
  section: string | null;
  email: string;
  completionpercentage: number;
  moduledata: ModuleData[];
}

interface CourseCompletionData {
  coursename: string;
  totalmodules: number;
  data: StudentData[];
}

const formatTime = (totalSeconds: number) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (minutes > 0 || hours > 0) {
    parts.push(`${minutes}m`);
  }
  parts.push(`${seconds}s`);

  return parts.join(" ");
};

export const leaderboardData = async (courseId: string) => {
  try {
    // Fetch all UserModuleData entries for the given courseId
    const userModuleData = await db.userModuleData.findMany({
      where: { courseId },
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

    if (!userModuleData) {
      return null;
    }

    // Aggregate data for each user
    const userAggregates = userModuleData.reduce<Record<string, UserAggregate>>((acc, data) => {
      if (!acc[data.userId]) {
        acc[data.userId] = {
          userId: data.userId,
          rollnumber: data.user.rollnumber,
          name: data.user.name,
          totalModules: 0,
          totalScore: 0,
          mcqScore: 0,
          codeScore: 0,
          totalTime: 0,
          totalErrors: 0,
          totalCompiles: 0,
        };
      }
      acc[data.userId].totalModules += 1;
      acc[data.userId].totalScore += (data.usermcqscore ?? 0) + (data.userquestionscore ?? 0);
      acc[data.userId].mcqScore += data.usermcqscore ?? 0;
      acc[data.userId].codeScore += data.userquestionscore ?? 0;
      acc[data.userId].totalTime += (data.mcqtime ?? 0) + (data.questiontime ?? 0);
      acc[data.userId].totalErrors += data.errors ?? 0;
      acc[data.userId].totalCompiles += data.compiles ?? 0;

      return acc;
    }, {});

    // Convert object to array and sort
    const leaderboard = Object.values(userAggregates).sort((a, b) => {
      if (b.totalScore !== a.totalScore) {
        return b.totalScore - a.totalScore;
      }
      if (a.totalErrors !== b.totalErrors) {
        return a.totalErrors - b.totalErrors;
      }
      return a.totalTime - b.totalTime;
    });

    // Assign ranks
    leaderboard.forEach((user, index) => {
      user.rank = index + 1;
    });

    return leaderboard.map(user => ({
      Rank: user.rank,
      Rollnumber: user.rollnumber,
      StudentName: user.name,
      TotalModules: user.totalModules,
      TotalScore: user.totalScore,
      McqScore: user.mcqScore,
      CodeScore: user.codeScore,
      TotalTime: formatTime(user.totalTime),
      TotalErrors: user.totalErrors,
      TotalCompiles: user.totalCompiles,
    }));
  } catch (error) {
    console.error(error);
    return null;
  }
};



export const courseCompletionData = async (courseId: string): Promise<CourseCompletionData | null> => {
  try {
    const course = await db.course.findUnique({
      where: { id: courseId },
      select: {
        title: true,
        modules: {
          select: {
            id: true,
            title: true,
            maxscore: true,
          },
        },
      },
    });

    if (!course) {
      return null;
    }

    const userModuleData = await db.userModuleData.findMany({
      where: { courseId },
      select: {
        userId: true,
        moduleId: true,
        usermcqscore: true,
        userquestionscore: true,
        mcqtime: true,
        questiontime: true,
        errors: true,
        compiles: true,
        user: {
          select: {
            name: true,
            rollnumber: true,
            batch: true,
            department: true,
            section: true,
            email: true,
          },
        },
        module: {
          select: {
            title: true,
            maxscore: true,
          },
        },
      },
    });

    if (!userModuleData) {
      return null;
    }

    const totalModulesCount = course.modules.length;

    const userAggregates = userModuleData.reduce<Record<string, StudentData>>((acc, data) => {
      if (!acc[data.userId]) {
        acc[data.userId] = {
          studentname: data.user.name,
          rollnumber: data.user.rollnumber,
          batch: data.user.batch,
          department: data.user.department,
          section: data.user.section,
          email: data.user.email,
          completionpercentage: 0,
          moduledata: course.modules.map(module => ({
            modulename: module.title,
            mcqscore: 0,
            codescore: 0,
            totalscore: 0,
            errors: 0,
            maxscore: module.maxscore,
            compiles: 0,
            time: 0,
          })),
        };
      }

      const moduleIndex = course.modules.findIndex(module => module.id === data.moduleId);
      if (moduleIndex !== -1) {
        acc[data.userId].moduledata[moduleIndex] = {
          modulename: data.module.title,
          mcqscore: data.usermcqscore ?? 0,
          codescore: data.userquestionscore ?? 0,
          totalscore: (data.usermcqscore ?? 0) + (data.userquestionscore ?? 0),
          maxscore: data.module.maxscore,
          errors: data.errors ?? 0,
          compiles: data.compiles ?? 0,
          time: (data.mcqtime ?? 0) + (data.questiontime ?? 0),
        };
      }

      return acc;
    }, {});

    for (const userId in userAggregates) {
      const user = userAggregates[userId];
      const completedModulesCount = user.moduledata.filter(module => module.totalscore > 0).length;
      // Guard courses with zero modules — never divide by zero.
      const completionPercentage = totalModulesCount > 0
        ? (completedModulesCount / totalModulesCount) * 100
        : 0;
      user.completionpercentage = Math.round(completionPercentage);
    }

    const result: CourseCompletionData = {
      coursename: course.title,
      totalmodules: totalModulesCount,
      data: Object.values(userAggregates),
    };

    return result;
  } catch (error) {
    console.error(error);
    return null;
  }
};
// ── Overall leaderboard (all courses + assessments) ─────────────────────

export interface OverallLeaderboardRow {
    Rank: number;
    userId: string;
    Rollnumber: string | null;
    StudentName: string | null;
    Department: string | null;
    Batch: string | null;
    Section: string | null;
    CoursesEnrolled: number;
    CoursesCompleted: number;
    PracticeScore: number;
    AssessmentScore: number;
    CodeSolved: number;
    McqSolved: number;
    TimeSpentSeconds: number;
    TimeSpent: string;
    TotalScore: number;
}

interface OverallUserAggregate {
    userId: string;
    rollnumber: string | null;
    name: string | null;
    department: string | null;
    batch: string | null;
    section: string | null;
    coursesEnrolled: number;
    coursesCompleted: number;
    practiceScore: number;
    assessmentScore: number;
    codeQuestionIds: Set<string>;
    mcqSolved: number;
    timeSpent: number;
}

/**
 * Platform-wide leaderboard across ALL courses and assessments:
 *   - courses enrolled / completed (UserCourse rows, completion >= 100)
 *   - total practice (course/module) score   — Σ UserModuleData scores
 *   - total assessment score                 — Σ submitted UserAssessmentData scores
 *   - code questions solved                  — distinct submitted code questions
 *   - MCQ questions solved                   — Σ MCQ scores (1 point per correct MCQ)
 *
 * Time spent — Σ (mcqtime + questiontime) over practice modules AND
 * submitted assessments (seconds), surfaced in the UI/CSV as "Time Spent".
 *
 * Sorted by total score (practice + assessment) desc, then code solved,
 * then MCQ solved. Used by /admin/leaderboard (mirrored to /superadmin).
 * Department / batch / section come from the User record so the UI can
 * filter students by cohort (search + department + batch + section).
 */
export const overallLeaderboardData = async (): Promise<
    OverallLeaderboardRow[] | null
> => {
    try {
        const [
            users,
            userCourses,
            userModuleData,
            userAssessmentData,
            userCodeData,
            userAssessmentCodeData,
        ] = await Promise.all([
            db.user.findMany({
                select: {
                    id: true,
                    name: true,
                    rollnumber: true,
                    department: true,
                    batch: true,
                    section: true,
                },
            }),
            db.userCourse.findMany({
                select: { userId: true, completionPercentage: true },
            }),
            db.userModuleData.findMany({
                select: {
                    userId: true,
                    usermcqscore: true,
                    userquestionscore: true,
                    mcqtime: true,
                    questiontime: true,
                },
            }),
            db.userAssessmentData.findMany({
                where: { status: "submitted" },
                select: {
                    userId: true,
                    usermcqscore: true,
                    userquestionscore: true,
                    mcqtime: true,
                    questiontime: true,
                },
            }),
            db.userCodeQuestionData.findMany({
                where: { status: "submitted" },
                select: { userId: true, questionId: true },
            }),
            db.userAssessmentCodeData.findMany({
                where: { status: "submitted" },
                select: { userId: true, questionId: true },
            }),
        ]);

        const aggregates = new Map<string, OverallUserAggregate>();
        const ensure = (userId: string): OverallUserAggregate => {
            let agg = aggregates.get(userId);
            if (!agg) {
                const user = users.find((u) => u.id === userId);
                agg = {
                    userId,
                    rollnumber: user?.rollnumber ?? null,
                    name: user?.name ?? null,
                    department: user?.department ?? null,
                    batch: user?.batch ?? null,
                    section: user?.section ?? null,
                    coursesEnrolled: 0,
                    coursesCompleted: 0,
                    practiceScore: 0,
                    assessmentScore: 0,
                    codeQuestionIds: new Set<string>(),
                    mcqSolved: 0,
                    timeSpent: 0,
                };
                aggregates.set(userId, agg);
            }
            return agg;
        };

        // Every student gets a row, even with no activity yet.
        for (const u of users) {
            ensure(u.id);
        }

        for (const uc of userCourses) {
            const agg = ensure(uc.userId);
            agg.coursesEnrolled += 1;
            if (uc.completionPercentage >= 100) {
                agg.coursesCompleted += 1;
            }
        }

        for (const row of userModuleData) {
            const agg = ensure(row.userId);
            const mcq = row.usermcqscore ?? 0;
            const code = row.userquestionscore ?? 0;
            agg.practiceScore += mcq + code;
            // 1 point per MCQ — the score IS the count of correct answers.
            agg.mcqSolved += mcq;
            agg.timeSpent += (row.mcqtime ?? 0) + (row.questiontime ?? 0);
        }

        for (const row of userAssessmentData) {
            const agg = ensure(row.userId);
            const mcq = row.usermcqscore ?? 0;
            const code = row.userquestionscore ?? 0;
            agg.assessmentScore += mcq + code;
            agg.mcqSolved += mcq;
            agg.timeSpent += (row.mcqtime ?? 0) + (row.questiontime ?? 0);
        }

        for (const row of userCodeData) {
            ensure(row.userId).codeQuestionIds.add(row.questionId);
        }
        for (const row of userAssessmentCodeData) {
            ensure(row.userId).codeQuestionIds.add(row.questionId);
        }

        const leaderboard = Array.from(aggregates.values())
            .map((agg) => ({
                Rank: 0,
                userId: agg.userId,
                Rollnumber: agg.rollnumber,
                StudentName: agg.name,
                Department: agg.department,
                Batch: agg.batch,
                Section: agg.section,
                CoursesEnrolled: agg.coursesEnrolled,
                CoursesCompleted: agg.coursesCompleted,
                PracticeScore: agg.practiceScore,
                AssessmentScore: agg.assessmentScore,
                CodeSolved: agg.codeQuestionIds.size,
                McqSolved: agg.mcqSolved,
                TimeSpentSeconds: agg.timeSpent,
                TimeSpent: formatTime(agg.timeSpent),
                TotalScore: agg.practiceScore + agg.assessmentScore,
            }))
            .sort((a, b) => {
                if (b.TotalScore !== a.TotalScore) {
                    return b.TotalScore - a.TotalScore;
                }
                if (b.CodeSolved !== a.CodeSolved) {
                    return b.CodeSolved - a.CodeSolved;
                }
                if (b.McqSolved !== a.McqSolved) {
                    return b.McqSolved - a.McqSolved;
                }
                return (a.Rollnumber ?? "").localeCompare(b.Rollnumber ?? "");
            });

        leaderboard.forEach((row, index) => {
            row.Rank = index + 1;
        });

        return leaderboard;
    } catch (error) {
        console.error("overallLeaderboardData failed:", error);
        return null;
    }
};
