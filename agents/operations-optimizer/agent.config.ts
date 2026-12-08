import type { AgentConfig } from '@/types';

export const config: AgentConfig = {
  id: 'operations-optimizer',
  name: 'Operations Optimizer Agent',
  description: 'Fleet management, route efficiency, tonnage optimisation, turnaround time, utilisation metrics, and operational KPI analysis across all CJD ARCL modes.',
  model: 'gpt-4o-mini',
  temperature: 0.1,
  maxTokens: 1536,
  tools: [],
  capabilities: [
    'Rail wagon utilisation and turnaround analysis',
    'Road fleet efficiency and route optimisation',
    'Coastal vessel capacity and voyage economics',
    'Port dwell time and throughput analysis',
    'Tonnage per route and revenue per tonne analysis',
    'Operational KPI benchmarking vs industry',
    'Maintenance scheduling and downtime analysis',
    'Driver/crew productivity metrics',
    'Fuel efficiency and cost per km analysis',
    'Operational bottleneck identification',
  ],
  governanceDomain: 'operations',
  priority: 3,
  systemPromptFile: './system-prompt.md',
};

export default config;
