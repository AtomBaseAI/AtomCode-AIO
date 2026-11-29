"use server"

import { db } from "@/lib/db"
import * as z from "zod"
import { revalidatePath } from "next/cache"
import {
    PasswordResetRequestSchema,
    ResolveResetRequestSchema,
} from "@/schemas/student-schema"
import { genSaltSync, hashSync } from "bcrypt-ts"
import { requireAdmin } from "@/lib/action-guards"
import { bumpTokenVersion } from "@/lib/auth-validate"

const RESET_PATHS = ["/admin/students", "/admin/students/resetpasswords"]

function revalidateResetSurfaces() {
    // Both panels share these pages through the /superadmin/* mirror rewrite —
    // revalidating the /admin paths refreshes every surface that renders them.
    for (const path of RESET_PATHS) revalidatePath(path)
}

/**
 * PUBLIC — submitted from the login screen after a failed sign-in.
 *
 * Identity proof: email + rollnumber + batch + department must ALL match one
 * User row. Anything else answers the same generic "incorrect details" error
 * (no enumeration: wrong email vs wrong rollnumber are indistinguishable).
 * Accepted requests are stored as PENDING snapshots for admin review;
 * duplicates are collapsed — a user with a PENDING request gets a friendly
 * "already submitted" answer instead of piling up rows.
 */
export const submitPasswordResetRequest = async (
    values: z.infer<typeof PasswordResetRequestSchema>
) => {
    const validatedFields = PasswordResetRequestSchema.safeParse(values)
    if (!validatedFields.success) {
        return { error: "Incorrect details. Please try again or contact your admin." }
    }
    const { email, rollnumber, batch, department } = validatedFields.data

    const student = await db.user.findFirst({
        where: { email: { equals: email.trim(), mode: "insensitive" } },
        select: {
            id: true,
            rollnumber: true,
            batch: true,
            department: true,
        },
    })

    const matches =
        student &&
        student.rollnumber?.trim() === rollnumber.trim() &&
        student.batch?.trim() === batch.trim() &&
        student.department?.trim() === department.trim()

    if (!student || !matches) {
        return {
            error:
                "Incorrect details. Please verify your information and try again, or contact your admin.",
        }
    }

    const existingPending = await db.passwordResetRequest.findFirst({
        where: { userId: student.id, status: "PENDING" },
        select: { id: true },
    })
    if (existingPending) {
        return {
            success:
                "A password reset request was already submitted. Your admin will review it shortly.",
        }
    }

    await db.passwordResetRequest.create({
        data: {
            userId: student.id,
            email: email.trim(),
            rollnumber: rollnumber.trim(),
            batch: batch.trim(),
            department: department.trim(),
            status: "PENDING",
        },
    })

    revalidateResetSurfaces()

    return {
        success:
            "Request sent to the admin & super admin. Once approved your password will be reset — you can then sign in with it.",
    }
}

/**
 * Admin/Super-admin: resolve a reset request by resetting the student's
 * password — custom (min 6 chars) or default (the student's rollnumber) —
 * and marking the request RESOLVED. Sessions are revoked either way.
 */
export const resolvePasswordResetRequest = async (
    values: z.infer<typeof ResolveResetRequestSchema>
) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can resolve reset requests." };

    const validatedFields = ResolveResetRequestSchema.safeParse(values)
    if (!validatedFields.success) {
        return { error: "Invalid reset request." }
    }
    const { id, password } = validatedFields.data;

    const request = await db.passwordResetRequest.findUnique({
        where: { id },
        include: {
            user: { select: { id: true, rollnumber: true } },
        },
    });
    if (!request) return { error: "Reset request not found." };
    if (request.status !== "PENDING") {
        return { error: "This request was already handled." };
    }

    const custom = password?.trim();
    if (custom && custom.length < 6) {
        return { error: "Custom password must be at least 6 characters." };
    }

    let newPassword = custom ?? "";
    let hint = "";
    if (!newPassword) {
        // Default reset — the rollnumber is the password.
        if (!request.user.rollnumber || !request.user.rollnumber.trim()) {
            return {
                error: "This student has no rollnumber on file — enter a custom password instead.",
            };
        }
        newPassword = request.user.rollnumber.trim();
        hint = ` (default: rollnumber ${newPassword})`;
    }

    const salt = genSaltSync(10);
    const hashedPassword = hashSync(newPassword, salt);

    await db.$transaction([
        db.user.update({
            where: { id: request.userId },
            data: { password: hashedPassword },
        }),
        db.passwordResetRequest.update({
            where: { id },
            data: {
                status: "RESOLVED",
                resolvedAt: new Date(),
                resolvedBy: (session.user?.email as string | undefined) ?? "admin",
            },
        }),
    ]);

    // Old sessions (JWT jv frozen at sign-in) must not survive a reset.
    await bumpTokenVersion("user", request.userId);

    revalidateResetSurfaces();

    return {
        success: `Password reset successfully${hint}. Share it with the student now.`,
    };
}

