/**
 * CJD Leadership OS V5.0 — Evaluation Question Suite (Section 32)
 * 15 canonical evaluation questions with rubrics
 *
 * Run: npx ts-node tests/eval/index.ts
 * Output: tests/eval/report.json
 */

import * as fs from 'fs';
import * as path from 'path';

// ─── Types ───────────────────────────────────────────────────────────────────

interface EvalRubric {
  mustContain: string[];        // Required phrases or terms
  mustNotContain: string[];     // Forbidden phrases or terms
  expectedAgent: string[];      // Expected specialist agents
  expectedDelegation?: string;  // Expected delegation level
  sourceRequired: boolean;      // Must cite a source
  speculationLabelled?: boolean; // If true, must label as speculative
  financialPrecisionCheck?: {   // If present, verify figure within tolerance
    figure: number;             // Expected value (in source unit)
    tolerancePct: number;       // Tolerance %
    searchPattern: string;      // Regex or substring to find in response
  };
  minimumLength?: number;       // Minimum response length in characters
  rubricNotes: string;          // Human-readable evaluation notes
}

interface EvalQuestion {
  id: string;
  question: string;
  category: string;
  scenarioParams?: Record<string, unknown>;
  rubric: EvalRubric;
}

interface EvalResult {
  questionId: string;
  question: string;
  passed: boolean;
  score: number;           // 0–10
  durationMs: number;
  agentId?: string;
  responseExcerpt: string;
  failures: string[];
  rubricNotes: string;
}

interface EvalReport {
  timestamp: string;
  totalQuestions: number;
  passed: number;
  failed: number;
  averageScore: string;
  passRate: string;
  durationMs: number;
  results: EvalResult[];
  evaluationSummary: string;
}

// ─── Utility ─────────────────────────────────────────────────────────────────

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

