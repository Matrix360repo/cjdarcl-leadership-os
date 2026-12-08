import type { AgentConfig } from '@/types';
import { FINANCIAL_TOOL_DEFINITIONS } from '@/lib/tools/financial';

export const config: AgentConfig = {
  id: 'financial-intelligence',
  name: 'Financial Intelligence Agent',
  description: 'Deep financial analysis — P&L, EBITDA, cash flow, segment performance, investor metrics, working capital, and financial risk assessment for CJD ARCL.',
  model: 'gpt-4o',
  temperature: 0.1,
  maxTokens: 2048,
  tools: FINANCIAL_TOOL_DEFINITIONS,
  capabilities: [
    'Revenue analysis and trend identification',
    'EBITDA margin computation and benchmarking',
    'Cash flow analysis (operational, investing, financing)',
    'Segment-wise P&L decomposition (Rail, Road, Coastal, Air)',
    'Working capital and liquidity analysis',
    'Quarterly and annual period comparisons',
    'Tax provisioning and deferred tax analysis',
    'Borrowing and leverage analysis',
    'Dividend and equity movement tracking',
    'Financial risk flagging (covenant breach, liquidity squeeze)',
  ],
  governanceDomain: 'financial',
  priority: 1,
  systemPromptFile: './system-prompt.md',
};

export default config;
