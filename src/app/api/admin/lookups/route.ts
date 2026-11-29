// Admin-managed lookup lists (batches & departments).
// POST adds an entry, DELETE smart-deletes it. Mutations invalidate
// the client-side lookup cache so forms/filters pick up changes immediately.
//
// DELETE is a destructive, platform-wide operation (it unassigns every
// student/staff carrying the value), so it is double-guarded:
//   1. caller must be the SUPER ADMIN (regular admins get 403), and
//   2. the 4-digit super admin PIN (auth code) must be supplied and matches
//      the value rotated from the settings Security tab — verified
//      server-side, so direct API calls cannot bypass it.

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { addLookup, deleteLookup, type LookupType } from "@/lib/lookup";
import { getSuperAdminAuthCode } from "@/lib/superadmin-settings";
import { revalidatePath } from "next/cache";

async function guard() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  // Super admin has every admin capability (settings incl. lookups).
  return Boolean(session?.user && (role === "admin" || role === "superadmin"));
}

const isType = (v: unknown): v is LookupType =>
  v === "batch" || v === "department";

export async function POST(req: NextRequest) {
  if (!(await guard())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { type?: string; label?: string };
    if (!isType(body.type) || typeof body.label !== "string") {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const res = await addLookup(body.type, body.label);
    if (res.error) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    revalidatePath("/admin/settings");
    revalidatePath("/superadmin/settings");
    return NextResponse.json({ item: res.item });
  } catch {
    return NextResponse.json({ error: "Something went wrong!" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Deleting a batch/department rewrites user + staff records platform-wide
  // — super admin only, and additionally PIN-gated below.
  if (role !== "superadmin") {
    return NextResponse.json(
      { error: "Only the super admin can delete batches and departments" },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      type?: string;
      id?: string;
      pin?: string;
    };
    if (!isType(body.type) || typeof body.id !== "string" || !body.id) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (body.id.startsWith("default-")) {
      return NextResponse.json(
        { error: "This entry is a built-in fallback and cannot be deleted" },
        { status: 400 }
      );
    }

    // Second factor: the 4-digit super admin PIN (auth code) must match the
    // server-stored value — a stolen admin session alone is not enough.
    const pin = typeof body.pin === "string" ? body.pin.trim() : "";
    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { error: "Enter the 4-digit super admin PIN to confirm" },
        { status: 400 }
      );
    }
    const stored = await getSuperAdminAuthCode();
    if (pin !== stored) {
      return NextResponse.json(
        { error: "Incorrect super admin PIN" },
        { status: 403 }
      );
    }

    const result = await deleteLookup(body.type, body.id);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    revalidatePath("/admin/settings");
    revalidatePath("/superadmin/settings");
    return NextResponse.json({
      success: true,
      unassignedUsers: result.unassignedUsers,
      unassignedStaff: result.unassignedStaff,
    });
  } catch {
    return NextResponse.json({ error: "Something went wrong!" }, { status: 500 });
  }
}
