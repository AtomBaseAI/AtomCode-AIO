'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { DownloadCloud } from 'lucide-react';
import { AssessmentLeaderboardExport } from '@/export/result-export/AssessmentLeaderboardExport';
import type { AssessmentLeaderboardRow } from '@/data/analysis';

interface AssessmentLeaderboardExportButtonProps {
    data: AssessmentLeaderboardRow[];
    assessmentName: string | null | undefined;
    disabled?: boolean;
}

const AssessmentLeaderboardExportButton: React.FC<AssessmentLeaderboardExportButtonProps> = ({
    data,
    assessmentName,
    disabled,
}) => {
    const handleExport = () => {
        AssessmentLeaderboardExport(data, assessmentName);
    };

    return (
        <Button
            onClick={handleExport}
            disabled={disabled || data.length === 0}
            aria-label={`Export leaderboard for ${assessmentName ?? 'assessment'} as CSV`}
            className="bg-green-500 hover:bg-green-700 text-white"
        >
            <DownloadCloud className="mr-2" />
            Download
        </Button>
    );
};

export default AssessmentLeaderboardExportButton;
