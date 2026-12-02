"use client"

import Image from "next/image"
import Link from "next/link"
import React, { useState } from "react"
import {
    Code2,
    DownloadCloud,
    FlaskConical,
    PieChart,
    Puzzle,
    Trophy,
    Users,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import LabFormDialog from "@/components/lab/lab-form-dialog"
import LabDeleteDialog from "@/components/lab/lab-delete-dialog"
import type { LabTableType } from "@/schemas/lab-schema"

interface LabCardProps {
    /** e.g. "/admin", "/staff" or "/superadmin" — icon links append `/labs/...`. */
    basePath: string
    lab: LabTableType
    /** Read-only mode (staff): the card renders information only — the
     *  edit/delete dialog buttons are hidden. Icon links stay clickable. */
    readOnly?: boolean
}

/**
 * Lab card for /labs — mirrors the results-page course cards:
 *   row 1: logo image + title (+ status badge, edit/delete actions)
 *   row 2: users / code questions / MCQ (when applicable) counts — each
 *          links to its management page
 *   row 3: leaderboard / performance / result-matrix icon links
 *
 * The card itself is deliberately NOT clickable — only the option icon
 * buttons navigate. (The logo/title band is static imagery on purpose.)
 */
const LabCard = ({ basePath, lab, readOnly = false }: LabCardProps) => {
    const isMcq = lab.labType === "code-mcq"
    const labBase = `${basePath}/labs/${lab.id}`
    // Broken logos (dead URLs) fall back to the placeholder — the card
    // never renders a broken-image icon.
    const [logoBroken, setLogoBroken] = useState(false)
    const showPlaceholder = !lab.logo || logoBroken

    return (
        <div className="flex flex-col rounded-md shadow-lg overflow-hidden border hover:border-primary">
            {/* Logo + title — NOT a link: the card must not be directly
                clickable, only the option/icon buttons below navigate. */}
            <div className="relative">
                <div className="block h-28 w-full overflow-hidden bg-muted">
                    {lab.logo && !showPlaceholder ? (
                        <Image
                            src={lab.logo}
                            alt={`${lab.title} logo`}
                            width={512}
                            height={224}
                            className="h-full w-full object-cover"
                            unoptimized
                            onError={() => setLogoBroken(true)}
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center">
                            <FlaskConical className="h-10 w-10 text-muted-foreground/60" />
                        </div>
                    )}
                </div>
                {/* Edit / delete actions — hidden in read-only (staff) mode */}
                {!readOnly && (
                    <div className="absolute right-2 top-2 flex gap-2">
                        <div className="rounded-md bg-background/90 p-0.5 shadow-sm">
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
                        </div>
                        <div className="rounded-md bg-background/90 p-0.5 shadow-sm">
                            <LabDeleteDialog labId={lab.id} labTitle={lab.title} />
                        </div>
                    </div>
                )}
            </div>

            <div className="flex min-h-[3rem] flex-col items-center justify-center gap-1 px-3 py-2">
                <h2
                    title={lab.title}
                    className="line-clamp-1 text-sm sm:text-base font-semibold leading-snug text-center"
                >
                    {lab.title}
                </h2>
                <div className="flex items-center gap-1.5">
                    <Badge
                        variant="outline"
                        className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px]"
                    >
                        <FlaskConical className="size-3" />
                        {isMcq ? "Code + MCQ" : "Code only"}
                    </Badge>
                    {lab.status !== "active" && (
                        <Badge
                            variant="outline"
                            className="gap-1 border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 text-[10px]"
                        >
                            Inactive
                        </Badge>
                    )}
                </div>
            </div>

            {/* Counts row: users / code / mcq (when applicable) */}
            <div className="flex h-11 shrink-0 flex-row border-t-2 text-sm font-bold">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Link
                                href={`${labBase}/users`}
                                className="flex flex-row items-center justify-center gap-1.5 w-full h-full border-r-2 dark:bg-cyan-600/10 hover:dark:bg-cyan-600/20 bg-cyan-300/10 hover:bg-cyan-300/20"
                            >
                                <Users className="h-5 w-5 text-cyan-600" />
                                <span>{lab.usersCount}</span>
                            </Link>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="bg-cyan-500">
                            <p className="z-50">Users</p>
                        </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Link
                                href={`${labBase}/code-questions`}
                                className="flex flex-row items-center justify-center gap-1.5 w-full h-full border-r-2 dark:bg-primary/15 hover:dark:bg-primary/25 bg-primary/10 hover:bg-primary/20"
                            >
                                <Code2 className="h-5 w-5 text-purple-600" />
                                <span>{lab.codeQuestionsCount}</span>
                            </Link>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="bg-purple-500">
                            <p className="z-50">Code Questions</p>
                        </TooltipContent>
                    </Tooltip>
                    {isMcq && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Link
                                    href={`${labBase}/mcq-questions`}
                                    className="flex flex-row items-center justify-center gap-1.5 w-full h-full border-r-2 dark:bg-orange-600/10 hover:dark:bg-orange-600/20 bg-orange-300/10 hover:bg-orange-300/20"
                                >
                                    <Puzzle className="h-5 w-5 text-orange-600" />
                                    <span>{lab.mcqQuestionsCount}</span>
                                </Link>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="bg-orange-500">
                                <p className="z-50">MCQ Questions</p>
                            </TooltipContent>
                        </Tooltip>
                    )}
                </TooltipProvider>
            </div>

            {/* Results row: leaderboard / performance / result matrix */}
            <div className="flex h-12 shrink-0 flex-row border-t-2">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Link
                                href={`${labBase}/leaderboard`}
                                className="flex flex-row items-center justify-center w-full h-full border-r-2 dark:bg-yellow-600/10 hover:dark:bg-yellow-600/20 bg-yellow-300/10 hover:bg-yellow-300/20 text-sm font-bold"
                            >
                                <Trophy className="h-5 w-5 text-yellow-500" />
                            </Link>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="bg-yellow-500">
                            <p className="z-50">Leaderboard</p>
                        </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Link
                                href={`${labBase}/performance`}
                                className="flex flex-row items-center justify-center w-full h-full border-r-2 dark:bg-primary/15 hover:dark:bg-primary/25 bg-primary/10 hover:bg-primary/20 text-sm font-bold"
                            >
                                <PieChart className="h-5 w-5 text-purple-600" />
                            </Link>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="bg-purple-500">
                            <p className="z-50">Performance</p>
                        </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Link
                                href={`${labBase}/result-matrix`}
                                className="flex flex-row items-center justify-center w-full h-full dark:bg-green-600/10 bg-green-300/10 hover:dark:bg-green-600/20 hover:bg-green-300/20 text-sm font-bold"
                            >
                                <DownloadCloud className="h-5 w-5 text-green-600" />
                            </Link>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="bg-green-500">
                            <p className="z-50">Result Matrix</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </div>
    )
}

export default LabCard
