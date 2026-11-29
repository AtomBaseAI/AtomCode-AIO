import React from 'react'
import { useParams } from 'next/navigation'
import UnassignAssessmentQuestion from './aq-unassign';

interface Params {
    [key: string]: string;
    aid: string;
}

/**
 * Resolves the current assessment id from the route params and renders the
 * row-level "Unassign from assessment" action for a code question.
 */
const QuestionUnassignHelper = ({ qid }: { qid: string }) => {
    const { aid } = useParams<Params>();
    return (
        <>
            <UnassignAssessmentQuestion qid={qid} aid={aid} />
        </>
    )
}

export default QuestionUnassignHelper
