import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-admin-guard";
import { UpdateQuestionGroupSchema } from "@/schemas/question-group-schema";

/** Case-insensitive duplicate title check (excluding `excludeId`). */
async function titleExists(title: string, excludeId: string) {
    const normalized = title.trim().toLowerCase();
    const groups = await db.questionGroup.findMany({
        select: { id: true, title: true },
    });
    return groups.some(
        (g) =>
            g.id !== excludeId &&
            g.title.trim().toLowerCase() === normalized
    );
}

type RouteContext = { params: Promise<{ id: string }> };

/**
 * GET /api/question-groups/[id] — a single group with its questions.
 * The payload also carries the group type + company registry so the
 * question edit dialogs can re-derive lab metadata when the author
 * switches the owning group.
 */
export async function GET(_req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const [group, companies] = await Promise.all([
        db.questionGroup.findUnique({
            where: { id },
            include: {
                questions: {
                    orderBy: { title: "asc" },
                    include: { questionGroup: { select: { id: true } } },
                },
            },
        }),
        db.company.findMany({
            where: { groupId: id },
            orderBy: { name: "asc" },
            select: { id: true, name: true },
        }),
    ]);
    if (!group) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }
    return NextResponse.json({ group: { ...group, companies } });
}

/**
 * PATCH /api/question-groups/[id] — update a group's title / type.
 * Body: { title, type: "course" | "lab" }
 */
export async function PATCH(req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const existing = await db.questionGroup.findUnique({ where: { id } });
    if (!existing) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateQuestionGroupSchema.safeParse({ ...(body as object), id });
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid input" },
            { status: 400 }
        );
    }

    const title = parsed.data.title.trim();
    if (!title) {
        return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (await titleExists(title, id)) {
        return NextResponse.json(
            { error: `A group named "${title}" already exists.` },
            { status: 409 }
        );
    }

    const group = await db.questionGroup.update({
        where: { id },
        data: {
            title,
            type: parsed.data.type,
        },
    });

    return NextResponse.json({ group });
}

/**
 * DELETE /api/question-groups/[id] — delete a group. With the required
 * questionGroupId FK + onDelete: Cascade, every code question and MCQ in
 * the group is deleted WITH it — questions can never outlive their group,
 * so no orphans can appear outside the question banks.
 */
export async function DELETE(_req: Request, ctx: RouteContext) {
    const guard = await requireAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const existing = await db.questionGroup.findUnique({
        where: { id },
        include: { _count: { select: { questions: true, mcqQuestions: true } } },
    });
    if (!existing) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    await db.questionGroup.delete({ where: { id } });

    return NextResponse.json({
        success: "Question group deleted (its questions were deleted with it)",
        detachedQuestions: existing._count.questions,
        deletedMcqQuestions: existing._count.mcqQuestions,
    });
}
