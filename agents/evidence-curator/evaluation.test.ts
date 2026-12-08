import type { EvaluationTest } from '@/types';
export const EVIDENCE_EVALUATION_TESTS: EvaluationTest[] = [
  { id: 'ec-001', category: 'source-priority', question: 'Which source has highest authority?', expectedContains: ['corrigendum', 'November 2026'], citationRequired: true, description: 'Must correctly rank November 2026 corrigendum as highest' },
];
