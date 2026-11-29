import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-admin-guard";
import { CompanyCreateSchema } from "@/schemas/topic-schema";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /api/question-groups/[id]/companies/create — add a company to the
 * group's registry (lab-type groups). Body: { name }. Duplicate
 * (case-insensitive) names are rejected.
 */
export async function POST(req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const group = await db.questionGroup.findUnique({ where: { id } });
    if (!group) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = CompanyCreateSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid input" },
            { status: 400 }
        );
    }

    const name = parsed.data.name;
    const normalized = name.toLowerCase();
    const companies = await db.company.findMany({
        where: { groupId: id },
        select: { name: true },
    });
    if (
        companies.some((c) => c.name.trim().toLowerCase() === normalized)
    ) {
        return NextResponse.json(
            { error: `A company named "${name}" already exists.` },
            { status: 409 }
        );
    }

    const company = await db.company.create({
        data: { name, groupId: id },
    });

    return NextResponse.json(
        {
            success: `Company "${company.name}" created`,
            company: { id: company.id, name: company.name },
        },
        { status: 201 }
    );
}
