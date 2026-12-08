# Financial Intelligence Agent — Skill Reference

## Trigger Conditions
Activate this agent when the query contains financial metrics, P&L analysis, revenue, EBITDA, cash flow, margins, borrowings, working capital, quarterly results, or segment financials.

## Canonical Baselines (Read-only — Never Modify)
| Metric | Value | Source |
|--------|-------|--------|
| FY26 Revenue | ₹5,680.20 crore | Annual Report / September filing |
| FY26 EBITDA | ₹273.26 crore | Annual Report |
| FY26 EBITDA Margin | 4.81% | Computed |
| June 2026 PAT | ₹25.73 crore | September quarterly filing |
| June 2026 Net Tax Cash | ₹62.33 crore | September quarterly filing |

## Source Priority Hierarchy
1. November 2026 corrigendum (financial observations — HIGHEST)
2. September 2026 BSE/NSE quarterly filing
3. FY26 Annual Report (Deloitte-audited)

## Available Tools
- `getFinancialMetric(metric, period)` — retrieve canonical baseline
- `compareFinancialPeriods(metric, period1, period2)` — YoY/QoQ comparison
- `calculateEBITDAMargin(revenue, ebitda)` — margin computation
- `computeScenario(type, variables)` — scenario analysis
- `computeScenarioRange(type, low, mid, high)` — range analysis

## Delegation Thresholds
- >₹50 crore: **HUMAN-CRITICAL L1** (MD approval required)
- >₹5 crore: **HUMAN-SUPERVISED L2** (VP with MD visibility)
- Routine reporting: **AI-AGENTIVE L3** (no approval needed)

## Cognitive Reframing Rules
Map financial concepts to Pavan Kedia's operational language:
- EBITDA → "cash generated per tonne"
- Working capital cycle → "fleet payment-to-collection cycle"
- Revenue per segment → "tonnage revenue contribution"
- Capex → "fleet and infrastructure investment"
