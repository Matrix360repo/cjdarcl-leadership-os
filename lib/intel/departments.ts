// ============================================================
// DEPARTMENT VIEWS + ACCESS SCOPE
// Which metrics belong to which function. Values always come live from
// the facts table; this file only maps metrics to departments.
// Override per company in system_config key "departments:<companyId>".
// ============================================================
import { db, companyId } from './core';

export interface DeptKpi { metric: string; label: string; format: 'cr' | 'pct' | 'int' | 'days' | 'sqft' | 'x' | 'tco2' }
export interface Department {
  id: string; name: string; icon: string; focus: string;
  kpis: DeptKpi[];
  /** Data this function needs that is not yet connected, and the system it would come from. */
  missing: { data: string; system: string }[];
  /** CEO sees everything; other departments only their own metrics. */
  scope: 'all' | 'own';
}

const k = (metric: string, label: string, format: DeptKpi['format']): DeptKpi => ({ metric, label, format });

export const DEFAULT_DEPARTMENTS: Department[] = [
  {
    id: 'ceo', name: 'CEO / Management', icon: '🏛️', scope: 'all',
    focus: 'consolidated performance, revenue, operations, risks and strategic insights',
    kpis: [k('revenue_operations', 'Revenue', 'cr'), k('ebitda', 'EBITDA', 'cr'), k('ebitda_margin', 'EBITDA margin', 'pct'), k('pat', 'PAT', 'cr'),
      k('owned_fleet', 'Owned fleet', 'int'), k('customers', 'Customers', 'int'), k('closing_receivables_days_proxy', 'DSO', 'days'), k('top_ten_customer_revenue_share', 'Top-10 customer share', 'pct')],
    missing: [],
  },
  {
    id: 'finance', name: 'Finance', icon: '💹', scope: 'own',
    focus: 'revenue, expenditure, profitability, cash flow and financial performance',
    kpis: [k('revenue_operations', 'Revenue', 'cr'), k('ebitda', 'EBITDA', 'cr'), k('ebitda_margin', 'EBITDA margin', 'pct'), k('pat', 'PAT', 'cr'), k('pat_margin', 'PAT margin', 'pct'),
      k('operating_cash_flow', 'Operating cash flow', 'cr'), k('service_cost_share', 'Service cost share', 'pct'), k('finance_cost', 'Finance cost', 'cr'),
      k('borrowings_excluding_leases', 'Borrowings', 'cr'), k('lease_liabilities', 'Lease liabilities', 'cr'), k('trade_receivables', 'Trade receivables', 'cr'),
      k('closing_receivables_days_proxy', 'DSO', 'days'), k('equity', 'Equity', 'cr'), k('bank_guarantees', 'Bank guarantees', 'cr')],
    missing: [{ data: 'Monthly P&L, budget vs actual, cost-centre expenditure', system: 'Tally / SAP FI' }],
  },
  {
    id: 'operations', name: 'Operations', icon: '🚛', scope: 'own',
    focus: 'logistics performance, delivery efficiency, fleet and operational KPIs',
    kpis: [k('owned_fleet', 'Owned fleet', 'int'), k('containers', 'Containers', 'int'), k('specialised_containers', 'Specialised units', 'int'),
      k('warehouse_area', 'Warehouse area', 'sqft'), k('branches', 'Branches', 'int'), k('railway_stock_yards', 'Rail stock yards', 'int'),
      k('partner_fleet_shipments', 'Partner-fleet shipments', 'int'), k('fixed_asset_turnover', 'Fixed asset turnover', 'x'),
      k('service_cost_share', 'Service cost share', 'pct'), k('reported_emissions_approx', 'Reported emissions', 'tco2')],
    missing: [{ data: 'On-time delivery %, trip turnaround, vehicle utilisation, POD cycle time', system: 'TMS / fleet telematics' }],
  },
  {
    id: 'sales', name: 'Sales & Business Development', icon: '🤝', scope: 'own',
    focus: 'client acquisition, contracts, sales pipeline and opportunities',
    kpis: [k('customers', 'Customers', 'int'), k('top_ten_customer_revenue_share', 'Top-10 customer share', 'pct'), k('revenue_operations', 'Revenue', 'cr'),
      k('transport_revenue_share', 'Transport revenue share', 'pct'), k('trade_receivables', 'Trade receivables', 'cr'), k('closing_receivables_days_proxy', 'DSO', 'days')],
    missing: [{ data: 'Sales pipeline, open opportunities, contract renewals, win rate', system: 'CRM' }],
  },
  {
    id: 'hr', name: 'HR', icon: '👥', scope: 'own',
    focus: 'employee headcount, recruitment, attrition, attendance and workforce information',
    kpis: [k('employee_benefits', 'Employee cost', 'cr'), k('employee_cost_share', 'Employee cost / revenue', 'pct')],
    missing: [{ data: 'Headcount, hiring, attrition, attendance', system: 'HRMS' }],
  },
  {
    id: 'admin', name: 'Administration', icon: '🏢', scope: 'own',
    focus: 'administrative expenses, assets, resources and efficiency',
    kpis: [k('depreciation_amortisation', 'Depreciation & amortisation', 'cr'), k('lease_liabilities', 'Lease liabilities', 'cr'), k('fixed_asset_turnover', 'Fixed asset turnover', 'x'),
      k('branches', 'Branches', 'int'), k('warehouse_area', 'Warehouse area', 'sqft'), k('other_claims', 'Other claims (contingent)', 'cr')],
    missing: [{ data: 'Admin expense breakdown, asset register, facility utilisation', system: 'SAP / ERP' }],
  },
];

