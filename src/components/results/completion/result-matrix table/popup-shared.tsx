"use client"

// Shared building blocks for the redesigned student performance popups
// (course result matrix + assessment result matrix). Both popups keep the
// same design language: icon stat cards, gradient charts, HH:MM times.

import * as React from "react"
import type { LucideIcon } from "lucide-react"
import {
    PolarAngleAxis,
    RadialBar,
    RadialBarChart,
} from "recharts"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"

/** Formats seconds into HH:MM (module/assessment times are stored in seconds). */
export const formatSecondsToHHMM = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.round((seconds % 3600) / 60)
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

/** Formats decimal hours into HH:MM (charts carry hours as decimal values). */
export const formatHoursToHHMM = (hours: number) => {
    return formatSecondsToHHMM(hours * 3600)
}

/** Safe max — empty lists yield 0 so chart domains never become -Infinity. */
export const maxOf = (values: number[]) =>
    values.length > 0 ? Math.max(...values) : 0

/** Guarded percentage — never NaN/Infinity when the max score is 0. */
export const safePercentage = (score: number, max: number) =>
    max > 0 ? Math.round((score / max) * 100) : 0

/**
 * Word-wrapping X axis tick — splits module/question names on whitespace
 * so long labels stack vertically instead of overlapping.
 */
export const CustomXAxisTick = (props: any) => {
    const { x, y, payload } = props

    if (!payload || !payload.value) {
        return null
    }

    const text = payload.value.toString()
    const words = text.split(/[\s:]+/).filter((word: string) => word.length > 0)
    const lines = words.length > 0 ? words : [text]

    return (
        <g transform={`translate(${x},${y})`}>
            <text x={0} y={0} dy={16} textAnchor="middle" fill="#666" fontSize="12">
                {lines.map((word: string, index: number) => (
                    <tspan key={index} x="0" dy="1.2em">
                        {word.length > 14 ? `${word.slice(0, 13)}…` : word}
                    </tspan>
                ))}
            </text>
        </g>
    )
}

/** Tooltip for time-only charts — values are decimal hours. */
export const CustomTimeTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        const timeValue = payload[0].value
        return (
            <div className="bg-background border rounded-lg shadow-lg p-3">
                <p className="font-medium">{label}</p>
                <p className="text-sm">
                    <span
                        className="inline-block w-3 h-3 rounded-full mr-2"
                        style={{ backgroundColor: payload[0].color ?? payload[0].fill }}
                    ></span>
                    Time: {formatHoursToHHMM(timeValue)}
                </p>
            </div>
        )
    }
    return null
}

/**
 * Tooltip for mixed-metric charts — formats the `time` dataKey (hours) as
 * HH:MM and falls back to the raw key name when the chart config misses.
 */
export const CustomOverallTooltip = ({ active, payload, label, config }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-background border rounded-lg shadow-lg p-3">
                <p className="font-medium">{label}</p>
                {payload.map((entry: any, index: number) => {
                    const { dataKey, value, color } = entry
                    const itemConfig = config?.[dataKey]
                    const displayValue =
                        dataKey === "time" ? formatHoursToHHMM(value) : value

                    return (
                        <p key={`item-${index}`} className="text-sm">
                            <span
                                className="inline-block w-3 h-3 rounded-full mr-2"
                                style={{ backgroundColor: color }}
                            ></span>
                            {itemConfig?.label || dataKey}: {displayValue}
                        </p>
                    )
                })}
            </div>
        )
    }
    return null
}

/**
 * Redesigned summary stat card — soft icon chip + label + bold value.
 * Replaces the old four uneven flex cards with a consistent grid item.
 */
export const SummaryCard = ({
    icon: Icon,
    label,
    value,
    valueClassName,
    chipClassName,
}: {
    icon: LucideIcon
    label: string
    value: string | number
    valueClassName?: string
    chipClassName?: string
}) => (
    <div className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3">
        <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${chipClassName ?? "bg-primary/10 text-primary"}`}
        >
            <Icon className="h-5 w-5" />
        </span>
        <div className="flex min-w-0 flex-col">
            <span className="text-xs text-muted-foreground truncate">{label}</span>
            <span
                className={`text-lg font-semibold leading-tight truncate ${valueClassName ?? ""}`}
            >
                {value}
            </span>
        </div>
    </div>
)

/**
 * Radial progress gauge (0-100) with the value centered inside the ring.
 * Used by the assessment popup overview (overall / MCQ / code percentages).
 */
export const GaugeCard = ({
    label,
    value,
    color,
    chartColor,
}: {
    label: string
    value: number // 0-100
    color: string // tailwind text color class for the centered value
    chartColor: string // hsl color for the ring
}) => {
    const chartConfig = {
        value: { label, color: chartColor },
    } satisfies ChartConfig

    const clamped = Math.max(0, Math.min(100, Math.round(value)))

    return (
        <div className="relative flex flex-col items-center rounded-xl border bg-card px-4 py-3">
            <ChartContainer
                config={chartConfig}
                className="h-[120px] w-[120px] aspect-square"
            >
                <RadialBarChart
                    data={[{ name: label, value: clamped, fill: "var(--color-value)" }]}
                    innerRadius={38}
                    outerRadius={56}
                    startAngle={90}
                    endAngle={-270}
                    barSize={10}
                >
                    <PolarAngleAxis
                        type="number"
                        domain={[0, 100]}
                        tick={false}
                        axisLine={false}
                    />
                    <RadialBar
                        dataKey="value"
                        background={{ fill: "var(--muted)" }}
                        cornerRadius={6}
                    />
                </RadialBarChart>
            </ChartContainer>
            <span
                className={`absolute top-[52px] text-lg font-semibold ${color}`}
                aria-hidden
            >
                {clamped}%
            </span>
            <span className="mt-1 text-xs text-muted-foreground">{label}</span>
            <span className="sr-only">{`${label}: ${clamped} percent`}</span>
        </div>
    )
}
