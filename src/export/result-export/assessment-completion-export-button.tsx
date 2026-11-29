'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { DownloadCloud } from 'lucide-react';
import { ResultTableAssessmentStudentType } from '@/schemas/result-matrix-schema';
import { AssessmentCompletionExport } from '@/export/result-export/AssessmentCompletionExport';

interface AssessmentCompletionExportButtonProps {
    data: ResultTableAssessmentStudentType[];
    assessmentName: string | null | undefined;
    disabled?: boolean;
}

const AssessmentCompletionExportButton: React.FC<AssessmentCompletionExportButtonProps> = ({
    data,
    assessmentName,
    disabled,
}) => {
    const handleExport = () => {
        AssessmentCompletionExport(data, assessmentName);
    };

    return (
        <Button
            onClick={handleExport}
            disabled={disabled || data.length === 0}
            aria-label={`Export result matrix for ${assessmentName ?? 'assessment'} as CSV`}
            className="bg-green-500 hover:bg-green-700 text-white"
        >
            <DownloadCloud className="mr-2" />
            Download
        </Button>
    );
};

export default AssessmentCompletionExportButton;