/** Metrics computed from others (not stored). */
const DERIVED: Record<string, (get: (m: string, p: string) => number | undefined, p: string) => number | undefined> = {
  employee_cost_share: (get, p) => { const e = get('employee_benefits', p), r = get('revenue_operations', p); return e != null && r ? (e / r) * 100 : undefined; },
};

export async function getDepartments(): Promise<Department[]> {
  const { data } = await db().from('system_config').select('value').eq('key', `departments:${companyId()}`).maybeSingle();
  return (Array.isArray(data?.value) ? data!.value : DEFAULT_DEPARTMENTS) as Department[];
}

export function periodRank(p: string): number {
  const fy = p.match(/FY(\d{4})/); if (!fy) return 0;
  const y = Number(fy[1]) * 10;
  const q = p.match(/Q([1-4])/); if (q) return y + Number(q[1]);
  const h = p.match(/H([12])/); if (h) return y + Number(h[1]) * 2;
  return y + 4.5;
}

export async function departmentView(id: string) {
  const depts = await getDepartments();
  const dept = depts.find((d) => d.id === id);
  if (!dept) return null;
  const base = dept.kpis.map((x) => x.metric).filter((m) => !DERIVED[m]);
  const needs = new Set(base);
  if (dept.kpis.some((x) => x.metric === 'employee_cost_share')) { needs.add('employee_benefits'); needs.add('revenue_operations'); }
  const { data } = await db().from('facts').select('id,metric,period,value,unit,source_id,raw,verification_status').in('metric', Array.from(needs)).eq('company_id', companyId());
  const rows = data ?? [];
  const get = (m: string, p: string) => rows.find((r) => r.metric === m && r.period === p)?.value as number | undefined;
  const kpis = dept.kpis.map((kp) => {
    let series: { period: string; value: number; factId?: string; sourceId?: string; url?: string | null; web?: boolean }[];
    if (DERIVED[kp.metric]) {
      const periods = Array.from(new Set(rows.filter((r) => r.metric === 'employee_benefits').map((r) => r.period)));
      series = periods.map((p) => ({ period: p, value: DERIVED[kp.metric](get, p) })).filter((x): x is { period: string; value: number } => x.value != null);
    } else {
      series = rows.filter((r) => r.metric === kp.metric).map((r) => ({
        period: r.period, value: Number(r.value), factId: r.id, sourceId: r.source_id,
        url: (r.raw as { url?: string } | null)?.url ?? null, web: r.verification_status === 'web-confirmed',
      }));
    }
    series.sort((a, b) => periodRank(a.period) - periodRank(b.period));
    const fy = series.filter((s) => /^FY\d{4}$/.test(s.period));
    const latest = series[series.length - 1] ?? null;
    const latestFY = fy[fy.length - 1] ?? null;
    const prevFY = fy[fy.length - 2] ?? null;
    const yoy = latestFY && prevFY && prevFY.value ? ((latestFY.value - prevFY.value) / Math.abs(prevFY.value)) * 100 : null;
    return { ...kp, latest, latestFY, prevFY, yoy, series, available: series.length > 0 };
  });
  return { department: dept, kpis, coverage: { available: kpis.filter((x) => x.available).length, total: kpis.length }, generatedAt: new Date().toISOString() };
}

/** Metrics a department may see (CEO: all). Used by the AI Brain to respect scope. */
export async function allowedMetrics(deptId?: string): Promise<Set<string> | null> {
  if (!deptId) return null;
  const dept = (await getDepartments()).find((d) => d.id === deptId);
  if (!dept || dept.scope === 'all') return null;
  const s = new Set(dept.kpis.map((x) => x.metric));
  if (s.has('employee_cost_share')) { s.add('employee_benefits'); s.add('revenue_operations'); }
  return s;
}
