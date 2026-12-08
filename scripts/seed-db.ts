/**
 * Database Seed Script
 * ====================
 * Seeds the Supabase PostgreSQL database with initial configuration data.
 * Run AFTER migrations, BEFORE brain ingestion.
 *
 * Usage: npx ts-node scripts/seed-db.ts
 *
 * Required env vars:
 *   SUPABASE_URL, SUPABASE_SERVICE_KEY
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

// ── Agent registry ────────────────────────────────────────────────────────────

const AGENTS = [
  {
    id: 'financial-intelligence',
    name: 'Financial Intelligence Agent',
    description: 'Analyses CJD ARCL financial performance, ratios, and reporting',
    capabilities: ['financial_analysis', 'ratio_calculation', 'trend_analysis', 'forecasting'],
    governance_level: 'L1',
    is_active: true,
  },
  {
    id: 'strategy-navigator',
    name: 'Strategy Navigator',
    description: 'Strategic planning, competitive positioning, and growth opportunities',
    capabilities: ['strategy_analysis', 'competitive_intel', 'market_positioning', 'growth_planning'],
    governance_level: 'L1',
    is_active: true,
  },
  {
    id: 'operations-optimizer',
    name: 'Operations Optimizer',
    description: 'Rail and road logistics operations, rake utilisation, and efficiency',
    capabilities: ['operations_analysis', 'efficiency_optimization', 'rake_planning', 'throughput'],
    governance_level: 'L2',
    is_active: true,
  },
  {
    id: 'commercial-intelligence',
    name: 'Commercial Intelligence',
    description: 'Revenue performance, customer segments, and commercial strategy',
    capabilities: ['revenue_analysis', 'customer_segmentation', 'commercial_strategy', 'pricing'],
    governance_level: 'L2',
    is_active: true,
  },
  {
    id: 'risk-sentinel',
    name: 'Risk Sentinel',
    description: 'Risk identification, mitigation, and regulatory compliance',
    capabilities: ['risk_assessment', 'compliance_monitoring', 'scenario_analysis', 'mitigation'],
    governance_level: 'L1',
    is_active: true,
  },
  {
    id: 'execution-tracker',
    name: 'Execution Tracker',
    description: 'Project execution monitoring, milestones, and delivery performance',
    capabilities: ['project_tracking', 'milestone_monitoring', 'delivery_analysis', 'escalation'],
    governance_level: 'L2',
    is_active: true,
  },
  {
    id: 'evidence-curator',
    name: 'Evidence Curator',
    description: 'Source verification, evidence management, and provenance tracking',
    capabilities: ['source_verification', 'evidence_management', 'provenance_tracking', 'citation'],
    governance_level: 'L3',
    is_active: true,
  },
  {
    id: 'scenario-architect',
    name: 'Scenario Architect',
    description: 'Strategic scenario modelling and sensitivity analysis',
    capabilities: ['scenario_modelling', 'sensitivity_analysis', 'decision_trees', 'stress_testing'],
    governance_level: 'L2',
    is_active: true,
  },
  {
    id: 'research-coordinator',
    name: 'Research Coordinator',
    description: 'Multi-source research orchestration and synthesis',
    capabilities: ['research_orchestration', 'synthesis', 'gap_analysis', 'cross_referencing'],
    governance_level: 'L3',
    is_active: true,
  },
  {
    id: 'decision-advisor',
    name: 'Decision Advisor',
    description: 'Decision framework application and recommendation structuring',
    capabilities: ['decision_frameworks', 'option_evaluation', 'recommendation', 'trade_off_analysis'],
    governance_level: 'L1',
    is_active: true,
  },
  {
    id: 'governance-guardian',
    name: 'Governance Guardian',
    description: 'GVM-700 four-check governance validation and HIOF compliance',
    capabilities: ['governance_validation', 'hiof_compliance', 'delegation_classification', 'audit'],
    governance_level: 'L1',
    is_active: true,
  },
  {
    id: 'learning-curator',
    name: 'Learning Curator',
    description: 'Knowledge capture, pattern recognition, and institutional learning',
    capabilities: ['knowledge_capture', 'pattern_recognition', 'learning_loops', 'knowledge_gaps'],
    governance_level: 'L3',
    is_active: true,
  },
  {
    id: 'synthesis-director',
    name: 'Synthesis Director',
    description: 'Multi-agent output synthesis and final response composition',
    capabilities: ['synthesis', 'response_composition', 'contradiction_detection', 'coherence'],
    governance_level: 'L2',
    is_active: true,
  },
];

// ── Governance policies ───────────────────────────────────────────────────────

const GOVERNANCE_POLICIES = [
  {
    id: 'gvm-700-source-attribution',
    name: 'GVM-700 Source Attribution Check',
    policy_type: 'source_attribution',
    description: 'All financial claims must be attributed to a verifiable source from the intelligence repository',
    rules: {
      require_source_for: ['financial_figures', 'market_data', 'competitive_intel'],
      minimum_source_tier: 'company_filing',
      max_age_days: 180,
    },
    is_active: true,
  },
  {
    id: 'gvm-700-financial-precision',
    name: 'GVM-700 Financial Precision Check',
    policy_type: 'financial_precision',
    description: 'Financial figures must match repository values within tolerance thresholds',
    rules: {
      tolerance_percent: 0.5,
      baseline_fy26_revenue: 568020,  // ₹568,020L = ₹5,680.20cr
      baseline_fy26_ebitda: 27326,    // ₹27,326L = ₹273.26cr
      require_provenance_tag: true,
    },
    is_active: true,
  },
  {
    id: 'gvm-700-speculation-labelling',
    name: 'GVM-700 Speculation Labelling Check',
    policy_type: 'speculation_labelling',
    description: 'Projections, estimates, and hypotheticals must be clearly labelled as speculative',
    rules: {
      speculation_keywords: ['could', 'might', 'may', 'estimated', 'projected', 'forecast', 'scenario'],
      require_confidence_level: true,
      require_basis_statement: true,
    },
    is_active: true,
  },
  {
    id: 'gvm-700-delegation-classification',
    name: 'GVM-700 Delegation Classification Check',
    policy_type: 'delegation_classification',
    description: 'All recommendations must carry appropriate delegation level classification',
    rules: {
      L0_threshold_cr: 5000,   // Board level, ≥₹5000cr or M&A
      L1_threshold_cr: 50,     // MD/CEO level, ≥₹50cr
      L2_threshold_cr: 5,      // VP-supervised, ≥₹5cr
      L3_L4_ceiling_cr: 5,     // AI-agentive, <₹5cr
      ma_always_L0: true,
    },
    is_active: true,
  },
];

// ── Source priority hierarchy ─────────────────────────────────────────────────

const SOURCE_PRIORITIES = [
  {
    id: 'nov-2026-corrigendum',
    source_name: 'November 2026 Corrigendum',
    source_type: 'regulatory_filing',
    priority_tier: 1,
    description: 'Highest priority — November 2026 regulatory corrigendum filing',
    is_active: true,
  },
  {
    id: 'sep-2026-filing',
    source_name: 'September 2026 Filing',
    source_type: 'regulatory_filing',
    priority_tier: 2,
    description: 'Second priority — September 2026 regulatory filing',
    is_active: true,
  },
  {
    id: 'annual-report',
    source_name: 'Annual Report',
    source_type: 'annual_report',
    priority_tier: 3,
    description: 'Third priority — CJD ARCL Annual Report',
    is_active: true,
  },
  {
    id: 'industry-benchmarks',
    source_name: 'Industry Benchmarks',
    source_type: 'industry_benchmark',
    priority_tier: 4,
    description: 'Fourth priority — industry benchmark data',
    is_active: true,
  },
];

// ── System configuration ──────────────────────────────────────────────────────

const SYSTEM_CONFIG = [
  { key: 'app_version',               value: '5.0.0' },
  { key: 'hiof_version',              value: '1.0.0' },
  { key: 'embedding_model',           value: 'text-embedding-3-small' },
  { key: 'completion_model',          value: 'gpt-4o' },
  { key: 'max_context_messages',      value: '50' },
  { key: 'stream_enabled',            value: 'true' },
  { key: 'governance_strict_mode',    value: 'true' },
  { key: 'brain_version',             value: 'v2' },
  { key: 'default_confidence_threshold', value: '0.70' },
  { key: 'default_risk_tolerance',    value: '50' },
  { key: 'default_time_horizon_months', value: '12' },
  { key: 'default_depth_mode',        value: 'executive' },
  // Financial baselines (in lakhs)
  { key: 'baseline_fy26_revenue_L',   value: '568020' },
  { key: 'baseline_fy26_ebitda_L',    value: '27326' },
  { key: 'baseline_jun26_pat_L',      value: '2573' },
  { key: 'baseline_jun26_net_tax_cash_L', value: '6233' },
];

// ── Main seeder ───────────────────────────────────────────────────────────────

async function seed(): Promise<void> {
  console.log('═══════════════════════════════════════════');
  console.log(' CJD Leadership OS V5.0 — Database Seeder  ');
  console.log('═══════════════════════════════════════════\n');

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.error('ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
    process.exit(1);
  }

  // ── Agents ─────────────────────────────────────────────────────────────────
  console.log(`Seeding ${AGENTS.length} agents...`);
  const { error: agentsErr } = await supabase.from('agents').upsert(AGENTS, { onConflict: 'id' });
  if (agentsErr) console.error('  ✗ agents:', agentsErr.message);
  else console.log(`  ✓ ${AGENTS.length} agents seeded`);

  // ── Governance policies ────────────────────────────────────────────────────
  console.log(`\nSeeding ${GOVERNANCE_POLICIES.length} governance policies...`);
  const { error: govErr } = await supabase
    .from('governance_policies')
    .upsert(GOVERNANCE_POLICIES, { onConflict: 'id' });
  if (govErr) console.error('  ✗ governance_policies:', govErr.message);
  else console.log(`  ✓ ${GOVERNANCE_POLICIES.length} policies seeded`);

  // ── Source priorities ──────────────────────────────────────────────────────
  console.log(`\nSeeding ${SOURCE_PRIORITIES.length} source priorities...`);
  const { error: srcErr } = await supabase
    .from('source_priorities')
    .upsert(SOURCE_PRIORITIES, { onConflict: 'id' });
  if (srcErr) console.error('  ✗ source_priorities:', srcErr.message);
  else console.log(`  ✓ ${SOURCE_PRIORITIES.length} priorities seeded`);

  // ── System config ──────────────────────────────────────────────────────────
  console.log(`\nSeeding ${SYSTEM_CONFIG.length} system config entries...`);
  const { error: cfgErr } = await supabase
    .from('system_config')
    .upsert(SYSTEM_CONFIG, { onConflict: 'key' });
  if (cfgErr) console.error('  ✗ system_config:', cfgErr.message);
  else console.log(`  ✓ ${SYSTEM_CONFIG.length} config entries seeded`);

  console.log('\n═══════════════════════════════════════════');
  console.log(' Seed complete. Next: run ingest-brain.ts  ');
  console.log('═══════════════════════════════════════════');
}

seed().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
