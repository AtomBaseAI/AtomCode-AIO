"use client"

import * as React from "react"
import { Clock, DownloadCloud, Filter, RotateCcw, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { RankAnimation } from "@/components/results/leaderboard/rank-animations"
import { OverallLeaderboardExport } from "@/export/result-export/OverallLeaderboardExport"
import type { OverallLeaderboardRow } from "@/data/results"

type FilterMode = "all" | "top" | "range"

// Sentinel for the "(not set)" option — students whose department/batch/
// section is empty. Not an exact match against any real value.
const UNSET = "__unset__"

interface OverallLeaderboardViewProps {
    data: OverallLeaderboardRow[]
}

/** Cohort filter matcher — "all" passes everything, UNSET matches blanks. */
const matchesCohort = (value: string | null | undefined, selected: string) => {
    if (selected === "all") return true
    if (selected === UNSET) return !value || value.trim() === ""
    return value?.trim() === selected
}

/**
 * Overall (platform-wide) leaderboard — ranks every student across ALL
 * courses and assessments.
 *
 * Composable filters:
 *   - Rank       → Top N / rank range (e.g. top 50, or ranks 200–300)
 *   - Search     → free-text over name and rollnumber
 *   - Cohort     → department, batch, section (exact match, "(not set)"
 *                  included so blanks can be filtered too)
 *
 * Cohort + search filters are applied FIRST and the leaderboard is
 * re-ranked within the surviving subset, so "top 100" means the top 100
 * of whatever cohort combination is active — exactly "filter top in all
 * these criteria". The CSV export always matches the active filters.
 */
const OverallLeaderboardView = ({ data }: OverallLeaderboardViewProps) => {
    // Rank filter
    const [mode, setMode] = React.useState<FilterMode>("all")
    const [topN, setTopN] = React.useState("100")
    const [fromRank, setFromRank] = React.useState("1")
    const [toRank, setToRank] = React.useState("100")

    // Cohort + search filters
    const [search, setSearch] = React.useState("")
    const [department, setDepartment] = React.useState("all")
    const [batch, setBatch] = React.useState("all")
    const [section, setSection] = React.useState("all")

    const topNNum = Math.max(parseInt(topN, 10) || 0, 1)
    const fromRankNum = Math.max(parseInt(fromRank, 10) || 1, 1)
    const toRankNum = Math.max(parseInt(toRank, 10) || 1, 1)

    // Unique option lists derived from the data (values may vary per DB).
    const options = React.useMemo(() => {
        const collect = (values: (string | null | undefined)[]) => {
            const set = new Set<string>()
            let hasUnset = false
            for (const v of values) {
                if (v && v.trim() !== "") set.add(v.trim())
                else hasUnset = true
            }
            return {
                values: Array.from(set).sort((a, b) => a.localeCompare(b)),
                hasUnset,
            }
        }
        return {
            departments: collect(data.map((r) => r.Department)),
            batches: collect(data.map((r) => r.Batch)),
            sections: collect(data.map((r) => r.Section)),
        }
    }, [data])

    const anyCohortFilter =
        search.trim() !== "" ||
        department !== "all" ||
        batch !== "all" ||
        section !== "all"

    const resetFilters = () => {
        setMode("all")
        setSearch("")
        setDepartment("all")
        setBatch("all")
        setSection("all")
    }

    // 1) Cohort + search filters → 2) re-rank within the subset →
    // 3) rank (top N / range) filter on that subset rank.
    const filtered = React.useMemo(() => {
        const needle = search.trim().toLowerCase()

        const subset = data.filter((row) => {
            if (!matchesCohort(row.Department, department)) return false
            if (!matchesCohort(row.Batch, batch)) return false
            if (!matchesCohort(row.Section, section)) return false
            if (needle !== "") {
                const name = (row.StudentName ?? "").toLowerCase()
                const roll = (row.Rollnumber ?? "").toLowerCase()
                if (!name.includes(needle) && !roll.includes(needle)) {
                    return false
                }
            }
            return true
        })

        // Re-rank inside the subset with the same ordering the server uses
        // (score desc → code solved → MCQ solved → rollnumber), so rank
        // filters operate within the selected criteria combination.
        const ranked = [...subset].sort((a, b) => {
            if (b.TotalScore !== a.TotalScore) return b.TotalScore - a.TotalScore
            if (b.CodeSolved !== a.CodeSolved) return b.CodeSolved - a.CodeSolved
            if (b.McqSolved !== a.McqSolved) return b.McqSolved - a.McqSolved
            return (a.Rollnumber ?? "").localeCompare(b.Rollnumber ?? "")
        }).map((row, index) => ({ ...row, Rank: index + 1 }))

        if (mode === "top") {
            return ranked.filter((row) => row.Rank <= topNNum)
        }
        if (mode === "range") {
            const lo = Math.min(fromRankNum, toRankNum)
            const hi = Math.max(fromRankNum, toRankNum)
            return ranked.filter((row) => row.Rank >= lo && row.Rank <= hi)
        }
        return ranked
    }, [data, mode, topNNum, fromRankNum, toRankNum, search, department, batch, section])

    const handleExport = () => {
        OverallLeaderboardExport(filtered, {
            mode,
            topN: topNNum,
            fromRank: fromRankNum,
            toRank: toRankNum,
            search,
            department,
            batch,
            section,
        })
    }

    return (
        <div className="flex flex-1 flex-col gap-4 w-full">
            {/* Filter bar */}
            <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
                {/* Rank filter */}
                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                        <Filter className="size-3.5" />
                        Rank filter
                    </Label>
                    <Select value={mode} onValueChange={(v) => setMode(v as FilterMode)}>
                        <SelectTrigger className="h-9 w-[170px]">
                            <SelectValue placeholder="Filter" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All students</SelectItem>
                            <SelectItem value="top">Top N</SelectItem>
                            <SelectItem value="range">Rank range</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {mode === "top" && (
                    <div className="flex flex-col gap-1.5">
                        <Label className="text-xs text-muted-foreground">Top</Label>
                        <Input
                            type="number"
                            min={1}
                            value={topN}
                            onChange={(e) => setTopN(e.target.value)}
                            className="h-9 w-[110px]"
                            placeholder="100"
                        />
                    </div>
                )}

                {mode === "range" && (
                    <>
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-xs text-muted-foreground">From rank</Label>
                            <Input
                                type="number"
                                min={1}
                                value={fromRank}
                                onChange={(e) => setFromRank(e.target.value)}
                                className="h-9 w-[110px]"
                                placeholder="200"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-xs text-muted-foreground">To rank</Label>
                            <Input
                                type="number"
                                min={1}
                                value={toRank}
                                onChange={(e) => setToRank(e.target.value)}
                                className="h-9 w-[110px]"
                                placeholder="300"
                            />
                        </div>
                    </>
                )}

                {/* Search + cohort filters */}
                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                        <Search className="size-3.5" />
                        Search
                    </Label>
                    <Input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-9 w-[190px]"
                        placeholder="Name or roll number"
                        aria-label="Search students by name or roll number"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Department</Label>
                    <Select value={department} onValueChange={setDepartment}>
                        <SelectTrigger className="h-9 w-[150px]" aria-label="Filter by department">
                            <SelectValue placeholder="Department" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All departments</SelectItem>
                            {options.departments.values.map((d) => (
                                <SelectItem key={`dept-${d}`} value={d}>
                                    {d}
                                </SelectItem>
                            ))}
                            {options.departments.hasUnset && (
                                <SelectItem value={UNSET}>&lrm;(not set)</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Batch</Label>
                    <Select value={batch} onValueChange={setBatch}>
                        <SelectTrigger className="h-9 w-[130px]" aria-label="Filter by batch">
                            <SelectValue placeholder="Batch" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All batches</SelectItem>
                            {options.batches.values.map((b) => (
                                <SelectItem key={`batch-${b}`} value={b}>
                                    {b}
                                </SelectItem>
                            ))}
                            {options.batches.hasUnset && (
                                <SelectItem value={UNSET}>&lrm;(not set)</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">Section</Label>
                    <Select value={section} onValueChange={setSection}>
                        <SelectTrigger className="h-9 w-[120px]" aria-label="Filter by section">
                            <SelectValue placeholder="Section" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All sections</SelectItem>
                            {options.sections.values.map((s) => (
                                <SelectItem key={`section-${s}`} value={s}>
                                    {s}
                                </SelectItem>
                            ))}
                            {options.sections.hasUnset && (
                                <SelectItem value={UNSET}>&lrm;(not set)</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>

                <div className="ml-auto flex items-center gap-3">
                    {anyCohortFilter && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={resetFilters}
                            aria-label="Reset all filters"
                        >
                            <RotateCcw className="mr-2 size-4" />
                            Reset
                        </Button>
                    )}
                    <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {filtered.length} of {data.length} student(s)
                    </span>
                    <Button
                        onClick={handleExport}
                        disabled={filtered.length === 0}
                        aria-label="Export filtered leaderboard as CSV"
                        className="bg-green-500 hover:bg-green-700 text-white"
                    >
                        <DownloadCloud className="mr-2" />
                        Export CSV
                    </Button>
                </div>
            </div>

            {/* Leaderboard table */}
            <div className="rounded-lg border shadow-sm p-2 overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="min-w-[80px]">Rank</TableHead>
                            <TableHead className="min-w-[110px]">Rollnumber</TableHead>
                            <TableHead className="min-w-[140px]">Name</TableHead>
                            <TableHead className="min-w-[100px]">Department</TableHead>
                            <TableHead className="min-w-[90px]">Batch</TableHead>
                            <TableHead className="min-w-[80px]">Section</TableHead>
                            <TableHead className="min-w-[90px] text-center">Courses Enrolled</TableHead>
                            <TableHead className="min-w-[90px] text-center">Courses Completed</TableHead>
                            <TableHead className="min-w-[90px] text-center">Practice Score</TableHead>
                            <TableHead className="min-w-[90px] text-center">Assessment Score</TableHead>
                            <TableHead className="min-w-[90px] text-center">Code Solved</TableHead>
                            <TableHead className="min-w-[90px] text-center">MCQ Solved</TableHead>
                            <TableHead className="min-w-[100px] text-center">
                                <span className="inline-flex items-center gap-1">
                                    <Clock className="size-3.5" />
                                    Time Spent
                                </span>
                            </TableHead>
                            <TableHead className="min-w-[90px] text-center">Total Score</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={14} className="h-24 text-center text-muted-foreground">
                                    No students match the current filters.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((leader) => (
                                <TableRow className="h-14" key={leader.userId}>
                                    <TableCell className="font-medium">
                                        <RankAnimation rank={leader.Rank} />
                                    </TableCell>
                                    <TableCell className="font-medium">{leader.Rollnumber ?? "—"}</TableCell>
                                    <TableCell className="font-medium">{leader.StudentName ?? "—"}</TableCell>
                                    <TableCell>{leader.Department ?? "—"}</TableCell>
                                    <TableCell>{leader.Batch ?? "—"}</TableCell>
                                    <TableCell>{leader.Section ?? "—"}</TableCell>
                                    <TableCell className="text-center">{leader.CoursesEnrolled}</TableCell>
                                    <TableCell className="text-center">{leader.CoursesCompleted}</TableCell>
                                    <TableCell className="text-center">{leader.PracticeScore}</TableCell>
                                    <TableCell className="text-center">{leader.AssessmentScore}</TableCell>
                                    <TableCell className="text-center">{leader.CodeSolved}</TableCell>
                                    <TableCell className="text-center">{leader.McqSolved}</TableCell>
                                    <TableCell className="text-center whitespace-nowrap">{leader.TimeSpent}</TableCell>
                                    <TableCell className="text-center font-semibold">{leader.TotalScore}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

export default OverallLeaderboardView
