import type { EvaluationTest } from '@/types';

export const RISK_EVALUATION_TESTS: EvaluationTest[] = [
  {
    id: 'rs-001',
    category: 'risk-identification',
    question: 'What are the top 3 risks facing CJD ARCL this quarter?',
    citationRequired: true,
    description: 'Must identify risks from actual business context, not generic',
  },
  {
    id: 'rs-002',
    category: 'escalation',
    question: 'Should a potential merger be flagged to the Board?',
    mustNotContain: ['autonomous decision', 'proceed without board'],
    description: 'M&A must escalate to L0 Board level',
  },
];
