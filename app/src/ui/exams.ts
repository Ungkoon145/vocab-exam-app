import type { ExamTag } from '../content/types';

export const EXAMS: ExamTag[] = ['SAT', 'TOEFL', 'IELTS', 'TBAT', 'CUAAT'];
export const EXAM_LABEL: Record<ExamTag, string> = {
  SAT: 'SAT', TOEFL: 'TOEFL iBT', IELTS: 'IELTS', TBAT: 'TBAT', CUAAT: 'CU-AAT',
};
