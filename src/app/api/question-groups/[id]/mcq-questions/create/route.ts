import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-admin-guard";
import { GroupMcqSchema } from "@/schemas/group-mcq-schema";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Tolerate form payloads that send CorrectOption as a numeric string
 * (the Create MCQ form always produces a number, but be tolerant).
 */
function normalizeCreateItem(item: unknown): unknown {
    if (!item || typeof item !== "object") return item;
    const obj = { ...(item as Record<string, unknown>) };
    if (
        typeof obj.CorrectOption === "string" &&
        obj.CorrectOption.trim() !== "" &&
        !Number.isNaN(Number(obj.CorrectOption))
    ) {
        obj.CorrectOption = Number(obj.CorrectOption);
    }
    return obj;
}

/**
 * POST /api/question-groups/[id]/mcq-questions/create — create a NEW MCQ
 * directly inside this group.
 * Body: GroupMcqSchema.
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
    const parsed = GroupMcqSchema.safeParse(normalizeCreateItem(body));
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? "Invalid input" },
            { status: 400 }
        );
    }

    // questionType is derived from the group's type — the client cannot
    // choose it. Lab groups require full lab metadata; course groups never
    // carry it (explicitly cleared so stale payloads cannot leak in).
    const questionType = group.type === "lab" ? "lab" : "practice";
    let company: string | null = null;
    let frequency: string | null = null;
    let acceptanceRate: number | null = null;

    if (questionType === "lab") {
        const trimmedCompany = parsed.data.company?.trim() ?? "";
        if (!trimmedCompany) {
            return NextResponse.json(
                { error: "Company is required for lab questions" },
                { status: 400 }
            );
        }
        const trimmedFrequency = parsed.data.frequency?.trim() ?? "";
        if (!trimmedFrequency) {
            return NextResponse.json(
                { error: "Frequency is required for lab questions" },
                { status: 400 }
            );
        }
        if (parsed.data.acceptanceRate == null) {
            return NextResponse.json(
                { error: "Acceptance rate is required for lab questions" },
                { status: 400 }
            );
        }
        company = trimmedCompany;
        frequency = trimmedFrequency;
        acceptanceRate = parsed.data.acceptanceRate;
    }

    // zod strips unknown keys, so only MCQ content fields reach the create;
    // the derived classification fields are applied on top.
    const created = await db.mCQQuestion.create({
        data: {
            ...parsed.data,
            questionGroupId: id,
            questionType,
            company,
            frequency,
            acceptanceRate,
        },
    });

    return NextResponse.json({
        success: `"${parsed.data.title}" created in "${group.title}"`,
        id: created.id,
    });
}
