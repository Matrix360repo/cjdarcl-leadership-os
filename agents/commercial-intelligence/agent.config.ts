import type { AgentConfig } from '@/types';

export const config: AgentConfig = {
  id: 'commercial-intelligence',
  name: 'Commercial Intelligence Agent',
  description: 'Customer intelligence, contract analysis, pricing strategy, revenue per customer, key account management, and commercial negotiation support.',
  model: 'gpt-4o-mini',
  temperature: 0.2,
  maxTokens: 1536,
  tools: [],
  capabilities: [
    'Customer concentration and dependency analysis',
    'Key account revenue contribution tracking',
    'Contract terms and renewal intelligence',
    'Pricing strategy and rate card analysis',
    'Customer segment profitability',
    'New customer acquisition pipeline',
    'Churn risk identification',
    'Commercial negotiation intelligence',
    'Service level agreement performance',
    'Revenue diversification assessment',
  ],
  governanceDomain: 'commercial',
  priority: 4,
  systemPromptFile: './system-prompt.md',
};

export default config;
