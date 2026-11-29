import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-admin-guard";
import { CompanyRenameSchema } from "@/schemas/topic-schema";

type RouteContext = { params: Promise<{ id: string }> };

/** Case-insensitive duplicate company check within one group. */
async function companyExists(groupId: string, name: string, excludeId?: string) {
    const normalized = name.trim().toLowerCase();
    const companies = await db.company.findMany({
        where: { groupId },
        select: { id: true, name: true },
    });
    return companies.some(
        (c) =>
            c.id !== excludeId &&
            c.name.trim().toLowerCase() === normalized
    );
}

/**
 * GET /api/question-groups/[id]/companies — the group's company registry
 * (alphabetical). Used by the topics page and the question form company
 * pickers.
 */
export async function GET(_req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const group = await db.questionGroup.findUnique({ where: { id } });
    if (!group) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const companies = await db.company.findMany({
        where: { groupId: id },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
    });

    return NextResponse.json({ companies });
}

/**
 * PUT /api/question-groups/[id]/companies — rename a company.
 * Body: { companyId, name }. Questions (code + mcq) inside this group
 * tagged with the old company name are retagged to the new name so the
 * per-company counts stay correct.
 */
export async function PUT(req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const group = await db.questionGroup.findUnique({ where: { id } });
    if (!group) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = CompanyRenameSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid input" },
            { status: 400 }
        );
    }

    const existing = await db.company.findFirst({
        where: { id: parsed.data.companyId, groupId: id },
    });
    if (!existing) {
        return NextResponse.json(
            { error: "Company not found in this group." },
            { status: 404 }
        );
    }

    const name = parsed.data.name;
    if (
        name.trim().toLowerCase() !== existing.name.trim().toLowerCase() &&
        (await companyExists(id, name, existing.id))
    ) {
        return NextResponse.json(
            { error: `A company named "${name}" already exists.` },
            { status: 409 }
        );
    }

    const updated = await db.company.update({
        where: { id: existing.id },
        data: { name },
    });

    // Retag questions stored under the old name (exact match — registry
    // names are written verbatim onto the questions).
    if (existing.name !== name) {
        await Promise.all([
            db.codeQuestion.updateMany({
                where: { questionGroupId: id, company: existing.name },
                data: { company: name },
            }),
            db.mCQQuestion.updateMany({
                where: { questionGroupId: id, company: existing.name },
                data: { company: name },
            }),
        ]);
    }

    return NextResponse.json({
        success: `Company renamed to "${updated.name}"`,
        company: { id: updated.id, name: updated.name },
    });
}

/**
 * DELETE /api/question-groups/[id]/companies — remove a company from the
 * registry. Body: { companyId }. Questions tagged with it keep existing —
 * their company field is cleared so no dangling references remain.
 */
export async function DELETE(req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const group = await db.questionGroup.findUnique({ where: { id } });
    if (!group) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const companyId = (body as { companyId?: unknown } | null)?.companyId;
    if (typeof companyId !== "string" || companyId.trim() === "") {
        return NextResponse.json(
            { error: "'companyId' is required" },
            { status: 400 }
        );
    }

    const existing = await db.company.findFirst({
        where: { id: companyId, groupId: id },
    });
    if (!existing) {
        return NextResponse.json(
            { error: "Company not found in this group." },
            { status: 404 }
        );
    }

    await db.company.delete({ where: { id: existing.id } });

    await Promise.all([
        db.codeQuestion.updateMany({
            where: { questionGroupId: id, company: existing.name },
            data: { company: null },
        }),
        db.mCQQuestion.updateMany({
            where: { questionGroupId: id, company: existing.name },
            data: { company: null },
        }),
    ]);

    return NextResponse.json({
        success: `Company "${existing.name}" removed`,
    });
}
