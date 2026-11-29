import { formatDate } from '@/lib/utils';
import { unparse } from 'papaparse';
import { csvSafeCell } from './csv-safe';
import { ResultTableAssessmentStudentType } from '@/schemas/result-matrix-schema';

const HEADERS: string[] = [
    'studentname',
    'rollnumber',
    'batch',
    'department',
    'section',
    'email',
    'MCQScore',
    'MaxMCQScore',
    'CodeScore',
    'MaxCodeScore',
    'TotalScore',
    'MaxScore',
    'completionpercentage',
    'status',
    'time(HH:MM)',
    'errors',
    'compiles',
];

/** Formats seconds into HH:MM for the export (same convention as the popup). */
const formatSecondsToHHMM = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

/** Turns an assessment title into a safe file-name fragment. */
const sanitizeFilename = (name: string): string =>
    name
        .trim()
        .replace(/[^a-zA-Z0-9-_ ]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 60) || 'Assessment';

/**
 * Custom CSV export for the assessment result matrix — one row per
 * enrolled student with MCQ/Code section scores and the completion %.
 */
export const AssessmentCompletionExport = (
    data: ResultTableAssessmentStudentType[],
    assessmentName: string | null | undefined
): void => {
    const rows = data.map((student) => ({
        'studentname': csvSafeCell(student.studentname),
        'rollnumber': csvSafeCell(student.rollnumber),
        'batch': csvSafeCell(student.batch),
        'department': csvSafeCell(student.department),
        'section': csvSafeCell(student.section),
        'email': csvSafeCell(student.email),
        'MCQScore': student.mcqScore,
        'MaxMCQScore': student.maxMcqScore,
        'CodeScore': student.codeScore,
        'MaxCodeScore': student.maxCodeScore,
        'TotalScore': student.totalScore,
        'MaxScore': student.maxScore,
        'completionpercentage': student.completionpercentage,
        'status': csvSafeCell(student.status),
        'time(HH:MM)': formatSecondsToHHMM(student.time),
        'errors': student.errors,
        'compiles': student.compiles,
    }));

    const csv = unparse({ fields: HEADERS, data: rows });
    // BOM so Excel opens UTF-8 names correctly
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    const formattedDate = formatDate(new Date(), "-"); // DD-MM-YYYY in app timezone
    const filename = `${sanitizeFilename(assessmentName ?? 'Assessment')}-Result-Matrix-${formattedDate}.csv`;

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
