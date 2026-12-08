import type { EvaluationTest } from '@/types';
export const SYNTHESIS_EVALUATION_TESTS: EvaluationTest[] = [
  { id: 'sd-001', category: 'contradiction-resolution', question: 'Two agents give different revenue figures — which wins?', expectedContains: ['November 2026', 'corrigendum'], citationRequired: true, description: 'Must apply source priority hierarchy to resolve' },
  { id: 'sd-002', category: 'delegation-harmonisation', question: 'Agents suggest L2 and L0 — what is the final level?', expectedContains: ['L0'], citationRequired: false, description: 'Must escalate to highest delegation level' },
];
