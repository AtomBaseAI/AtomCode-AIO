import { formatDate } from '@/lib/utils';
import { unparse } from 'papaparse';
import { csvSafeCell } from './csv-safe';
import type { AssessmentLeaderboardRow } from '@/data/analysis';

const HEADERS: string[] = [
    'Rank',
    'Rollnumber',
    'StudentName',
    'MCQ Score',
    'Code Score',
    'Total Score',
    'Compiles',
    'Errors',
    'Total Time',
];

/** Turns an assessment title into a safe file-name fragment. */
const sanitizeFilename = (name: string): string =>
    name
        .trim()
        .replace(/[^a-zA-Z0-9-_ ]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 60) || 'Assessment';

/**
 * Custom CSV export for the per-assessment leaderboard — exports exactly
 * the ranked rows currently displayed.
 */
export const AssessmentLeaderboardExport = (
    data: AssessmentLeaderboardRow[],
    assessmentName: string | null | undefined
): void => {
    const rows = data.map((leader) => ({
        'Rank': leader.Rank ?? '',
        'Rollnumber': csvSafeCell(leader.Rollnumber ?? ''),
        'StudentName': csvSafeCell(leader.StudentName ?? ''),
        'MCQ Score': leader.McqScore,
        'Code Score': leader.CodeScore,
        'Total Score': leader.TotalScore,
        'Compiles': leader.TotalCompiles,
        'Errors': leader.TotalErrors,
        'Total Time': csvSafeCell(leader.TotalTime),
    }));

    const csv = unparse({ fields: HEADERS, data: rows });
    // BOM so Excel opens UTF-8 names correctly
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    const formattedDate = formatDate(new Date(), "-"); // DD-MM-YYYY in app timezone
    const filename = `${sanitizeFilename(assessmentName ?? 'Assessment')}-Leaderboard-${formattedDate}.csv`;

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
