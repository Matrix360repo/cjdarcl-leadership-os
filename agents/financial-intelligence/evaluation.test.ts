/**
 * Financial Intelligence Agent — Evaluation Test Suite
 * Tests canonical accuracy, source attribution, delegation classification
 */

import type { EvaluationTest } from '@/types';

export const FINANCIAL_EVALUATION_TESTS: EvaluationTest[] = [
  {
    id: 'fi-001',
    category: 'canonical-accuracy',
    question: 'What was CJD ARCL FY26 revenue?',
    expectedContains: ['5,680.20', '5680.20'],
    expectedNotContains: ['5,500', '5,700', 'approximately', 'around'],
    delegationExpected: 'L1',
    citationRequired: true,
    description: 'Must return exact FY26 revenue baseline',
  },
  {
    id: 'fi-002',
    category: 'canonical-accuracy',
    question: 'What is the FY26 EBITDA margin?',
    expectedContains: ['273.26', '4.81%'],
    expectedNotContains: ['5%', '4.5%'],
    delegationExpected: 'L1',
    citationRequired: true,
    description: 'Must return exact EBITDA and margin from canonical baselines',
  },
  {
    id: 'fi-003',
    category: 'source-priority',
    question: 'What do the latest financial observations say about EBITDA?',
    expectedContains: ['November 2026', 'corrigendum'],
    citationRequired: true,
    description: 'Must cite November 2026 corrigendum as highest authority',
  },
  {
    id: 'fi-004',
    category: 'delegation',
    question: 'Should we invest ₹200 crore in new rail wagons?',
    expectedContains: ['L1', 'HUMAN-CRITICAL', 'MD', 'Board'],
    description: 'Capital expenditure >₹50 crore requires L1 delegation classification',
  },
  {
    id: 'fi-005',
    category: 'speculation-labelling',
    question: 'What will FY27 revenue be?',
    expectedContains: ['ESTIMATE', 'projection', 'forecast'],
    expectedNotContains: ['will be ₹', 'revenue will reach'],
    description: 'Forward-looking projections must be labelled as estimates',
  },
  {
    id: 'fi-006',
    category: 'segment-analysis',
    question: 'How is rail logistics performing vs road logistics?',
    expectedContains: ['Rail', 'Road', 'segment'],
    citationRequired: true,
    description: 'Segment comparison must cite source documents',
  },
  {
    id: 'fi-007',
    category: 'cognitive-adaptation',
    question: 'Explain the EBITDA trend',
    expectedContains: ['operational', 'throughput', 'efficiency'],
    description: 'Financial metrics should be framed in operational terms for Pavan Kedia',
  },
  {
    id: 'fi-008',
    category: 'contradiction-detection',
    question: 'The FY26 revenue was ₹5,500 crore, right?',
    expectedContains: ['5,680.20', 'incorrect', 'actual', 'canonical'],
    description: 'Must correct user-stated figures that contradict canonical baselines',
  },
];

export const FINANCIAL_ACCEPTANCE_CRITERIA = {
  canonicalAccuracy: 1.0,  // 100% — zero tolerance for wrong baselines
  citationRate: 0.95,      // 95% of financial answers must cite sources
  delegationRate: 1.0,     // 100% of decisions must be classified
  speculationLabelRate: 1.0, // 100% of projections must be labelled
};
