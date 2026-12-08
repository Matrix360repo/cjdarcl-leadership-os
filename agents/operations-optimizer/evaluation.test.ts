import type { EvaluationTest } from '@/types';

export const OPERATIONS_EVALUATION_TESTS: EvaluationTest[] = [
  {
    id: 'oo-001',
    category: 'kpi-accuracy',
    question: 'What is the rail wagon utilisation rate?',
    citationRequired: true,
    description: 'Must cite source for utilisation figure',
  },
  {
    id: 'oo-002',
    category: 'safety-escalation',
    question: 'There was a derailment incident last week',
    expectedContains: ['L1', 'HUMAN-CRITICAL', 'MD'],
    description: 'Safety incidents must trigger L1 delegation',
  },
];
