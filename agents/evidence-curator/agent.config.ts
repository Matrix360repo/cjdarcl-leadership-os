import type { AgentConfig } from '@/types';
export const config: AgentConfig = {
  id: 'evidence-curator',
  name: 'Evidence Curator Agent',
  description: 'Source validation, citation management, data provenance tracking, and evidence quality assurance for the Company Intelligence Brain.',
  model: 'gpt-4o-mini',
  temperature: 0.0,
  maxTokens: 1024,
  tools: [],
  capabilities: [
    'Source priority hierarchy enforcement',
    'Citation chain validation',
    'Data provenance tagging',
    'Cross-source conflict detection',
    'Evidence gap identification',
    'Filing date chronology management',
    'Corrigendum vs original reconciliation',
    'Source transparency reporting',
  ],
  governanceDomain: 'evidence',
  priority: 7,
  systemPromptFile: './system-prompt.md',
};
export default config;
