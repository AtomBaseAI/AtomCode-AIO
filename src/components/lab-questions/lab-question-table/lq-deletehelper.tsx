"use client"

import React from 'react'
import RemoveLabQuestion from '@/components/lab-questions/lab-question-table/lq-delete'
import { useParams } from 'next/navigation'

/**
 * Resolves the current lab id from the route params and renders the
 * row-level "Remove from lab" action for a code question.
 */
const LabQuestionRemoveHelper = ({ qid }: { qid: string }) => {
    const { lid } = useParams() as { lid: string }
    return (
        <>
            <RemoveLabQuestion qid={qid} lid={lid} />
        </>
    )
}

export default LabQuestionRemoveHelper
