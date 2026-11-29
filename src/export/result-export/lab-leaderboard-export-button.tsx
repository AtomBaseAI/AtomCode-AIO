'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { DownloadCloud } from 'lucide-react';
import { unparse } from 'papaparse';
import { csvSafeCell } from '@/export/result-export/csv-safe';

export interface LabLeaderboardCsvRow {
    Rank: number;
    Rollnumber: string | null;
    StudentName: string | null;
    TotalScore: number;
    McqScore: number;
    CodeScore: number;
    TotalTime: string;
    TotalErrors: number;
    TotalCompiles: number;
}

const HEADERS: string[] = [
    'Rank',
    'Rollnumber',
    'StudentName',
    'Total Score',
    'MCQ Score',
    'Code Score',
    'Compiles',
    'Errors',
    'Total Time',
];

/** Turns a lab title into a safe file-name fragment (no slashes, etc.). */
const sanitizeFilename = (name: string): string =>
    name
        .trim()
        .replace(/[^a-zA-Z0-9-_ ]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 60) || 'Lab';

interface LabLeaderboardExportButtonProps {
    data: LabLeaderboardCsvRow[];
    labName: string | null | undefined;
    disabled?: boolean;
}

const LabLeaderboardExportButton: React.FC<LabLeaderboardExportButtonProps> = ({
    data,
    labName,
    disabled,
}) => {
    const handleExport = () => {
        const rows = data.map((leader) => ({
            'Rank': leader.Rank,
            'Rollnumber': csvSafeCell(leader.Rollnumber ?? ''),
            'StudentName': csvSafeCell(leader.StudentName ?? ''),
            'Total Score': leader.TotalScore,
            'MCQ Score': leader.McqScore,
            'Code Score': leader.CodeScore,
            'Compiles': leader.TotalCompiles,
            'Errors': leader.TotalErrors,
            'Total Time': csvSafeCell(leader.TotalTime),
        }));

        const csv = unparse({ fields: HEADERS, data: rows });
        // BOM so Excel opens UTF-8 names correctly
        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = `${sanitizeFilename(labName ?? 'Lab')}-Leaderboard.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <Button
            onClick={handleExport}
            disabled={disabled || data.length === 0}
            aria-label={`Export leaderboard for ${labName ?? 'lab'} as CSV`}
            className="bg-green-500 hover:bg-green-700 text-white"
        >
            <DownloadCloud className="mr-2" />
            Download
        </Button>
    );
};

export default LabLeaderboardExportButton;
