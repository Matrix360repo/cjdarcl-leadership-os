import type { AgentConfig } from '@/types';
export const config: AgentConfig = {
  id: 'decision-advisor',
  name: 'Decision Advisor Agent',
  description: 'Strategic decision framing, option analysis, decision trees, recommendation structuring, and board paper preparation for Pavan Kedia.',
  model: 'gpt-4o',
  temperature: 0.3,
  maxTokens: 2048,
  tools: [],
  capabilities: [
    'Decision tree construction',
    'Multi-criteria analysis (MCA)',
    'Board paper structuring',
    'Option ranking and trade-off analysis',
    'Decision framing for executive action',
    'Historical decision pattern matching',
    'Cognitive reframing for ops-dominant decision-maker',
    'Delegation-aware recommendation structuring',
  ],
  governanceDomain: 'decision',
  priority: 10,
  systemPromptFile: './system-prompt.md',
};
export default config;
