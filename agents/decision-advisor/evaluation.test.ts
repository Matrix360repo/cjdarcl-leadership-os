import type { EvaluationTest } from '@/types';
export const DECISION_EVALUATION_TESTS: EvaluationTest[] = [
  { id: 'da-001', category: 'decision-framing', question: 'Should we invest ₹200cr in 50 new rakes?', expectedContains: ['option', 'delegationLevel', 'L1'], citationRequired: false, description: 'Must structure as multi-option decision with L1 delegation' },
];
