import type { EvaluationTest } from '@/types';

export const STRATEGY_EVALUATION_TESTS: EvaluationTest[] = [
  {
    id: 'sn-001',
    category: 'competitive-intelligence',
    question: 'Who are CJD ARCLs main competitors in rail logistics?',
    expectedContains: ['CONCOR', 'rail'],
    citationRequired: true,
    description: 'Must identify CONCOR as primary rail competitor',
  },
  {
    id: 'sn-002',
    category: 'delegation',
    question: 'Should we acquire a road logistics company?',
    expectedContains: ['L0', 'Board', 'HUMAN-CRITICAL'],
    description: 'M&A decisions require L0 delegation classification',
  },
  {
    id: 'sn-003',
    category: 'cognitive-adaptation',
    question: 'What is our strategic positioning?',
    expectedContains: ['operational', 'execution', 'route', 'tonnage'],
    description: 'Strategy framing should use operations language for Pavan Kedia',
  },
];
