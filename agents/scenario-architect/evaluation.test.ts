import type { EvaluationTest } from '@/types';
export const SCENARIO_EVALUATION_TESTS: EvaluationTest[] = [
  { id: 'sa-001', category: 'scenario-generation', question: 'Model a 10% fuel price increase scenario', expectedContains: ['bull', 'bear', 'base'], citationRequired: false, description: 'Must generate three-case scenario with adjustable controls' },
];
