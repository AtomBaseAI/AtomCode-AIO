import { formatDate } from '@/lib/utils';
import { unparse } from 'papaparse';
import { csvSafeCell } from './csv-safe';
import type { OverallLeaderboardRow } from '@/data/results';

const HEADERS: string[] = [
    'Rank',
    'Rollnumber',
    'StudentName',
    'Department',
    'Batch',
    'Section',
    'Courses Enrolled',
    'Courses Completed',
    'Practice Score',
    'Assessment Score',
    'Code Questions Solved',
    'MCQ Questions Solved',
    'Time Spent',
    'Total Score',
];

/** Shape of the UI filter state — "all" means that criterion is inactive. */
export interface OverallLeaderboardFilter {
    mode: 'all' | 'top' | 'range';
    topN: number;
    fromRank: number;
    toRank: number;
    search: string;
    department: string; // "all" or the exact department value
    batch: string; // "all" or the exact batch value
    section: string; // "all" or the exact section value
}

/** Turns any free-form value into a safe file-name fragment. */
const slug = (value: string): string =>
    value
        .trim()
        .replace(/[^a-zA-Z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 30);

/**
 * Turns the active filter into a safe file-name fragment so exports
 * describe what was exported, e.g.
 *   "top-50_dept-CSE_batch-2023-sec-A_search-raj" or "all".
 */
const filterLabel = (filter: OverallLeaderboardFilter): string => {
    const parts: string[] = [];

    if (filter.mode === 'top') {
        parts.push(`top-${Math.max(filter.topN, 1)}`);
    } else if (filter.mode === 'range') {
        parts.push(
            `rank-${Math.max(filter.fromRank, 1)}-to-${Math.max(filter.toRank, 1)}`
        );
    } else {
        parts.push('all');
    }

    if (filter.department !== 'all') parts.push(`dept-${slug(filter.department)}`);
    if (filter.batch !== 'all') parts.push(`batch-${slug(filter.batch)}`);
    if (filter.section !== 'all') parts.push(`sec-${slug(filter.section)}`);
    if (filter.search.trim() !== '') parts.push(`search-${slug(filter.search)}`);

    return parts.join('_');
};

/**
 * Custom CSV export for the overall leaderboard — exports exactly the rows
 * currently visible under the active filters (rank + search + department +
 * batch + section), so the file always matches what the admin sees.
 */
export const OverallLeaderboardExport = (
    data: OverallLeaderboardRow[],
    filter: OverallLeaderboardFilter
): void => {
    const rows = data.map((leader) => ({
        'Rank': leader.Rank ?? '',
        'Rollnumber': csvSafeCell(leader.Rollnumber ?? ''),
        'StudentName': csvSafeCell(leader.StudentName ?? ''),
        'Department': csvSafeCell(leader.Department ?? ''),
        'Batch': csvSafeCell(leader.Batch ?? ''),
        'Section': csvSafeCell(leader.Section ?? ''),
        'Courses Enrolled': leader.CoursesEnrolled,
        'Courses Completed': leader.CoursesCompleted,
        'Practice Score': leader.PracticeScore,
        'Assessment Score': leader.AssessmentScore,
        'Code Questions Solved': leader.CodeSolved,
        'MCQ Questions Solved': leader.McqSolved,
        'Time Spent': csvSafeCell(leader.TimeSpent),
        'Total Score': leader.TotalScore,
    }));

    const csv = unparse({ fields: HEADERS, data: rows });
    // BOM so Excel opens UTF-8 names correctly
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    const formattedDate = formatDate(new Date(), "-"); // DD-MM-YYYY in app timezone
    const filename = `Overall-Leaderboard-${filterLabel(filter)}-${formattedDate}.csv`;

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