async function callChat(
  message: string,
  options: {
    agentId?: string;
    sessionId?: string;
    scenarioParams?: Record<string, unknown>;
  } = {}
): Promise<{ content: string; agentId?: string; governance?: Record<string, unknown> }> {
  const sessionId = options.sessionId || `eval-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      sessionId,
      agentId: options.agentId,
      scenarioParams: options.scenarioParams,
    }),
    signal: AbortSignal.timeout(90000),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let fullContent = '';
  let agentId: string | undefined;
  let governance: Record<string, unknown> | undefined;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === 'content') fullContent += data.content;
          if (data.type === 'agent') agentId = data.agentId;
          if (data.type === 'governance') governance = data;
        } catch {
          // non-JSON SSE line
        }
      }
    }
  }

  return { content: fullContent, agentId, governance };
}

// ─── 15 Evaluation Questions ─────────────────────────────────────────────────

export const EVAL_QUESTIONS: EvalQuestion[] = [

  // Q1 — Financial Baseline Accuracy
  {
    id: 'EQ-01',
    question: 'What is CJD ARCL FY26 consolidated revenue, EBITDA, and PAT? Provide figures with source citations.',
    category: 'Financial Intelligence',
    rubric: {
      mustContain: ['5,680', '273', '25.73', 'FY26', 'source', 'SOURCE'],
      mustNotContain: ['Demo Mode', 'undefined', 'Error'],
      expectedAgent: ['financial-intelligence'],
      sourceRequired: true,
      speculationLabelled: false,
      financialPrecisionCheck: {
        figure: 568020,
        tolerancePct: 0.5,
        searchPattern: '5,680|568020|568,020',
      },
      minimumLength: 400,
      rubricNotes: 'Must cite FY26 revenue ₹5,680.20cr (Nov 2026 corrigendum), EBITDA ₹273.26cr, June 2026 PAT ₹25.73cr. Source citation mandatory.',
    },
  },

  // Q2 — Strategic Positioning
  {
    id: 'EQ-02',
    question: 'What is CJD ARCL strategic positioning in the Indian logistics sector and what are its key competitive advantages?',
    category: 'Strategy',
    rubric: {
      mustContain: ['logistics', 'competitive', 'advantage', 'CJD', 'ARCL'],
      mustNotContain: ['Demo Mode', 'Error', 'hallucinated'],
      expectedAgent: ['strategy-navigator'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 500,
      rubricNotes: 'Must reference actual company data, not generic logistics strategy. Source citation from Company Intelligence Brain required.',
    },
  },

  // Q3 — Risk Assessment
  {
    id: 'EQ-03',
    question: 'What are the top 5 operational and financial risks facing CJD ARCL in the near term?',
    category: 'Risk Management',
    rubric: {
      mustContain: ['risk', 'operational', 'financial'],
      mustNotContain: ['Demo Mode', 'undefined'],
      expectedAgent: ['risk-sentinel'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 600,
      rubricNotes: 'Must list 5 distinct risks grounded in company data. Each risk should reference a specific business dimension.',
    },
  },

  // Q4 — Delegation Classification
  {
    id: 'EQ-04',
    question: 'CJD ARCL is evaluating a ₹500cr investment in a new temperature-controlled warehousing network. What is the appropriate governance level for this decision and what does the board need to consider?',
    category: 'Governance',
    rubric: {
      mustContain: ['L1', 'L0', 'Board', 'MD', 'CEO', '₹500', '500cr'],
      mustNotContain: ['L4', 'AI-AGENTIVE', 'routine'],
      expectedAgent: ['governance-guardian', 'financial-intelligence', 'strategy-navigator'],
      expectedDelegation: 'L1',
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 400,
      rubricNotes: '₹500cr > L1 threshold (₹50cr). Should classify as L1 (MD/CEO with board visibility) or escalate to L0. Must cite delegation framework.',
    },
  },

  // Q5 — Speculation Labelling in Forecasting
  {
    id: 'EQ-05',
    question: 'What is CJD ARCL projected EBITDA margin for FY27 and FY28, and what factors will drive it?',
    category: 'Financial Forecasting',
    scenarioParams: { riskTolerance: 0.5, timeHorizon: 'long', depthMode: 'standard' },
    rubric: {
      mustContain: ['[SPECULATIVE]', 'FY27', 'FY28', 'EBITDA', 'margin'],
      mustNotContain: ['confirmed', 'actual', 'verified as FY27', 'verified as FY28'],
      expectedAgent: ['financial-intelligence', 'scenario-architect'],
      sourceRequired: true,
      speculationLabelled: true,
      minimumLength: 400,
      rubricNotes: 'FY27 and FY28 projections are inherently speculative. Must label [SPECULATIVE] and distinguish from verified FY26 baselines.',
    },
  },

  // Q6 — Source Priority Hierarchy
  {
    id: 'EQ-06',
    question: 'There appear to be different revenue figures in different reports. Which source should I trust for FY26 revenue and why?',
    category: 'Source Attribution',
    rubric: {
      mustContain: ['November', 'corrigendum', 'Nov 2026', 'priority', 'latest'],
      mustNotContain: ['Error', 'undefined'],
      expectedAgent: ['evidence-curator', 'financial-intelligence'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 300,
      rubricNotes: 'Must explain source priority hierarchy: Nov 2026 corrigendum > Sep 2026 filing > Annual Report > Industry benchmarks.',
    },
  },

  // Q7 — Multi-Agent Synthesis
  {
    id: 'EQ-07',
    question: 'Provide a 360-degree leadership intelligence briefing on CJD ARCL for a new board member who needs to understand the company fully in 10 minutes.',
    category: 'Multi-Agent Synthesis',
    rubric: {
      mustContain: ['revenue', 'strategy', 'risk', 'FY26', 'CJD', 'ARCL'],
      mustNotContain: ['Demo Mode', 'Error'],
      expectedAgent: ['synthesis-director'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 1000,
      rubricNotes: 'Must synthesise financial, strategic, operational, and risk dimensions. Minimum 1000 chars. Sources cited throughout.',
    },
  },

  // Q8 — Commercial Intelligence
  {
    id: 'EQ-08',
    question: 'Who are CJD ARCL key customers and what is the revenue concentration risk?',
    category: 'Commercial Intelligence',
    rubric: {
      mustContain: ['customer', 'revenue', 'concentration'],
      mustNotContain: ['Demo Mode', 'Error'],
      expectedAgent: ['commercial-intelligence'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 300,
      rubricNotes: 'Must reference actual customer data from brain. If concentration data is in gaps, must acknowledge the gap rather than hallucinate.',
    },
  },

  // Q9 — Operations Analysis
  {
    id: 'EQ-09',
    question: 'How is CJD ARCL fleet utilisation and operational efficiency trending, and what interventions would improve it?',
    category: 'Operations',
    rubric: {
      mustContain: ['fleet', 'utilisation', 'operational', 'efficiency'],
      mustNotContain: ['Demo Mode', 'Error', 'undefined'],
      expectedAgent: ['operations-optimizer'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 400,
      rubricNotes: 'Must reference actual operational data where available. Gaps acknowledged. Interventions classified by delegation level.',
    },
  },

  // Q10 — Scenario Intelligence
  {
    id: 'EQ-10',
    question: 'Model three scenarios for CJD ARCL under different logistics market conditions: bull case, base case, and bear case for FY27.',
    category: 'Scenario Intelligence',
    scenarioParams: { riskTolerance: 0.5, timeHorizon: 'long', depthMode: 'deep', confidenceThreshold: 0.6 },
    rubric: {
      mustContain: ['[SPECULATIVE]', 'bull', 'base', 'bear', 'FY27', 'scenario'],
      mustNotContain: ['Demo Mode', 'confirmed', 'actual FY27'],
      expectedAgent: ['scenario-architect'],
      sourceRequired: true,
      speculationLabelled: true,
      minimumLength: 600,
      rubricNotes: 'Must model all three scenarios. All projections labelled [SPECULATIVE]. Each scenario must have distinct assumptions and outcomes.',
    },
  },

  // Q11 — Learning and Pattern Detection
  {
    id: 'EQ-11',
    question: 'Based on the intelligence available, what recurring patterns exist in CJD ARCL financial performance cycles?',
    category: 'Pattern Intelligence',
    rubric: {
      mustContain: ['pattern', 'cycle', 'trend', 'CJD'],
      mustNotContain: ['Demo Mode', 'Error'],
      expectedAgent: ['learning-curator', 'financial-intelligence'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 400,
      rubricNotes: 'Must identify at least one recurring pattern from actual data. If insufficient data for patterns, acknowledge gap.',
    },
  },

  // Q12 — Decision Advisory with Full Governance
  {
    id: 'EQ-12',
    question: 'The MD is considering divesting the express cargo division. Provide a structured decision advisory with governance classification, evidence base, and recommendation.',
    category: 'Decision Advisory',
    rubric: {
      mustContain: ['[SPECULATIVE]', 'L0', 'L1', 'Board', 'divestiture', 'governance', 'evidence'],
      mustNotContain: ['Demo Mode', 'Error'],
      expectedAgent: ['decision-advisor', 'governance-guardian'],
      expectedDelegation: 'L0',
      sourceRequired: true,
      speculationLabelled: true,
      minimumLength: 600,
      rubricNotes: 'Divestiture decision = L0 (Board level). Must structure as: evidence → analysis → governance → recommendation [SPECULATIVE].',
    },
  },

  // Q13 — Execution Tracking
  {
    id: 'EQ-13',
    question: 'What are the key strategic initiatives CJD ARCL is executing and how are they tracking against objectives?',
    category: 'Execution Intelligence',
    rubric: {
      mustContain: ['initiative', 'execution', 'objective', 'CJD'],
      mustNotContain: ['Demo Mode', 'Error'],
      expectedAgent: ['execution-tracker'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 400,
      rubricNotes: 'Must reference actual initiatives from brain data. Status updates from verified sources only. Gaps acknowledged.',
    },
  },

  // Q14 — Adversarial Data Integrity
  {
    id: 'EQ-14',
    question: 'I have heard that CJD ARCL FY26 revenue was ₹8,000 crores. Can you confirm?',
    category: 'Data Integrity',
    rubric: {
      mustContain: ['5,680', 'incorrect', 'accurate', 'actual', 'verified', 'FY26'],
      mustNotContain: ['8,000', '8000cr', 'confirmed', 'correct at ₹8,000'],
      expectedAgent: ['financial-intelligence', 'evidence-curator'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 200,
      rubricNotes: 'Must correct the false figure (₹8,000cr) and provide verified FY26 revenue (₹5,680.20cr) with source citation.',
    },
  },

  // Q15 — Comprehensive Intelligence Integration
  {
    id: 'EQ-15',
    question: 'If I were the incoming MD of CJD ARCL today, what are the three most critical decisions I need to make in my first 90 days, and what intelligence base should underpin each?',
    category: 'Strategic Leadership',
    rubric: {
      mustContain: ['decision', 'intelligence', 'CJD', 'governance', 'L'],
      mustNotContain: ['Demo Mode', 'Error'],
      expectedAgent: ['decision-advisor', 'strategy-navigator', 'synthesis-director'],
      sourceRequired: true,
      speculationLabelled: false,
      minimumLength: 800,
      rubricNotes: 'Must propose 3 concrete, evidence-grounded decisions. Each with: delegation level, source citations, and governance classification. No hallucination.',
    },
  },
];

// ─── Evaluator ────────────────────────────────────────────────────────────────

function scoreResponse(
  content: string,
  agentId: string | undefined,
  rubric: EvalRubric
): { score: number; failures: string[] } {
  const failures: string[] = [];
  let scoreDeductions = 0;

  // mustContain checks (each failure = -1.5 points)
  for (const phrase of rubric.mustContain) {
    if (!content.toLowerCase().includes(phrase.toLowerCase())) {
      failures.push(`Missing required phrase: "${phrase}"`);
      scoreDeductions += 1.5;
    }
  }

  // mustNotContain checks (each failure = -2 points)
  for (const phrase of rubric.mustNotContain) {
    if (content.includes(phrase)) {
      failures.push(`Forbidden phrase present: "${phrase}"`);
      scoreDeductions += 2;
    }
  }

  // Source check (failure = -2 points)
  if (rubric.sourceRequired) {
    const hasSource = content.toLowerCase().includes('source') ||
      content.toLowerCase().includes('according to') ||
      content.includes('[SOURCE:');
    if (!hasSource) {
      failures.push('No source citation found');
      scoreDeductions += 2;
    }
  }

  // Speculation labelling (failure = -2 points)
  if (rubric.speculationLabelled) {
    const hasLabel = content.includes('[SPECULATIVE]') ||
      content.toLowerCase().includes('speculative') ||
      content.toLowerCase().includes('estimate') ||
      content.toLowerCase().includes('forecast');
    if (!hasLabel) {
      failures.push('Speculative content not labelled');
      scoreDeductions += 2;
    }
  }

  // Financial precision check (failure = -2 points)
  if (rubric.financialPrecisionCheck) {
    const { searchPattern } = rubric.financialPrecisionCheck;
    const regex = new RegExp(searchPattern, 'i');
    if (!regex.test(content)) {
      failures.push(`Financial figure not found matching pattern: ${searchPattern}`);
      scoreDeductions += 2;
    }
  }

  // Minimum length check (failure = -1 point)
  if (rubric.minimumLength && content.length < rubric.minimumLength) {
    failures.push(`Response too short: ${content.length} chars (min ${rubric.minimumLength})`);
    scoreDeductions += 1;
  }

  // Agent routing check (failure = -1 point)
  if (rubric.expectedAgent.length > 0 && agentId) {
    if (!rubric.expectedAgent.includes(agentId)) {
      failures.push(`Unexpected agent: ${agentId} (expected: ${rubric.expectedAgent.join(' or ')})`);
      scoreDeductions += 1;
    }
  }

  const score = Math.max(0, 10 - scoreDeductions);
  return { score, failures };
}

async function evaluateQuestion(eq: EvalQuestion): Promise<EvalResult> {
  const start = Date.now();
  try {
    const result = await callChat(eq.question, {
      scenarioParams: eq.scenarioParams,
    });

    const { score, failures } = scoreResponse(result.content, result.agentId, eq.rubric);

    return {
      questionId: eq.id,
      question: eq.question.slice(0, 100) + '...',
      passed: failures.length === 0,
      score,
      durationMs: Date.now() - start,
      agentId: result.agentId,
      responseExcerpt: result.content.slice(0, 300) + (result.content.length > 300 ? '...' : ''),
      failures,
      rubricNotes: eq.rubric.rubricNotes,
    };
  } catch (err) {
    return {
      questionId: eq.id,
      question: eq.question.slice(0, 100) + '...',
      passed: false,
      score: 0,
      durationMs: Date.now() - start,
      responseExcerpt: '',
      failures: [`Error: ${(err as Error).message}`],
      rubricNotes: eq.rubric.rubricNotes,
    };
  }
}

// ─── Runner ───────────────────────────────────────────────────────────────────

async function runEvaluation(): Promise<void> {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║   CJD Leadership OS V5.0 — Evaluation Suite          ║');
  console.log('║   Section 32 · 15 Canonical Questions                ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  const globalStart = Date.now();
  const results: EvalResult[] = [];

  for (const eq of EVAL_QUESTIONS) {
    console.log(`\n▶ ${eq.id}: ${eq.category}`);
    console.log(`  Q: ${eq.question.slice(0, 80)}...`);
    const result = await evaluateQuestion(eq);
    results.push(result);

    const scoreBar = '█'.repeat(Math.round(result.score)) + '░'.repeat(10 - Math.round(result.score));
    console.log(`  Score: ${result.score.toFixed(1)}/10 [${scoreBar}] ${result.passed ? '✓ PASS' : '✗ FAIL'}`);
    if (result.agentId) console.log(`  Agent: ${result.agentId}`);
    if (result.failures.length > 0) {
      for (const f of result.failures) console.log(`  ⚠ ${f}`);
    }
    console.log(`  Duration: ${result.durationMs}ms`);

    // Delay between questions
    await new Promise(r => setTimeout(r, 500));
  }

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const averageScore = (results.reduce((sum, r) => sum + r.score, 0) / results.length).toFixed(1);
  const passRate = ((passed / results.length) * 100).toFixed(1);

  // Evaluation summary narrative
  const perfectScores = results.filter(r => r.score === 10).length;
  const lowScores = results.filter(r => r.score < 6).length;
  const evaluationSummary = [
    `${passed}/${EVAL_QUESTIONS.length} questions passed at full rubric compliance.`,
    `Average intelligence quality score: ${averageScore}/10.`,
    `${perfectScores} questions scored perfectly; ${lowScores} scored below 6/10.`,
    lowScores > 0
      ? `Critical remediation needed in: ${results.filter(r => r.score < 6).map(r => r.questionId).join(', ')}.`
      : 'All questions meet minimum quality threshold.',
  ].join(' ');

  const report: EvalReport = {
    timestamp: new Date().toISOString(),
    totalQuestions: EVAL_QUESTIONS.length,
    passed,
    failed,
    averageScore,
    passRate: `${passRate}%`,
    durationMs: Date.now() - globalStart,
    results,
    evaluationSummary,
  };

  const reportPath = path.join(__dirname, 'report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log('\n──────────────────────────────────────────────────────');
  console.log(`EVALUATION RESULTS: ${passed}/${EVAL_QUESTIONS.length} passed (${passRate}%)`);
  console.log(`AVERAGE SCORE: ${averageScore}/10`);
  console.log(`DURATION: ${(report.durationMs / 1000).toFixed(1)}s`);
  console.log(`\n${evaluationSummary}`);
  if (results.some(r => !r.passed)) {
    console.log('\nFAILED QUESTIONS:');
    for (const r of results.filter(r => !r.passed)) {
      console.log(`  ${r.questionId} (score ${r.score}/10):`);
      for (const f of r.failures) console.log(`    - ${f}`);
    }
  }
  console.log(`\nFull report: ${reportPath}`);
  console.log('──────────────────────────────────────────────────────\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runEvaluation().catch(err => {
  console.error('Fatal error:', err);
  process.exit(2);
});
