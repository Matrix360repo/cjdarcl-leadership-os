/**
 * Company Intelligence Brain loader (no npm packages needed — Node 18+).
 *
 * Loads the CJDARCL Company Intelligence Repository v2 JSON files plus the
 * Nitesh Agarwal executive research PDF (pre-extracted to page text) into the
 * Supabase tables created by db/migrations/001_initial_schema.sql, mapping each
 * field to the real column names. Passages get OpenAI text-embedding-3-small
 * vectors for semantic search. Safe to re-run: rows are upserted by id.
 *
 * Usage:
 *   node --env-file=.env scripts/load-brain.mjs [--source ./brain-data] [--no-embed]
 *
 * Env: SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_KEY
 *      (or SUPABASE_SERVICE_ROLE_KEY), OPENAI_API_KEY
 */

import fs from 'node:fs';
import path from 'node:path';

const arg = (name, dflt) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : dflt;
};
const SOURCE_DIR = arg('--source', './brain-data');
const EMBED = !process.argv.includes('--no-embed');

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '')
  .trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const SUPABASE_KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const OPENAI_KEY = (process.env.OPENAI_API_KEY || '').trim();
const COMPANY = 'CJDARCL';

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing SUPABASE_URL / SUPABASE_SERVICE_KEY in environment.');
  process.exit(1);
}
if (EMBED && !OPENAI_KEY) {
  console.error('Missing OPENAI_API_KEY (or pass --no-embed).');
  process.exit(1);
}

// ── helpers ─────────────────────────────────────────────────────────────────

const load = (name) => {
  const p = path.join(SOURCE_DIR, name);
  if (!fs.existsSync(p)) { console.warn(`⚠ ${name} not found — skipped`); return []; }
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
};
const isoDate = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const clean = (v) => (v === '' || v === undefined ? null : v);

