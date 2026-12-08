/**
 * Brain Verification Script
 * =========================
 * Runs semantic test queries against each brain table to verify
 * embedding quality and retrieval accuracy before go-live.
 *
 * Usage: npx ts-node scripts/verify-brain.ts
 */

import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function embed(text: string): Promise<number[]> {
  const r = await openai.embeddings.create({ model: 'text-embedding-3-small', input: text });
  return r.data[0].embedding;
}

async function runQuery(table: string, query: string, matchFn: string): Promise<void> {
  const embedding = await embed(query);
  const { data, error } = await (supabase.rpc as Function)(matchFn, {
    query_embedding: embedding,
    match_threshold: 0.5,
    match_count: 3,
  });

  if (error) {
    console.error(`  ✗ [${table}] "${query}": ${error.message}`);
    return;
  }

  console.log(`  ✓ [${table}] "${query}" → ${data?.length ?? 0} results`);
  if (data?.length) {
    const first = data[0];
    const preview = (first.content ?? first.title ?? first.name ?? '').slice(0, 80);
    console.log(`      Top result (similarity: ${first.similarity?.toFixed(3)}): ${preview}...`);
  }
}

async function main(): Promise<void> {
  console.log('═══════════════════════════════════════');
  console.log(' CJD Brain Verification Suite           ');
  console.log('═══════════════════════════════════════\n');

  const queries: Array<[string, string, string]> = [
    ['brain_facts',    'FY26 revenue ARCL',          'match_brain_facts'],
    ['brain_facts',    'EBITDA margin logistics',     'match_brain_facts'],
    ['brain_facts',    'rake utilisation CJD',        'match_brain_facts'],
    ['brain_passages', 'MD&A annual report overview', 'match_brain_passages'],
    ['brain_passages', 'strategic growth priorities', 'match_brain_passages'],
    ['brain_entities', 'subsidiary company',          'match_brain_entities'],
    ['brain_entities', 'board of directors',          'match_brain_entities'],
  ];

  console.log('Running test queries...\n');
  for (const [table, query, fn] of queries) {
    await runQuery(table, query, fn);
  }

  // Count check
  console.log('\nRow count verification:');
  const tables = ['brain_facts', 'brain_passages', 'brain_sources', 'brain_entities', 'brain_events', 'brain_scenarios', 'brain_gaps'];
  const expected: Record<string, number> = {
    brain_facts: 154, brain_passages: 61, brain_sources: 314,
    brain_entities: 14, brain_events: 9, brain_scenarios: 3, brain_gaps: 18,
  };
  for (const t of tables) {
    const { count, error } = await supabase.from(t).select('*', { count: 'exact', head: true });
    if (error) { console.error(`  ✗ ${t}: ${error.message}`); continue; }
    const exp = expected[t];
    const ok = count === exp ? '✓' : count === 0 ? '✗ EMPTY' : `⚠ got ${count}, expected ${exp}`;
    console.log(`  ${ok} ${t}: ${count}`);
  }

  console.log('\n═══════════════════════════════════════');
  console.log(' Verification complete                  ');
  console.log('═══════════════════════════════════════');
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
