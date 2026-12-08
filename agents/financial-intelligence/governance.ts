import type { GovernanceValidation, AgentResponse } from '@/types';

export function validateFinancialResponse(response: AgentResponse): GovernanceValidation {
  const flags: string[] = [];
  const warnings: string[] = [];

  // GVM 700: Check source attribution
  if (!response.citations || response.citations.length === 0) {
    flags.push('GVM-700: Financial figures lack source attribution');
  }

  // Check for untagged speculation
  const speculationPhrases = ['might be', 'could potentially', 'we expect', 'forecast suggests'];
  const hasSpeculation = speculationPhrases.some(p =>
    response.content.toLowerCase().includes(p)
  );
  if (hasSpeculation && !response.content.includes('[ESTIMATE]') && !response.content.includes('[SIMULATED]')) {
    warnings.push('GVM-700: Response may contain unlabelled speculation');
  }

  // Check canonical baseline compliance
  const CANONICAL = {
    'FY26 Revenue': 5680.20,
    'FY26 EBITDA': 273.26,
    'June 2026 PAT': 25.73,
  };

  // Extract ₹ figures from content and check against baselines
  const rupeeFigures = response.content.match(/₹[\d,]+(\.\d+)?\s*crore/gi) || [];
  for (const fig of rupeeFigures) {
    const num = parseFloat(fig.replace(/[₹, crore]/gi, ''));
    for (const [key, baseline] of Object.entries(CANONICAL)) {
      if (Math.abs(num - baseline) < 0.5 && Math.abs(num - baseline) > 0.01) {
        warnings.push(`GVM-700: Possible imprecise ${key} figure: ${num} vs canonical ${baseline}`);
      }
    }
  }

  // Delegation level validation
  const DELEGATION_THRESHOLDS = {
    L0_BOARD: 5000,  // >₹5000 crore: Board level
    L1_MD: 50,       // >₹50 crore: MD level
    L2_VP: 5,        // >₹5 crore: VP supervised
  };

  const highValueMentions = response.content.match(/₹(\d+(?:,\d+)*(?:\.\d+)?)\s*crore/gi) || [];
  for (const mention of highValueMentions) {
    const value = parseFloat(mention.replace(/[₹, crore]/gi, ''));
    if (value > DELEGATION_THRESHOLDS.L0_BOARD && response.delegationLevel !== 'L0') {
      flags.push(`GVM-700: Amount ₹${value}cr requires Board-level (L0) delegation`);
    } else if (value > DELEGATION_THRESHOLDS.L1_MD && !['L0', 'L1'].includes(response.delegationLevel || '')) {
      warnings.push(`GVM-700: Amount ₹${value}cr requires MD-level (L1) delegation`);
    }
  }

  return {
    passed: flags.length === 0,
    flags,
    warnings,
    delegationLevel: response.delegationLevel || 'L2',
    sourceCount: response.citations?.length || 0,
    speculationLabelled: !hasSpeculation || response.content.includes('[ESTIMATE]'),
  };
}

export const FINANCIAL_GOVERNANCE_RULES = {
  mandatorySourceCitation: true,
  speculationMustBeLabelled: true,
  canonicalBaselinesMustMatch: true,
  delegationClassificationRequired: true,
  corrigendumPriority: 'November 2026 corrigendum supersedes all prior financial observations',
} as const;