async function rest(method, table, body, query = '') {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${table} → ${res.status}: ${await res.text()}`);
}

async function upsert(table, rows, conflict = 'id') {
  for (let i = 0; i < rows.length; i += 200) {
    await rest('POST', table, rows.slice(i, i + 200), `?on_conflict=${conflict}`);
  }
  console.log(`✓ ${table}: ${rows.length} rows`);
}

async function embedAll(texts) {
  const out = [];
  for (let i = 0; i < texts.length; i += 50) {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${OPENAI_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'text-embedding-3-small', input: texts.slice(i, i + 50) }),
    });
    if (!res.ok) throw new Error(`OpenAI embeddings → ${res.status}: ${await res.text()}`);
    const json = await res.json();
    out.push(...json.data.map((d) => d.embedding));
  }
  return out;
}

function chunk(text, max = 1800) {
  const paras = text.split(/\n\s*\n|\n(?=[A-Z0-9•\-])/).map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  let cur = '';
  for (const p of paras) {
    if (cur && cur.length + p.length + 1 > max) { chunks.push(cur); cur = ''; }
    cur = cur ? `${cur}\n${p}` : p;
  }
  if (cur) chunks.push(cur);
  return chunks;
}

// ── mappings ────────────────────────────────────────────────────────────────

const sources = load('sources.json').map((s) => ({
  id: s.source_id,
  company_id: s.company_id || COMPANY,
  title: s.title,
  source_type: clean(s.category),
  period_covered: clean(s.period),
  filing_date: isoDate(s.period),
  url: clean(s.url),
  document_status: clean(s.original_state),
  raw: s,
}));

const facts = load('facts.json').map((f) => ({
  id: f.fact_id,
  company_id: f.company_id || COMPANY,
  metric: f.metric,
  value: typeof f.value === 'number' ? f.value : null,
  value_text: `${f.metric.replace(/_/g, ' ')}: ${f.value} ${f.unit ?? ''} (${f.period ?? ''}, ${f.scope ?? ''})`.trim(),
  unit: clean(f.unit),
  period: clean(f.period),
  period_end: isoDate(f.period_end),
  source_id: clean(f.source_id),
  source_ref: clean(f.evidence_locator),
  confidence: f.claim_type === 'calculated' ? 'estimated' : 'medium',
  verification_status: clean(f.verification),
  notes: clean(f.notes),
  tags: [f.claim_type, f.scope, f.metric].filter(Boolean),
  raw: f,
}));

const passages = load('passages.json').map((p) => ({
  id: p.passage_id,
  company_id: p.company_id || COMPANY,
  source_id: p.source_id,
  content: p.text,
  passage_type: clean(p.claim_type),
  page_ref: clean(p.locator),
  section_ref: clean(p.section),
  tags: [p.access_class, p.verification].filter(Boolean),
  raw: p,
}));

// Executive research PDF → one source + chunked passages
const pdfPages = load('executive_research_pdf_pages.json');
if (pdfPages.length) {
  const PDF_SOURCE = 'NA-EXEC-RESEARCH-2026';
  sources.push({
    id: PDF_SOURCE,
    company_id: COMPANY,
    title: 'Nitesh Agarwal — Complete Executive & Company Research (CJ Darcl Logistics)',
    source_type: 'Executive research (supplied PDF)',
    period_covered: '2026-12-03',
    filing_date: '2026-12-03',
    url: null,
    document_status: 'local_supplied_document',
    raw: { file: 'Nitesh_Agarwal_CJ_Darcl_Complete_Executive_Research.pdf', pages: pdfPages.length },
  });
  pdfPages.forEach((pageText, i) => {
    chunk(pageText).forEach((c, j) => {
      passages.push({
        id: `NA-P${String(i + 1).padStart(2, '0')}-${j + 1}`,
        company_id: COMPANY,
        source_id: PDF_SOURCE,
        content: c,
        passage_type: 'executive_research',
        page_ref: `page=${i + 1}`,
        section_ref: null,
        tags: ['executive_research', 'nitesh_agarwal', 'leadership'],
        raw: { page: i + 1, chunk: j + 1 },
      });
    });
  });
}

const entities = load('entities.json').map((e) => ({
  id: e.entity_id,
  company_id: e.company_id || COMPANY,
  name: e.name,
  entity_type: null,
  description: clean(e.relationship),
  attributes: { source_id: e.source_id, verification: e.verification },
  raw: e,
}));

const events = load('events.json').map((e) => ({
  id: e.event_id,
  company_id: e.company_id || COMPANY,
  event_name: e.event,
  event_date: isoDate(e.event_date),
  description: e.event,
  source_id: clean(e.source_id),
  raw: e,
}));

const gaps = load('gaps.json').map((g) => ({
  id: g.gap_id,
  company_id: g.company_id || COMPANY,
  gap_description: g.issue,
  domain: clean(g.proposed_owner),
  status: clean(g.status),
  recommended_action: clean(g.action),
  raw: g,
}));

const scenarios = load('scenarios.json').map((s) => ({
  id: s.scenario_id,
  company_id: s.company_id || COMPANY,
  scenario_name: s.label,
  scenario_type: clean(s.status),
  description: clean(s.trigger),
  assumptions: {
    base_period: s.base_period, base_revenue_crore: s.base_revenue_crore,
    horizon_years: s.horizon_years, annual_growth: s.annual_growth, ebitda_margin: s.ebitda_margin,
  },
  outputs: { revenue_crore: s.revenue_crore, ebitda_crore: s.ebitda_crore },
  raw: s,
}));

const citations = load('passage_citations.json').map((c) => ({
  passage_id: c.passage_id,
  citation_type: [c.status, c.source_id, c.url].filter(Boolean).join(' | '),
}));

const revisions = load('revisions.json').map((r) => ({
  company_id: r.company_id || COMPANY,
  entity_type: 'source',
  entity_id: r.prior_source_id,
  revision_type: 'restatement',
  old_value: { source_id: r.prior_source_id },
  new_value: { source_id: r.new_source_id, affected: r.affected, retained: r.retained },
  source_id: r.new_source_id,
  notes: [r.revision_id, r.status, r.locator].filter(Boolean).join(' | '),
}));

// ── run ─────────────────────────────────────────────────────────────────────

console.log(`Loading from ${SOURCE_DIR} into ${SUPABASE_URL}`);

if (EMBED) {
  console.log(`Embedding ${passages.length} passages...`);
  const vecs = await embedAll(passages.map((p) => p.content));
  passages.forEach((p, i) => { p.embedding = JSON.stringify(vecs[i]); });
}

await upsert('sources', sources);       // first: passages/events reference sources
await upsert('facts', facts);
await upsert('passages', passages);
await upsert('entities', entities);
await upsert('events', events);
await upsert('gaps', gaps);
await upsert('scenarios', scenarios);

// uuid-keyed tables: replace contents so re-runs don't duplicate
await rest('DELETE', 'passage_citations', undefined, '?passage_id=not.is.null');
await upsert('passage_citations', citations, 'id');
await rest('DELETE', 'revisions', undefined, `?company_id=eq.${COMPANY}`);
await upsert('revisions', revisions, 'id');

console.log('Done.');