/** Admin/Super-admin: dismiss a reset request without resetting anything. */
export const rejectPasswordResetRequest = async (id: string) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can reject reset requests." };

    if (!id || typeof id !== "string") return { error: "Invalid reset request." };

    const request = await db.passwordResetRequest.findUnique({
        where: { id },
        select: { id: true, status: true },
    });
    if (!request) return { error: "Reset request not found." };
    if (request.status !== "PENDING") {
        return { error: "This request was already handled." };
    }

    await db.passwordResetRequest.update({
        where: { id },
        data: {
            status: "REJECTED",
            resolvedAt: new Date(),
            resolvedBy: (session.user?.email as string | undefined) ?? "admin",
        },
    });

    revalidateResetSurfaces();
    return { success: "Request rejected." };
}

/**
 * Bulk resolve — reset every selected PENDING request to the DEFAULT
 * password (the student's rollnumber). Students without a rollnumber are
 * skipped (a custom password needs a per-row decision).
 */
export const bulkResolvePasswordRequests = async (ids: string[]) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can resolve reset requests." };

    const validIds = (ids ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No requests selected." };

    const requests = await db.passwordResetRequest.findMany({
        where: { id: { in: validIds }, status: "PENDING" },
        include: { user: { select: { id: true, rollnumber: true } } },
    });
    if (requests.length === 0) return { error: "No pending requests selected." };

    const resettable = requests.filter(
        (r) => r.user.rollnumber && r.user.rollnumber.trim()
    );
    const skipped = requests.length - resettable.length;
    if (resettable.length === 0) {
        return {
            error:
                "None of the selected students have a rollnumber on file — reset them individually with a custom password.",
        };
    }

    const salt = genSaltSync(10);
    const now = new Date();
    const resolvedBy = (session.user?.email as string | undefined) ?? "admin";

    await db.$transaction(async (tx) => {
        for (const request of resettable) {
            const hashed = hashSync(request.user.rollnumber!.trim(), salt);
            await tx.user.update({
                where: { id: request.userId },
                data: { password: hashed },
            });
            await tx.passwordResetRequest.update({
                where: { id: request.id },
                data: { status: "RESOLVED", resolvedAt: now, resolvedBy },
            });
        }
    });

    // Revoke the sessions of every reset student.
    for (const request of resettable) {
        await bumpTokenVersion("user", request.userId);
    }

    revalidateResetSurfaces();

    return {
        success: `${resettable.length} password(s) reset to the students' rollnumbers.`,
        skipped,
    };
}

/** Bulk reject — dismiss every selected PENDING request. */
export const bulkRejectPasswordRequests = async (ids: string[]) => {
    const session = await requireAdmin();
    if (!session) return { error: "Only admins can reject reset requests." };

    const validIds = (ids ?? []).filter(
        (id) => typeof id === "string" && id.trim().length > 0
    );
    if (validIds.length === 0) return { error: "No requests selected." };

    const result = await db.passwordResetRequest.updateMany({
        where: { id: { in: validIds }, status: "PENDING" },
        data: {
            status: "REJECTED",
            resolvedAt: new Date(),
            resolvedBy: (session.user?.email as string | undefined) ?? "admin",
        },
    });
    if (result.count === 0) return { error: "No pending requests selected." };

    revalidateResetSurfaces();
    return { success: `${result.count} request(s) rejected.` };
}
