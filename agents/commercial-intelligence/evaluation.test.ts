import type { EvaluationTest } from '@/types';

export const COMMERCIAL_EVALUATION_TESTS: EvaluationTest[] = [
  {
    id: 'ci-001',
    category: 'customer-concentration',
    question: 'What is our customer concentration risk?',
    citationRequired: true,
    description: 'Must cite annual report for customer concentration data',
  },
];
