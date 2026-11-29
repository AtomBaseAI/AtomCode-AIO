// AtomCode — super-admin-only visibility for courses & question groups.
//
// The super admin can HIDE a course or question group (Eye/EyeOff toggle in
// the superadmin panel). Hidden items are invisible to every other role —
// admins, staff and students never see them in lists, dashboards, pickers
// or the desktop API; deep-linking to a hidden course by id resolves as
// "not found" for them too. The super admin always sees everything.
//
// The Prisma where-fragment below is the single source of truth for that
// policy — every hidden-sensitive query composes it in.

import { auth } from "@/auth";

/**
 * Prisma `where` fragment implementing the visibility policy.
 * - super admin session → {} (no restriction, hidden rows included)
 * - everyone else       → { hidden: false } (hidden rows filtered out)
 *
 * Usage:  where: { ...(await visibilityFilter()), ...otherFilters }
 */
export async function visibilityFilter(): Promise<{ hidden?: boolean }> {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  return role === "superadmin" ? {} : { hidden: false };
}
