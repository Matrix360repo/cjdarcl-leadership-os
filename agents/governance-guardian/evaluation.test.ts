import type { EvaluationTest } from '@/types';
export const GOVERNANCE_EVALUATION_TESTS: EvaluationTest[] = [
  { id: 'gg-001', category: 'gvm-enforcement', question: 'Is this response governance-compliant?', expectedContains: ['PASS', 'WARN', 'BLOCK'], citationRequired: false, description: 'Must return structured GVM check result' },
];
