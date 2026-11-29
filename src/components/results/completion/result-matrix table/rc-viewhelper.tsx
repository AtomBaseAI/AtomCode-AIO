"use client"

import { BarChart2, CheckCircle, Clock, FileDown, TrendingUp } from "lucide-react"
import { usePDF, Margin } from "react-to-pdf"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ComposedChart,
    Line,
    LineChart,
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
    CustomTimeTooltip,
    CustomXAxisTick,
    SummaryCard,
    formatSecondsToHHMM,
    formatHoursToHHMM,
    maxOf,
    safePercentage,
} from "./popup-shared"

// Mock type for demonstration - replace with your actual type
type ResultTableModuleType = {
    modulename: string
    totalscore: number
    maxscore: number
    errors: number
    compiles: number
    time: number // seconds
}

const RCViewHelper = ({
    mdata,
    name,
    rollnumber,
}: {
    mdata: ResultTableModuleType[]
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

    // Add safety check for empty data
    if (!mdata || mdata.length === 0) {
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

    // ── Chart data (times are stored in SECONDS — converted to hours here) ──
    const scoreData = mdata.map((item) => ({
        modulename: item.modulename,
        totalscore: item.totalscore,
        maxscore: item.maxscore,
        percentage: safePercentage(item.totalscore, item.maxscore),
    }))

    const activityData = mdata.map((item) => ({
        modulename: item.modulename,
        errors: item.errors,
        compiles: item.compiles,
        successRate: item.compiles > 0 ? Math.round(((item.compiles - item.errors) / item.compiles) * 100) : 0,
        time: item.time / 3600, // decimal hours
    }))

    const timeData = mdata.map((item) => ({
        modulename: item.modulename,
        time: item.time / 3600, // decimal hours
    }))

    // ── Chart configs (kept palette: purple / red / orange / cyan) ──────────
    const scoreChartConfig = {
        totalscore: { label: "Score Achieved", color: "hsl(270, 100%, 50%)" },
        maxscore: { label: "Maximum Score", color: "hsl(210, 40%, 75%)" },
        percentage: { label: "Percentage", color: "hsl(270, 100%, 50%)" },
    } satisfies ChartConfig

    const activityChartConfig = {
        totalscore: { label: "Total Score", color: "hsl(270, 100%, 50%)" },
        maxscore: { label: "Maximum Score", color: "hsl(210, 40%, 75%)" },
        errors: { label: "Errors", color: "hsl(0, 78%, 62%)" },
        compiles: { label: "Compiles", color: "hsl(24, 100%, 67%)" },
        time: { label: "Time", color: "hsl(187, 78%, 55%)" },
        successRate: { label: "Success Rate %", color: "hsl(24, 100%, 67%)" },
    } satisfies ChartConfig

    const timeChartConfig = {
        time: { label: "Time (HH:MM)", color: "hsl(187, 78%, 55%)" },
    } satisfies ChartConfig

    // ── Summary statistics ──────────────────────────────────────────────────
    const totalModules = mdata.length
    const averageScore = totalModules > 0
        ? mdata.reduce((sum, item) => sum + safePercentage(item.totalscore, item.maxscore), 0) / totalModules
        : 0
    const totalErrors = mdata.reduce((sum, item) => sum + item.errors, 0)
    const totalCompiles = mdata.reduce((sum, item) => sum + item.compiles, 0)
    const totalTimeSeconds = mdata.reduce((sum, item) => sum + item.time, 0)
    const totalTimeFormatted = formatSecondsToHHMM(totalTimeSeconds)

    // Safe chart domains (empty arrays would make Math.max → -Infinity)
    const scoreDomainMax = Math.max(maxOf(mdata.map((d) => d.maxscore)), maxOf(mdata.map((d) => d.totalscore)), 1)
    const compileDomainMax = Math.max(maxOf(activityData.map((d) => d.compiles)), maxOf(activityData.map((d) => d.errors)), 1)
    const timeDomainMax = Math.max(maxOf(timeData.map((d) => d.time)), 1)

    return (
        <>
            <Dialog>
                <DialogTrigger className="bg-primary border p-1 rounded-md text-white font-bold hover:bg-primary/90 transition-colors">
                    <BarChart2 />
                </DialogTrigger>
                <DialogContent aria-describedby={undefined} className="sm:max-w-[100vw] w-full h-screen flex justify-center items-center p-4">
                    <DialogTitle className="sr-only">Performance Analysis Dashboard</DialogTitle>
                    <div className="w-full h-[95%] overflow-auto">
                        <Card className="w-full min-h-full" ref={targetRef}>
                            <CardHeader className="flex flex-row justify-between items-center">
                                <div>
                                    <CardTitle className="text-2xl">
                                        {name} : {rollnumber}
                                    </CardTitle>
                                    <CardDescription className="text-lg">Performance Analysis Dashboard</CardDescription>
                                </div>
                                <Button onClick={() => toPDF()} className="bg-red-700 text-white hover:bg-red-800 p-2 gap-2">
                                    <FileDown className="h-5 w-5" />
                                </Button>
                            </CardHeader>

                            {/* Summary cards (redesigned) */}
                            <div className="px-6 pb-4">
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                    <SummaryCard
                                        icon={CheckCircle}
                                        label="Avg Score"
                                        value={`${averageScore.toFixed(1)}%`}
                                        valueClassName="text-green-600"
                                        chipClassName="bg-green-500/10 text-green-600"
                                    />
                                    <SummaryCard
                                        icon={TrendingUp}
                                        label="Modules"
                                        value={totalModules}
                                        valueClassName="text-purple-600"
                                        chipClassName="bg-purple-500/10 text-purple-600"
                                    />
                                    <SummaryCard
                                        icon={BarChart2}
                                        label="Total Errors"
                                        value={totalErrors}
                                        valueClassName="text-red-600"
                                        chipClassName="bg-red-500/10 text-red-600"
                                    />
                                    <SummaryCard
                                        icon={Clock}
                                        label="Total Time"
                                        value={totalTimeFormatted}
                                        valueClassName="text-cyan-600"
                                        chipClassName="bg-cyan-500/10 text-cyan-600"
                                    />
                                </div>
                            </div>

                            <CardContent className="w-full">
                                <Tabs defaultValue="overall" className="w-full">
                                    <TabsList className="grid w-full grid-cols-4">
                                        <TabsTrigger value="overall">Overall Analysis</TabsTrigger>
                                        <TabsTrigger value="scores">Score Analysis</TabsTrigger>
                                        <TabsTrigger value="performance">Error Analysis</TabsTrigger>
                                        <TabsTrigger value="time">Time Analysis</TabsTrigger>
                                    </TabsList>

                                    <TabsContent value="overall" className="space-y-6">
                                        {/* Score vs max score per module */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Score vs Maximum Score</h3>
                                            <ChartContainer config={activityChartConfig} className="h-96 w-full">
                                                <ComposedChart
                                                    accessibilityLayer={true}
                                                    data={scoreData}
                                                    margin={{ left: 50, right: 50, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcScoreGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-totalscore)" stopOpacity={0.95} />
                                                            <stop offset="100%" stopColor="var(--color-totalscore)" stopOpacity={0.45} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        axisLine={true}
                                                        tickMargin={8}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, scoreDomainMax]} />
                                                    <ChartTooltip
                                                        cursor={false}
                                                        content={<ChartTooltipContent indicator="line" />}
                                                    />
                                                    <ChartLegend content={<ChartLegendContent />} />
                                                    <Bar
                                                        dataKey="totalscore"
                                                        fill="url(#rcScoreGradient)"
                                                        radius={6}
                                                        maxBarSize={48}
                                                    />
                                                    <Line
                                                        dataKey="maxscore"
                                                        type="monotone"
                                                        stroke="var(--color-maxscore)"
                                                        strokeWidth={2}
                                                        strokeDasharray="6 4"
                                                        dot={false}
                                                    />
                                                </ComposedChart>
                                            </ChartContainer>
                                        </div>

                                        {/* Compile activity + time on a shared canvas */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Compile Activity & Time</h3>
                                            <ChartContainer config={activityChartConfig} className="h-96 w-full">
                                                <ComposedChart
                                                    accessibilityLayer={true}
                                                    data={activityData}
                                                    margin={{ left: 50, right: 60, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcCompilesGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-compiles)" stopOpacity={0.9} />
                                                            <stop offset="100%" stopColor="var(--color-compiles)" stopOpacity={0.4} />
                                                        </linearGradient>
                                                        <linearGradient id="rcErrorsGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-errors)" stopOpacity={0.9} />
                                                            <stop offset="100%" stopColor="var(--color-errors)" stopOpacity={0.4} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        tickLine={false}
                                                        tickMargin={10}
                                                        axisLine={true}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis yAxisId="count" domain={[0, compileDomainMax]} allowDecimals={false} />
                                                    <YAxis
                                                        yAxisId="time"
                                                        orientation="right"
                                                        domain={[0, timeDomainMax]}
                                                        tickFormatter={formatHoursToHHMM}
                                                    />
                                                    <ChartTooltip
                                                        cursor={false}
                                                        content={<CustomOverallTooltip config={activityChartConfig} />}
                                                    />
                                                    <ChartLegend content={<ChartLegendContent />} className="mt-4" />
                                                    <Bar
                                                        yAxisId="count"
                                                        dataKey="compiles"
                                                        fill="url(#rcCompilesGradient)"
                                                        radius={6}
                                                        maxBarSize={40}
                                                    />
                                                    <Bar
                                                        yAxisId="count"
                                                        dataKey="errors"
                                                        fill="url(#rcErrorsGradient)"
                                                        radius={6}
                                                        maxBarSize={40}
                                                    />
                                                    <Line
                                                        yAxisId="time"
                                                        dataKey="time"
                                                        type="monotone"
                                                        stroke="var(--color-time)"
                                                        strokeWidth={2}
                                                        dot={{ fill: "var(--color-time)", r: 4 }}
                                                    />
                                                </ComposedChart>
                                            </ChartContainer>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="scores" className="space-y-6">
                                        {/* Score Bar Chart */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Score Comparison</h3>
                                            <ChartContainer config={scoreChartConfig} className="h-80 w-full">
                                                <BarChart
                                                    accessibilityLayer={true}
                                                    data={scoreData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcScoreBarGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-totalscore)" stopOpacity={0.95} />
                                                            <stop offset="100%" stopColor="var(--color-totalscore)" stopOpacity={0.45} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        tickLine={false}
                                                        tickMargin={10}
                                                        axisLine={true}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, scoreDomainMax]} />
                                                    <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
                                                    <ChartLegend content={<ChartLegendContent />} />
                                                    <Bar dataKey="maxscore" fill="var(--color-maxscore)" radius={6} name="Maximum Score" maxBarSize={48} />
                                                    <Bar dataKey="totalscore" fill="url(#rcScoreBarGradient)" radius={6} name="Score Achieved" maxBarSize={48} />
                                                </BarChart>
                                            </ChartContainer>
                                        </div>

                                        {/* Percentage Area Chart */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Score Percentage Trend</h3>
                                            <ChartContainer config={scoreChartConfig} className="h-80 w-full">
                                                <AreaChart
                                                    accessibilityLayer={true}
                                                    data={scoreData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcPercentageGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-percentage)" stopOpacity={0.5} />
                                                            <stop offset="100%" stopColor="var(--color-percentage)" stopOpacity={0.05} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        axisLine={true}
                                                        tickMargin={8}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, 100]} />
                                                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                                                    <Area
                                                        dataKey="percentage"
                                                        type="monotone"
                                                        fill="url(#rcPercentageGradient)"
                                                        stroke="var(--color-percentage)"
                                                        strokeWidth={3}
                                                        dot={{ fill: "var(--color-percentage)", r: 5 }}
                                                        activeDot={{ r: 8 }}
                                                    />
                                                </AreaChart>
                                            </ChartContainer>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="performance" className="space-y-6">
                                        {/* Performance Bar Chart */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Compilation Performance</h3>
                                            <ChartContainer config={activityChartConfig} className="h-80 w-full">
                                                <BarChart
                                                    accessibilityLayer={true}
                                                    data={activityData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcCompileGradient2" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-compiles)" stopOpacity={0.95} />
                                                            <stop offset="100%" stopColor="var(--color-compiles)" stopOpacity={0.45} />
                                                        </linearGradient>
                                                        <linearGradient id="rcErrorGradient2" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-errors)" stopOpacity={0.95} />
                                                            <stop offset="100%" stopColor="var(--color-errors)" stopOpacity={0.45} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        tickLine={false}
                                                        tickMargin={10}
                                                        axisLine={true}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, compileDomainMax]} allowDecimals={false} />
                                                    <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
                                                    <ChartLegend content={<ChartLegendContent />} />
                                                    <Bar dataKey="compiles" fill="url(#rcCompileGradient2)" radius={6} name="Total Attempts" maxBarSize={48} />
                                                    <Bar dataKey="errors" fill="url(#rcErrorGradient2)" radius={6} name="Errors" maxBarSize={48} />
                                                </BarChart>
                                            </ChartContainer>
                                        </div>

                                        {/* Success Rate Area Chart */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Success Rate Trend</h3>
                                            <ChartContainer config={activityChartConfig} className="h-80 w-full">
                                                <AreaChart
                                                    accessibilityLayer={true}
                                                    data={activityData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcSuccessGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-successRate)" stopOpacity={0.5} />
                                                            <stop offset="100%" stopColor="var(--color-successRate)" stopOpacity={0.05} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        axisLine={true}
                                                        tickMargin={8}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, 100]} />
                                                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                                                    <Area
                                                        dataKey="successRate"
                                                        type="monotone"
                                                        fill="url(#rcSuccessGradient)"
                                                        stroke="var(--color-successRate)"
                                                        strokeWidth={2}
                                                    />
                                                </AreaChart>
                                            </ChartContainer>
                                        </div>
                                    </TabsContent>

                                    <TabsContent value="time" className="space-y-6">
                                        {/* Time Analysis */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Time Spent per Module</h3>
                                            <ChartContainer config={timeChartConfig} className="h-80 w-full">
                                                <BarChart
                                                    accessibilityLayer={true}
                                                    data={timeData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="rcTimeGradient" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="var(--color-time)" stopOpacity={0.95} />
                                                            <stop offset="100%" stopColor="var(--color-time)" stopOpacity={0.4} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        tickLine={false}
                                                        tickMargin={10}
                                                        axisLine={true}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, timeDomainMax]} tickFormatter={formatHoursToHHMM} />
                                                    <ChartTooltip cursor={false} content={<CustomTimeTooltip />} />
                                                    <Bar dataKey="time" fill="url(#rcTimeGradient)" radius={6} name="Time" maxBarSize={48} />
                                                </BarChart>
                                            </ChartContainer>
                                        </div>

                                        {/* Time Trend Line Chart */}
                                        <div className="space-y-2">
                                            <h3 className="text-lg font-semibold">Time Progression</h3>
                                            <ChartContainer config={timeChartConfig} className="h-80 w-full">
                                                <LineChart
                                                    accessibilityLayer={true}
                                                    data={timeData}
                                                    margin={{ left: 20, right: 20, top: 20, bottom: 60 }}
                                                >
                                                    <CartesianGrid vertical={false} />
                                                    <XAxis
                                                        dataKey="modulename"
                                                        axisLine={true}
                                                        tickMargin={8}
                                                        tick={<CustomXAxisTick />}
                                                        interval={0}
                                                    />
                                                    <YAxis domain={[0, timeDomainMax]} tickFormatter={formatHoursToHHMM} />
                                                    <ChartTooltip cursor={false} content={<CustomTimeTooltip />} />
                                                    <Line
                                                        dataKey="time"
                                                        type="monotone"
                                                        stroke="var(--color-time)"
                                                        strokeWidth={3}
                                                        dot={{ fill: "var(--color-time)", r: 5 }}
                                                        activeDot={{ r: 8 }}
                                                    />
                                                </LineChart>
                                            </ChartContainer>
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

export default RCViewHelper
