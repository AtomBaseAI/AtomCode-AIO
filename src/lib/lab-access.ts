import { auth } from "@/auth";

/**
 * UI-side lock gate for lab management pages. Mirrors the server-side
 * lockedGuardError in actions/lab.ts: locked labs are view-only for every
 * role except the super admin, so management affordances (enroll users,
 * add questions, edit/delete dialogs) are hidden when this returns false.
 *
 * Server actions enforce the same rule independently — this helper only
 * keeps the UI consistent with what the backend will accept.
 */
export async function canManageLab(
    locked?: boolean | null
): Promise<boolean> {
    if (!locked) return true;
    const session = await auth();
    const role = (session?.user as { role?: string } | undefined)?.role;
    return role === "superadmin";
}
