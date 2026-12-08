import type { EvaluationTest } from '@/types';
export const EXECUTION_EVALUATION_TESTS: EvaluationTest[] = [
  { id: 'et-001', category: 'milestone-tracking', question: 'Which projects are behind schedule?', citationRequired: false, description: 'Returns RAG status for active projects' },
];
