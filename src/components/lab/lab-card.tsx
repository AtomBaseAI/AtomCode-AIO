"use client"

import Image from "next/image"
import Link from "next/link"
import React, { useState } from "react"
import {
    Code2,
    DownloadCloud,
    EyeOff,
    FlaskConical,
    Lock,
    PieChart,
    Puzzle,
    Trophy,
    Users,
} from "lucide-react"

import LabFormDialog from "@/components/lab/lab-form-dialog"
import LabDeleteDialog from "@/components/lab/lab-delete-dialog"
import LabHiddenToggle from "@/components/lab/lab-hidden-toggle"
import LabLockToggle from "@/components/lab/lab-lock-toggle"
import type { LabTableType } from "@/schemas/lab-schema"

interface LabCardProps {
    /** e.g. "/admin", "/staff" or "/superadmin" — icon links append `/labs/...`. */
    basePath: string
    lab: LabTableType
    /** Read-only mode (staff): the card renders information only — the
     *  edit/delete dialog buttons are hidden. Icon links stay clickable. */
    readOnly?: boolean
    /** Super-admin mode: renders the hide + lock toggle buttons. Admins
     *  and staff never see these — visibility is a super-admin decision. */
    showToggles?: boolean
}

/**
 * Lab card for /labs — mirrors the student labs panel card language so the
 * square lab images look right everywhere: a gradient header band with the
 * logo as a small rounded square (no banner cropping), title + type
 * subtitle and a status pill, a status-chip / actions strip, then labeled
 * count tiles and result tiles.
 *
 * Rows:
 *   band   : square logo + title + "Interview-prep lab · type" + status pill
 *   strip  : Hidden/Locked chips (left) — hide/lock toggles + edit/delete
 *            icon buttons (right; per role)
 *   counts : Users / Code / MCQ (when applicable) — each links to its
 *            management page
 *   results: Leaderboard / Performance / Result Matrix icon links
 *
 * The card itself is deliberately NOT clickable — only the option icon
 * buttons navigate.
 */
