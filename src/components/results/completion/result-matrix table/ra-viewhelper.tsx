"use client"

import {
    BarChart2,
    CheckCircle,
    Clock,
    Code2,
    FileDown,
    FileText,
} from "lucide-react"
import { usePDF, Margin } from "react-to-pdf"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ComposedChart,
    Line,
    Pie,
    PieChart,
    XAxis,
    YAxis,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
    type ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EmptyState } from "@/components/shared/empty-state"
import { formatDate } from '@/lib/utils';
import {
    CustomOverallTooltip,
    CustomXAxisTick,
    GaugeCard,
    SummaryCard,
    formatSecondsToHHMM,
    maxOf,
    safePercentage,
} from "./popup-shared"
import { ResultTableAssessmentQuestionType } from "@/schemas/result-matrix-schema"

/**
 * Assessment performance popup — the redesigned completion-popup design
 * language applied to a SINGLE assessment: section gauges (MCQ / Code /
 * overall), question-wise breakdown, compile health and time split.
 */
const RAViewHelper = ({
    adata,
    name,
    rollnumber,
}: {
    adata: {
        mcqScore: number
        maxMcqScore: number
        mcqStatus: string
        codeScore: number
        maxCodeScore: number
        codeStatus: string
        totalScore: number
        maxScore: number
        errors: number
        compiles: number
        time: number // seconds
        mcqTime: number // seconds
        codeTime: number // seconds
        questiondata: ResultTableAssessmentQuestionType[]
    }
    name: string
    rollnumber: string
}) => {
    const formattedDate = formatDate(new Date(), "-")
    const { toPDF, targetRef } = usePDF({
        filename: `${name}-${rollnumber}-${formattedDate}.pdf`,
        page: {
            margin: Margin.SMALL,
            format: "letter",
            orientation: "landscape",
        },
        canvas: {
            mimeType: "image/jpeg",
            qualityRatio: 1,
        },
    })

    const hasAttempt =
        adata.mcqStatus !== "not submitted" || adata.codeStatus !== "not submitted"

    if (!adata || !hasAttempt) {
        return (
            <Dialog>
                <DialogTrigger className="bg-primary border p-1 rounded-md text-white font-bold hover:bg-primary/90 transition-colors">
                    <BarChart2 />
                </DialogTrigger>
                <DialogContent aria-describedby={undefined} className="sm:max-w-md">
                    <EmptyState compact title="No data available to display charts." />
                </DialogContent>
            </Dialog>
        )
    }

    // ── Chart data ──────────────────────────────────────────────────────────
    const sectionData = [
        { section: "MCQ", score: adata.mcqScore, maxscore: adata.maxMcqScore },
        { section: "Code", score: adata.codeScore, maxscore: adata.maxCodeScore },
    ]

    const percentageData = [
        { name: "Overall", percentage: safePercentage(adata.totalScore, adata.maxScore) },
        { name: "MCQ", percentage: safePercentage(adata.mcqScore, adata.maxMcqScore) },
        { name: "Code", percentage: safePercentage(adata.codeScore, adata.maxCodeScore) },
    ]

    const questionData = adata.questiondata.map((q) => ({
        question: q.title,
        score: q.score,
        maxscore: q.maxscore,
        compiles: q.compiles,
        errors: q.errors,
        successRate: q.compiles > 0 ? Math.round(((q.compiles - q.errors) / q.compiles) * 100) : 0,
    }))

    const timeSplitData = [
        { name: "MCQ Time", value: adata.mcqTime },
        { name: "Code Time", value: adata.codeTime },
    ].filter((s) => s.value > 0)

    // ── Chart configs ───────────────────────────────────────────────────────
    const sectionChartConfig = {
        score: { label: "Score", color: "hsl(270, 100%, 50%)" },
        maxscore: { label: "Maximum", color: "hsl(210, 40%, 75%)" },
        percentage: { label: "Percentage", color: "hsl(270, 100%, 50%)" },
    } satisfies ChartConfig

    const questionChartConfig = {
        score: { label: "Score", color: "hsl(270, 100%, 50%)" },
        maxscore: { label: "Maximum", color: "hsl(210, 40%, 75%)" },
        compiles: { label: "Compiles", color: "hsl(24, 100%, 67%)" },
        errors: { label: "Errors", color: "hsl(0, 78%, 62%)" },
        successRate: { label: "Success Rate %", color: "hsl(150, 60%, 45%)" },
    } satisfies ChartConfig

    const timeChartConfig = {
        mcqTime: { label: "MCQ Time", color: "hsl(187, 78%, 55%)" },
        codeTime: { label: "Code Time", color: "hsl(270, 100%, 50%)" },
    } satisfies ChartConfig

    // ── Summary stats ───────────────────────────────────────────────────────
    const overallPct = safePercentage(adata.totalScore, adata.maxScore)
    const mcqPct = safePercentage(adata.mcqScore, adata.maxMcqScore)
    const codePct = safePercentage(adata.codeScore, adata.maxCodeScore)
    const successRate = adata.compiles > 0
        ? Math.round(((adata.compiles - adata.errors) / adata.compiles) * 100)
        : 0

    const questionDomainMax = Math.max(
        maxOf(questionData.map((q) => q.maxscore)),
        maxOf(questionData.map((q) => q.score)),
        1
    )
    const compileDomainMax = Math.max(
        maxOf(questionData.map((q) => q.compiles)),
        maxOf(questionData.map((q) => q.errors)),
        1
    )

    return (
        <>
            <Dialog>
                <DialogTrigger className="bg-primary border p-1 rounded-md text-white font-bold hover:bg-primary/90 transition-colors">
                    <BarChart2 />
                </DialogTrigger>
                <DialogContent aria-describedby={undefined} className="sm:max-w-[100vw] w-full h-screen flex justify-center items-center p-4">
                    <DialogTitle className="sr-only">Assessment Performance Dashboard</DialogTitle>
                    <div className="w-full h-[95%] overflow-auto">
                        <Card className="w-full min-h-full" ref={targetRef}>
                            <CardHeader className="flex flex-row justify-between items-center">
                                <div>
                                    <CardTitle className="text-2xl">
                                        {name} : {rollnumber}
                                    </CardTitle>
                                    <CardDescription className="text-lg">Assessment Performance Dashboard</CardDescription>
                                </div>
                                <Button onClick={() => toPDF()} className="bg-red-700 text-white hover:bg-red-800 p-2 gap-2">
                                    <FileDown className="h-5 w-5" />
                                </Button>
                            </CardHeader>

                            {/* Summary cards */}
                            <div className="px-6 pb-4">
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                                    <SummaryCard
                                        icon={CheckCircle}
                                        label="Overall Score"
                                        value={`${adata.totalScore} / ${adata.maxScore}`}
                                        valueClassName="text-green-600"
                                        chipClassName="bg-green-500/10 text-green-600"
                                    />
                                    <SummaryCard
                                        icon={FileText}
                                        label="MCQ Score"
                                        value={`${adata.mcqScore} / ${adata.maxMcqScore}`}
                                        valueClassName="text-purple-600"
                                        chipClassName="bg-purple-500/10 text-purple-600"
                                    />
                                    <SummaryCard
                                        icon={Code2}
                                        label="Code Score"
                                        value={`${adata.codeScore} / ${adata.maxCodeScore}`}
                                        valueClassName="text-orange-500"
                                        chipClassName="bg-orange-500/10 text-orange-500"
                                    />
                                    <SummaryCard
                                        icon={BarChart2}
                                        label="Total Errors"
                                        value={adata.errors}
                                        valueClassName="text-red-600"
                                        chipClassName="bg-red-500/10 text-red-600"
                                    />
                                    <SummaryCard
                                        icon={Code2}
                                        label="Compiles"
                                        value={adata.compiles}
                                        valueClassName="text-amber-600"
                                        chipClassName="bg-amber-500/10 text-amber-600"
                                    />
                                    <SummaryCard
                                        icon={Clock}
                                        label="Total Time"
                                        value={formatSecondsToHHMM(adata.time)}
                                        valueClassName="text-cyan-600"
                                        chipClassName="bg-cyan-500/10 text-cyan-600"
                                    />
                                </div>
                            </div>

                            <CardContent className="w-full">
                                <Tabs defaultValue="overview" className="w-full">
                                    <TabsList className="grid w-full grid-cols-4">
                                        <TabsTrigger value="overview">Overview</TabsTrigger>
                                        <TabsTrigger value="scores">Score Analysis</TabsTrigger>
                                        <TabsTrigger value="performance">Error Analysis</TabsTrigger>
                                        <TabsTrigger value="time">Time Analysis</TabsTrigger>
                                    </TabsList>

                                    <TabsContent value="overview" className="space-y-6">
                                        {/* Section gauges */}
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                            <GaugeCard
                                                label="Overall"
                                                value={overallPct}
                                                color="text-green-600"
                                                chartColor="hsl(150, 60%, 45%)"
                                            />
                                            <GaugeCard
                                                label="MCQ Section"
                                                value={mcqPct}
                                                color="text-purple-600"
                                                chartColor="hsl(270, 100%, 50%)"
                                            />
                                            <GaugeCard
                                                label="Code Section"
                                                value={codePct}
                                                color="text-orange-500"
                                                chartColor="hsl(24, 100%, 55%)"
                                            />
                                        </div>

                                        {/* Section comparison */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Section Comparison</h3>
                                            <ChartContainer config={sectionChartConfig} className="h-72 w-full">
                                                <BarChart
                                                    accessibilityLayer={true}
                                                    data={sectionData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 10 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="raSectionGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-score)" stopOpacity={0.95} />
                                                            <stop offset="100%" stopColor="var(--color-score)" stopOpacity={0.45} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis dataKey="section" tickLine={false} axisLine={true} interval={0} />
                                                    <YAxis
                                                        domain={[0, Math.max(adata.maxMcqScore + adata.maxCodeScore, 1)]}
                                                    />
                                                    <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
                                                    <ChartLegend content={<ChartLegendContent />} />
                                                    <Bar dataKey="maxscore" fill="var(--color-maxscore)" radius={6} maxBarSize={72} />
                                                    <Bar dataKey="score" fill="url(#raSectionGradient)" radius={6} maxBarSize={72} />
                                                </BarChart>
                                            </ChartContainer>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="scores" className="space-y-6">
                                        {questionData.length === 0 ? (
                                            <EmptyState
                                                compact
                                                title="No Code Questions"
                                                description="This assessment has no code questions, so there is no question-wise breakdown to display."
                                            />
                                        ) : (
                                            <>
                                                <div className="space-y-2">
                                                    <h3 className="text-lg font-semibold">Question-wise Score</h3>
                                                    <ChartContainer config={questionChartConfig} className="h-80 w-full">
                                                        <BarChart
                                                            accessibilityLayer={true}
                                                            data={questionData}
                                                            margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                        >
                                                            <defs>
                                                                <linearGradient id="raQuestionGradient" x1="0" y1="0" x2="0" y2="1">
                                                                    <stop offset="0%" stopColor="var(--color-score)" stopOpacity={0.95} />
                                                                    <stop offset="100%" stopColor="var(--color-score)" stopOpacity={0.45} />
                                                                </linearGradient>
                                                            </defs>
                                                            <CartesianGrid vertical={false} />
                                                            <XAxis
                                                                dataKey="question"
                                                                tickLine={false}
                                                                tickMargin={10}
                                                                axisLine={true}
                                                                tick={<CustomXAxisTick />}
                                                                interval={0}
                                                            />
                                                            <YAxis domain={[0, questionDomainMax]} />
                                                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
                                                            <ChartLegend content={<ChartLegendContent />} />
                                                            <Bar dataKey="maxscore" fill="var(--color-maxscore)" radius={6} name="Maximum" maxBarSize={48} />
                                                            <Bar dataKey="score" fill="url(#raQuestionGradient)" radius={6} name="Score" maxBarSize={48} />
                                                        </BarChart>
                                                    </ChartContainer>
                                                </div>

                                                <div className="space-y-2">
                                                    <h3 className="text-lg font-semibold">Section Percentages</h3>
                                                    <ChartContainer config={sectionChartConfig} className="h-64 w-full">
                                                        <BarChart
                                                            accessibilityLayer={true}
                                                            data={percentageData}
                                                            margin={{ left: 20, right: 20, top: 20, bottom: 10 }}
                                                        >
                                                            <defs>
                                                                <linearGradient id="raPctGradient" x1="0" y1="0" x2="0" y2="1">
                                                                    <stop offset="0%" stopColor="var(--color-percentage)" stopOpacity={0.95} />
                                                                    <stop offset="100%" stopColor="var(--color-percentage)" stopOpacity={0.45} />
                                                                </linearGradient>
                                                            </defs>
                                                            <CartesianGrid vertical={false} />
                                                            <XAxis dataKey="name" tickLine={false} axisLine={true} interval={0} />
                                                            <YAxis domain={[0, 100]} />
                                                            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                                                            <Bar
                                                                dataKey="percentage"
                                                                fill="url(#raPctGradient)"
                                                                radius={6}
                                                                maxBarSize={72}
                                                            />
                                                        </BarChart>
                                                    </ChartContainer>
                                                </div>
                                            </>
                                        )}
                                    </TabsContent>

                                    <TabsContent value="performance" className="space-y-6">
                                        {questionData.length === 0 ? (
                                            <EmptyState
                                                compact
                                                title="No Code Questions"
                                                description="Compile statistics come from code question attempts."
                                            />
                                        ) : (
                                            <div className="space-y-2">
                                                <h3 className="text-lg font-semibold">Compile Health per Question</h3>
                                                <ChartContainer config={questionChartConfig} className="h-80 w-full">
                                                    <ComposedChart
                                                        accessibilityLayer={true}
                                                        data={questionData}
                                                        margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                    >
                                                        <defs>
                                                            <linearGradient id="raCompileGradient" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="0%" stopColor="var(--color-compiles)" stopOpacity={0.95} />
                                                                <stop offset="100%" stopColor="var(--color-compiles)" stopOpacity={0.45} />
                                                            </linearGradient>
                                                            <linearGradient id="raErrorGradient" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="0%" stopColor="var(--color-errors)" stopOpacity={0.95} />
                                                                <stop offset="100%" stopColor="var(--color-errors)" stopOpacity={0.45} />
                                                            </linearGradient>
                                                        </defs>
                                                        <CartesianGrid vertical={false} />
                                                        <XAxis
                                                            dataKey="question"
                                                            tickLine={false}
                                                            tickMargin={10}
                                                            axisLine={true}
                                                            tick={<CustomXAxisTick />}
                                                            interval={0}
                                                        />
                                                        <YAxis yAxisId="count" domain={[0, compileDomainMax]} allowDecimals={false} />
                                                        <YAxis yAxisId="rate" orientation="right" domain={[0, 100]} />
                                                        <ChartTooltip
                                                            cursor={false}
                                                            content={<CustomOverallTooltip config={questionChartConfig} />}
                                                        />
                                                        <ChartLegend content={<ChartLegendContent />} />
                                                        <Bar yAxisId="count" dataKey="compiles" fill="url(#raCompileGradient)" radius={6} maxBarSize={40} />
                                                        <Bar yAxisId="count" dataKey="errors" fill="url(#raErrorGradient)" radius={6} maxBarSize={40} />
                                                        <Line
                                                            yAxisId="rate"
                                                            dataKey="successRate"
                                                            type="monotone"
                                                            stroke="var(--color-successRate)"
                                                            strokeWidth={2}
                                                            dot={{ fill: "var(--color-successRate)", r: 4 }}
                                                        />
                                                    </ComposedChart>
                                                </ChartContainer>
                                            </div>
                                        )}
                                    </TabsContent>

                                    <TabsContent value="time" className="space-y-6">
                                        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
                                            <div className="space-y-2">
                                                <h3 className="text-lg font-semibold">Time Split (MCQ vs Code)</h3>
                                                <ChartContainer config={timeChartConfig} className="h-72 w-full">
                                                    <PieChart>
                                                        <ChartTooltip
                                                            cursor={false}
                                                            content={
                                                                <ChartTooltipContent
                                                                    formatter={(value, name) => (
                                                                        <div className="flex w-full items-center justify-between gap-4">
                                                                            <span>{name}</span>
                                                                            <span className="font-mono">{formatSecondsToHHMM(Number(value))}</span>
                                                                        </div>
                                                                    )}
                                                                />
                                                            }
                                                        />
                                                        <ChartLegend content={<ChartLegendContent />} />
                                                        <Pie
                                                            data={timeSplitData}
                                                            dataKey="value"
                                                            nameKey="name"
                                                            innerRadius={56}
                                                            outerRadius={96}
                                                            paddingAngle={3}
                                                            strokeWidth={2}
                                                        >
                                                            {timeSplitData.map((entry) => (
                                                                <Cell
                                                                    key={entry.name}
                                                                    fill={
                                                                        entry.name === "MCQ Time"
                                                                            ? "var(--color-mcqTime)"
                                                                            : "var(--color-codeTime)"
                                                                    }
                                                                />
                                                            ))}
                                                        </Pie>
                                                    </PieChart>
                                                </ChartContainer>
                                            </div>

                                            <div className="space-y-3">
                                                <h3 className="text-lg font-semibold">Totals</h3>
                                                <SummaryCard
                                                    icon={FileText}
                                                    label="MCQ Time"
                                                    value={formatSecondsToHHMM(adata.mcqTime)}
                                                    valueClassName="text-cyan-600"
                                                    chipClassName="bg-cyan-500/10 text-cyan-600"
                                                />
                                                <SummaryCard
                                                    icon={Code2}
                                                    label="Code Time"
                                                    value={formatSecondsToHHMM(adata.codeTime)}
                                                    valueClassName="text-purple-600"
                                                    chipClassName="bg-purple-500/10 text-purple-600"
                                                />
                                                <SummaryCard
                                                    icon={Clock}
                                                    label="Total Time"
                                                    value={formatSecondsToHHMM(adata.time)}
                                                    valueClassName="text-amber-600"
                                                    chipClassName="bg-amber-500/10 text-amber-600"
                                                />
                                            </div>
                                        </div>
                                    </TabsContent>
                                </Tabs>
                            </CardContent>
                        </Card>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}

export default RAViewHelper
