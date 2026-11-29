import { db } from "@/lib/db";
import { visibilityFilter } from "@/lib/visibility";

interface CourseWithCounts {
    modulescount: number;
    assessmentscount: number;
    studentscount: number;
    staffscount: number;
    feedbackscount: number;
    /** Super-admin-only visibility flag (always false for non-superadmins). */
    hidden: boolean;
}

export const getAllCourses = async (): Promise<CourseWithCounts[]> => {
    try {
        const courses = await db.course.findMany({
            // Super-admin-only visibility: hidden courses are filtered out
            // for every role except the super admin (see src/lib/visibility.ts).
            where: { ...(await visibilityFilter()) },
            select: {
                id: true,
                title: true,
                startdate: true,
                enddate: true,
                language: true,
                courseType: true,
                anyLanguage: true,
                completionOrder: true,
                hidden: true,
                _count: {
                    select: {
                        modules: true,
                        assessments: true,
                        userCourses: true,
                        staffCourses: true,
                        feedbacks: true,
                    },
                },
            },
        });

        const coursesWithCounts: CourseWithCounts[] = courses.map((course) => {
            return {
                ...course,
                modulescount: course._count.modules,
                assessmentscount: course._count.assessments,
                studentscount: course._count.userCourses,
                staffscount: course._count.staffCourses,
                feedbackscount: course._count.feedbacks,
            };
        });

        return coursesWithCounts;
    } catch (error) {
        console.error("Error fetching courses:", error);
        throw error;
    }
};

export const getCourseById = async (id: string) => {
    try {
        // Deep-link guard: hidden courses resolve as not-found for every role
        // except the super admin.
        const course = await db.course.findFirst({
            where: { id, ...(await visibilityFilter()) },
        })
        return course
    }
    catch {
        return null
    }
}

export const getCoursesCount = () => {
    try {
        const ccount = db.course.count()
        return ccount
    }
    catch {
        return null
    }
}