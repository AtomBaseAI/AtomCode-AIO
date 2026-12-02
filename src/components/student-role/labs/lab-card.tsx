"use client"

import { FlaskConical, Puzzle, Code2, ChevronRight, Lock } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Progress } from '@/components/ui/progress'

interface StudentLabCardProps {
    labId: string
    title: string
    logo: string | null
    labType: string
    codeQuestionsCount: number
    mcqQuestionsCount: number
    /** 0..100 — graded questions / total questions. */
    progress: number
    /** Super-admin lock — content frozen; still visible and practiceable. */
    locked?: boolean
}

/**
 * Student lab card — the classic rich card layout from /student/courses,
 * adapted to labs: tinted header band with the lab logo (placeholder flask
 * when unset), type/status tiles, and a progress footer. Broken logos fall
 * back to the placeholder like the admin LabCard.
 */
export default function StudentLabCard({
    labId,
    title,
    logo,
    labType,
    codeQuestionsCount,
    mcqQuestionsCount,
    progress,
    locked = false,
}: StudentLabCardProps) {
    const isMcq = labType === "code-mcq"
    const done = progress >= 100
    const [logoBroken, setLogoBroken] = useState(false)
    const showPlaceholder = !logo || logoBroken

    return (
        <Link
            href={`/student/lab/${labId}`}
            className='flex h-full w-full flex-col overflow-hidden rounded-md border bg-card shadow-md transition-all hover:border-purple-600 hover:shadow-lg'
            aria-label={`Open lab ${title}`}
        >
            {/* Header band — logo + title + type badge */}
            <div className='flex flex-row items-center gap-4 border-b bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent p-5'>
                <span className='flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-md border bg-card shadow-sm'>
                    {showPlaceholder ? (
                        <FlaskConical className='h-6 w-6 text-muted-foreground/60' />
                    ) : (
                        <Image
                            src={logo!}
                            alt={`${title} logo`}
                            width={96}
                            height={96}
                            className='h-full w-full object-cover'
                            unoptimized
                            onError={() => setLogoBroken(true)}
                        />
                    )}
                </span>
                <div className='min-w-0 flex-1'>
                    <h2 className="truncate text-lg font-semibold leading-tight">{title}</h2>
                    <span className='mt-0.5 block text-xs font-medium capitalize text-muted-foreground'>
                        Interview-prep lab · {isMcq ? 'Code + MCQ' : 'Code only'}
                    </span>
                </div>
                <span
                    className='inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-green-500/40 bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-600 dark:text-green-400'
                >
                    <span className='h-1.5 w-1.5 rounded-full bg-green-500' aria-hidden />
                    {done ? 'Done' : 'Active'}
                </span>
                {locked && (
                    <span
                        className='inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400'
                        title='Locked by super admin — content is frozen, you can still practice'
                    >
                        <Lock className='h-3 w-3' aria-hidden />
                        Locked
                    </span>
                )}
            </div>

            {/* Question tiles */}
            <div className='grid w-full grid-cols-2 divide-x border-b'>
                <div className='flex items-center gap-3 px-5 py-4'>
                    <span className='flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-purple-100 dark:bg-purple-500/10'>
                        <Code2 className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                    </span>
                    <div className='min-w-0'>
                        <span className='block text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Code</span>
                        <span className="block truncate text-sm font-bold leading-tight tabular-nums">{codeQuestionsCount} question{codeQuestionsCount === 1 ? '' : 's'}</span>
                    </div>
                </div>
                <div className='flex items-center gap-3 px-5 py-4'>
                    <span className='flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-orange-100 dark:bg-orange-500/10'>
                        <Puzzle className='h-4 w-4 text-orange-600 dark:text-orange-400' />
                    </span>
                    <div className='min-w-0'>
                        <span className='block text-xs font-semibold uppercase tracking-wide text-muted-foreground'>MCQ</span>
                        <span className="block truncate text-sm font-bold leading-tight tabular-nums">
                            {isMcq ? `${mcqQuestionsCount} question${mcqQuestionsCount === 1 ? '' : 's'}` : 'Disabled'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Progress footer */}
            <div className='flex flex-col gap-2 p-5'>
                <div className='flex items-center justify-between'>
                    <span className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Lab Progress</span>
                    <span className='text-sm font-bold tabular-nums text-primary'>{progress}%</span>
                </div>
                <Progress value={progress} className='h-2' />
            </div>

            {/* CTA affordance */}
            <div className='mt-auto flex items-center gap-1.5 border-t px-5 py-3 text-sm font-semibold text-primary transition-colors'>
                {done ? 'Review lab' : 'Start practicing'}
                <ChevronRight className='h-4 w-4' aria-hidden />
            </div>
        </Link>
    )
}