const LabCard = ({ basePath, lab, readOnly = false, showToggles = false }: LabCardProps) => {
    const isMcq = lab.labType === "code-mcq"
    const labBase = `${basePath}/labs/${lab.id}`
    // Broken logos (dead URLs) fall back to the placeholder — the card
    // never renders a broken-image icon.
    const [logoBroken, setLogoBroken] = useState(false)
    const showPlaceholder = !lab.logo || logoBroken
    // Locked labs are read-only for every role except the super admin:
    // admins lose the edit/delete buttons (the server actions would reject
    // them anyway); the super admin keeps them alongside the toggles.
    const canManage = !readOnly && (!lab.locked || showToggles)
    const showActions = showToggles || canManage
    const showChips = (lab.hidden && showToggles) || lab.locked

    return (
        <div className="flex h-full w-full flex-col overflow-hidden rounded-md border bg-card shadow-md transition-all hover:border-purple-600 hover:shadow-lg">
            {/* Header band — logo + title + status pill (student panel
                style). NOT a link: the card must not be directly clickable,
                only the option buttons below navigate. */}
            <div className="flex flex-row items-center gap-3 border-b bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent p-4">
                <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-md border bg-card shadow-sm">
                    {showPlaceholder ? (
                        <FlaskConical className="h-6 w-6 text-muted-foreground/60" />
                    ) : (
                        <Image
                            src={lab.logo!}
                            alt={`${lab.title} logo`}
                            width={96}
                            height={96}
                            className="h-full w-full object-cover"
                            unoptimized
                            onError={() => setLogoBroken(true)}
                        />
                    )}
                </span>
                <div className="min-w-0 flex-1">
                    <h2
                        title={lab.title}
                        className="truncate text-base font-semibold leading-tight"
                    >
                        {lab.title}
                    </h2>
                    <span className="mt-0.5 block text-xs font-medium text-muted-foreground">
                        Interview-prep lab · {isMcq ? "Code + MCQ" : "Code only"}
                    </span>
                </div>
                {/* Status pill — one compact dot pill, like the student card */}
                {lab.status === "active" ? (
                    <span className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-green-500/40 bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-600 dark:text-green-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden />
                        Active
                    </span>
                ) : (
                    <span className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-zinc-500/40 bg-zinc-500/10 px-2.5 py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" aria-hidden />
                        Inactive
                    </span>
                )}
            </div>

            {/* Status chips + decision/action buttons strip */}
            {(showChips || showActions) && (
                <div className="flex min-h-[2.75rem] flex-wrap items-center gap-2 border-b bg-muted/30 px-3 py-1.5">
                    {(showChips && (
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            {/* Hidden chip — super admin only sees it (the lab
                                is invisible to every other role anyway). */}
                            {lab.hidden && showToggles && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                    <EyeOff className="size-3" aria-hidden />
                                    Hidden
                                </span>
                            )}
                            {/* Locked chip — every role sees it (view-only
                                for admins/staff; informational for students). */}
                            {lab.locked && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                                    <Lock className="size-3" aria-hidden />
                                    Locked
                                </span>
                            )}
                        </div>
                    )) || <span className="min-w-0 flex-1" aria-hidden />}
                    {/* Super-admin hide/lock toggles — decision-level
                        controls; edit/delete — management actions. Hidden in
                        read-only (staff) mode and while the lab is locked
                        (non-super-admin). */}
                    {showActions && (
                        <div className="ml-auto flex flex-shrink-0 items-center gap-1.5">
                            {showToggles && (
                                <>
                                    <LabHiddenToggle labId={lab.id} title={lab.title} hidden={lab.hidden} />
                                    <LabLockToggle labId={lab.id} title={lab.title} locked={lab.locked} />
                                </>
                            )}
                            {canManage && (
                                <>
                                    <LabFormDialog
                                        mode="edit"
                                        lab={{
                                            id: lab.id,
                                            title: lab.title,
                                            logo: lab.logo,
                                            status: lab.status,
                                            labType: lab.labType,
                                        }}
                                    />
                                    <LabDeleteDialog labId={lab.id} labTitle={lab.title} />
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Counts tiles: users / code / mcq (when applicable) — student
                panel style (icon box + label + count), each a management
                link */}
            <div
                className={`grid w-full divide-x border-b ${
                    isMcq ? "grid-cols-3" : "grid-cols-2"
                }`}
            >
                <Link
                    href={`${labBase}/users`}
                    aria-label={`Manage users of ${lab.title}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                >
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-cyan-100 dark:bg-cyan-500/10">
                        <Users className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                    </span>
                    <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Users
                        </span>
                        <span className="block text-sm font-bold leading-tight tabular-nums">
                            {lab.usersCount}
                        </span>
                    </div>
                </Link>
                <Link
                    href={`${labBase}/code-questions`}
                    aria-label={`Manage code questions of ${lab.title}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                >
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-purple-100 dark:bg-purple-500/10">
                        <Code2 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    </span>
                    <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Code
                        </span>
                        <span className="block text-sm font-bold leading-tight tabular-nums">
                            {lab.codeQuestionsCount}
                        </span>
                    </div>
                </Link>
                {isMcq && (
                    <Link
                        href={`${labBase}/mcq-questions`}
                        aria-label={`Manage MCQ questions of ${lab.title}`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-orange-100 dark:bg-orange-500/10">
                            <Puzzle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                        </span>
                        <div className="min-w-0">
                            <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                MCQ
                            </span>
                            <span className="block text-sm font-bold leading-tight tabular-nums">
                                {lab.mcqQuestionsCount}
                            </span>
                        </div>
                    </Link>
                )}
            </div>

            {/* Results tiles: leaderboard / performance / result matrix */}
            <div className="mt-auto grid w-full grid-cols-3 divide-x border-t">
                <Link
                    href={`${labBase}/leaderboard`}
                    aria-label={`Open leaderboard of ${lab.title}`}
                    className="flex items-center justify-center gap-1.5 bg-yellow-300/10 px-1 py-2.5 text-xs font-semibold leading-tight transition-colors hover:bg-yellow-300/20 dark:bg-yellow-600/10 dark:hover:bg-yellow-600/20"
                >
                    <Trophy className="h-4 w-4 flex-shrink-0 text-yellow-500" aria-hidden />
                    Leaderboard
                </Link>
                <Link
                    href={`${labBase}/performance`}
                    aria-label={`Open performance of ${lab.title}`}
                    className="flex items-center justify-center gap-1.5 bg-purple-300/10 px-1 py-2.5 text-xs font-semibold leading-tight transition-colors hover:bg-purple-300/20 dark:bg-purple-600/10 dark:hover:bg-purple-600/20"
                >
                    <PieChart className="h-4 w-4 flex-shrink-0 text-purple-600" aria-hidden />
                    Performance
                </Link>
                <Link
                    href={`${labBase}/result-matrix`}
                    aria-label={`Open result matrix of ${lab.title}`}
                    className="flex items-center justify-center gap-1.5 bg-green-300/10 px-1 py-2.5 text-xs font-semibold leading-tight transition-colors hover:bg-green-300/20 dark:bg-green-600/10 dark:hover:bg-green-600/20"
                >
                    <DownloadCloud className="h-4 w-4 flex-shrink-0 text-green-600" aria-hidden />
                    Result Matrix
                </Link>
            </div>
        </div>
    )
}

export default LabCard
