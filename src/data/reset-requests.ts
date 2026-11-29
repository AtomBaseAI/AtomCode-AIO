import { db } from "@/lib/db";

/**
 * Data access for student password-reset requests
 * (Admin/Super-admin → Students → Reset Requests).
 *
 * The table shows every request (PENDING first is handled client-side by
 * the default sort), enriched with the student's live profile fields —
 * name/section come from the User relation; email/rollnumber/batch/department
 * are the snapshot taken at submit time.
 */
export const getAllPasswordResetRequests = () => {
    try {
        return db.passwordResetRequest.findMany({
            orderBy: { createdAt: "desc" },
            include: {
                user: {
                    select: {
                        name: true,
                        section: true,
                        isActive: true,
                    },
                },
            },
        });
    } catch {
        return null;
    }
};

/** Pending requests count — powers the badge on the students page button. */
export const getPendingPasswordResetRequestsCount = () => {
    try {
        return db.passwordResetRequest.count({
            where: { status: "PENDING" },
        });
    } catch {
        return 0;
    }
};
