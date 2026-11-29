import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { requireSuperAdminApi } from "@/lib/api-admin-guard";
import {
    buildMcqCsv,
    buildMcqExportFilename,
    toMcqTransferRow,
} from "@/lib/mcq-transfer";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * GET /api/question-groups/[id]/mcq-questions/export?format=json|csv
 *
 * Downloads every MCQ in the group.
 *   - json : versioned, re-importable envelope (options, correct answer,
 *            code snippet + snippet language)
 *   - csv  : flat spreadsheet, one row per MCQ (download only)
 */
export async function GET(req: Request, ctx: RouteContext) {
    const guard = await requireSuperAdminApi();
    if (!guard.ok) return guard.response;

    const { id } = await ctx.params;
    const group = await db.questionGroup.findUnique({
        where: { id },
        include: { mcqQuestions: { orderBy: { title: "asc" } } },
    });
    if (!group) {
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const format = (
        new URL(req.url).searchParams.get("format") ?? "json"
    ).toLowerCase();

    if (format !== "json" && format !== "csv") {
        return NextResponse.json(
            { error: "Unsupported format. Use ?format=json or ?format=csv." },
            { status: 400 }
        );
    }

    const rows = group.mcqQuestions.map((q) => {
        const base = toMcqTransferRow(q as unknown as Record<string, unknown>);
        // Lab metadata travels with the JSON export so re-importing into a
        // lab group keeps company/frequency/acceptance context (questionType
        // itself is re-derived from the destination group on import).
        return {
            ...base,
            questionType: q.questionType ?? "practice",
            company: q.company ?? null,
            frequency: q.frequency ?? null,
            acceptanceRate: q.acceptanceRate ?? null,
        };
    });
    const filename = buildMcqExportFilename(group.title, format);

    if (format === "csv") {
        // BOM prefix so Excel opens the UTF-8 file correctly.
        const body = "\uFEFF" + buildMcqCsv(rows);
        return new Response(body, {
            headers: {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": `attachment; filename="${filename}"`,
                "Cache-Control": "no-store",
            },
        });
    }

    const payload = {
        atomcodeExport: true,
        version: 1,
        exportedAt: new Date().toISOString(),
        kind: "mcq-questions",
        group: { id: group.id, title: group.title },
        count: rows.length,
        questions: rows,
    };

    return new Response(JSON.stringify(payload, null, 2), {
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": "no-store",
        },
    });
}
