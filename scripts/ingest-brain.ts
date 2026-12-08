/**
 * Company Intelligence Brain Ingestion Script
 * ============================================
 * Reads data from CJDARCL_Company_Intelligence_Repository_v2.zip contents,
 * generates OpenAI embeddings, and upserts into Supabase pgvector tables.
 *
 * Usage:
 *   npx ts-node scripts/ingest-brain.ts --source ./brain-data --batch 50
 *
 * Required env vars:
 *   SUPABASE_URL, SUPABASE_SERVICE_KEY, OPENAI_API_KEY
 */

import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

// ── Config ──────────────────────────────────────────────────────────────────

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY!;
const OPENAI_KEY   = process.env.OPENAI_API_KEY!;

const BATCH_SIZE   = parseInt(process.argv[process.argv.indexOf('--batch') + 1] ?? '50', 10);
const SOURCE_DIR   = process.argv[process.argv.indexOf('--source') + 1] ?? './brain-data';
const EMBED_MODEL  = 'text-embedding-3-small';

// ── Clients ──────────────────────────────────────────────────────────────────

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const openai   = new OpenAI({ apiKey: OPENAI_KEY });

// ── Types ────────────────────────────────────────────────────────────────────

interface BrainFact {
  id: string;
  content: string;
  category: string;
  subcategory?: string;
  source?: string;
  confidence?: number;
  date?: string;
  metadata?: Record<string, unknown>;
}

// ── Embedding ────────────────────────────────────────────────────────────────

async function embedBatch(texts: string[]): Promise<number[][]> {
  const response = await openai.embeddings.create({
    model: EMBED_MODEL,
    input: texts,
  });
  return response.data.map(d => d.embedding);
}

// ── Upsert helpers ───────────────────────────────────────────────────────────

async function upsertFacts(facts: BrainFact[]): Promise<void> {
  console.log(`  Embedding ${facts.length} facts...`);
  const texts = facts.map(f =>
    `Category: ${f.category}. ${f.subcategory ? `Subcategory: ${f.subcategory}. ` : ''}${f.content}`
  );
  const embeddings = await embedBatch(texts);

  const rows = facts.map((f, i) => ({
    id:          f.id,
    content:     f.content,
    category:    f.category,
    subcategory: f.subcategory,
    source:      f.source ?? 'CJD Company Intelligence Repository V2',
    confidence:  f.confidence ?? 0.9,
    date:        f.date,
    metadata:    f.metadata ?? {},
    embedding:   embeddings[i],
  }));

  const { error } = await supabase.from('facts').upsert(rows, { onConflict: 'id' });
  if (error) throw new Error(`brain_facts upsert failed: ${error.message}`);
  console.log(`  ✓ Upserted ${rows.length} facts`);
}

async function upsertPassages(passages: Array<{
  id: string; title: string; content: string; source: string;
  page?: number; date?: string; tags?: string[];
}>): Promise<void> {
  console.log(`  Embedding ${passages.length} passages...`);
  const texts = passages.map(p => `Title: ${p.title}\n\n${p.content}`);
  const embeddings = await embedBatch(texts);

  const rows = passages.map((p, i) => ({
    id:        p.id,
    title:     p.title,
    content:   p.content,
    source:    p.source,
    page:      p.page,
    date:      p.date,
    tags:      p.tags ?? [],
    embedding: embeddings[i],
  }));

  const { error } = await supabase.from('passages').upsert(rows, { onConflict: 'id' });
  if (error) throw new Error(`brain_passages upsert failed: ${error.message}`);
  console.log(`  ✓ Upserted ${rows.length} passages`);
}

async function upsertEntities(entities: Array<{
  id: string; name: string; entity_type: string;
  description?: string; attributes?: Record<string, unknown>;
}>): Promise<void> {
  console.log(`  Embedding ${entities.length} entities...`);
  const texts = entities.map(e =>
    `${e.entity_type}: ${e.name}. ${e.description ?? ''}`
  );
  const embeddings = await embedBatch(texts);

  const rows = entities.map((e, i) => ({
    id:          e.id,
    name:        e.name,
    entity_type: e.entity_type,
    description: e.description,
    attributes:  e.attributes ?? {},
    embedding:   embeddings[i],
  }));

  const { error } = await supabase.from('entities').upsert(rows, { onConflict: 'id' });
  if (error) throw new Error(`brain_entities upsert failed: ${error.message}`);
  console.log(`  ✓ Upserted ${rows.length} entities`);
}

// ── Batch processor ──────────────────────────────────────────────────────────

async function processBatches<T>(
  items: T[],
  handler: (batch: T[]) => Promise<void>
): Promise<void> {
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    await handler(batch);
    if (i + BATCH_SIZE < items.length) {
      // Rate limit buffer
      await new Promise(r => setTimeout(r, 500));
    }
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('═══════════════════════════════════════════');
  console.log(' CJD Company Intelligence Brain Ingestion  ');
  console.log('═══════════════════════════════════════════');
  console.log(`Source dir : ${SOURCE_DIR}`);
  console.log(`Batch size : ${BATCH_SIZE}`);
  console.log(`Embed model: ${EMBED_MODEL}`);
  console.log('');

  if (!SUPABASE_URL || !SUPABASE_KEY || !OPENAI_KEY) {
    console.error('ERROR: Missing required environment variables.');
    console.error('Required: SUPABASE_URL, SUPABASE_SERVICE_KEY, OPENAI_API_KEY');
    process.exit(1);
  }

  // ── Facts ──────────────────────────────────────────────────────────────────
  const factsPath = path.join(SOURCE_DIR, 'facts.json');
  if (fs.existsSync(factsPath)) {
    console.log('Processing facts.json (expected: 154 facts)...');
    const facts: BrainFact[] = JSON.parse(fs.readFileSync(factsPath, 'utf-8'));
    await processBatches(facts, upsertFacts);
    console.log(`✓ Facts complete: ${facts.length} items\n`);
  } else {
    console.warn('⚠ facts.json not found — skipping facts ingestion');
  }

  // ── Passages ───────────────────────────────────────────────────────────────
  const passagesPath = path.join(SOURCE_DIR, 'passages.json');
  if (fs.existsSync(passagesPath)) {
    console.log('Processing passages.json (expected: 61 passages)...');
    const passages = JSON.parse(fs.readFileSync(passagesPath, 'utf-8'));
    await processBatches(passages, upsertPassages);
    console.log(`✓ Passages complete: ${passages.length} items\n`);
  } else {
    console.warn('⚠ passages.json not found — skipping passages ingestion');
  }

  // ── Entities ───────────────────────────────────────────────────────────────
  const entitiesPath = path.join(SOURCE_DIR, 'entities.json');
  if (fs.existsSync(entitiesPath)) {
    console.log('Processing entities.json (expected: 14 entities)...');
    const entities = JSON.parse(fs.readFileSync(entitiesPath, 'utf-8'));
    await processBatches(entities, upsertEntities);
    console.log(`✓ Entities complete: ${entities.length} items\n`);
  } else {
    console.warn('⚠ entities.json not found — skipping entities ingestion');
  }

  // ── Sources manifest ───────────────────────────────────────────────────────
  const sourcesPath = path.join(SOURCE_DIR, 'sources.json');
  if (fs.existsSync(sourcesPath)) {
    console.log('Processing sources.json (expected: 314 sources)...');
    const sources = JSON.parse(fs.readFileSync(sourcesPath, 'utf-8'));
    const { error } = await supabase.from('sources').upsert(sources, { onConflict: 'id' });
    if (error) console.error('⚠ sources upsert error:', error.message);
    else console.log(`✓ Sources complete: ${sources.length} items\n`);
  } else {
    console.warn('⚠ sources.json not found — skipping sources ingestion');
  }

  // ── Events ─────────────────────────────────────────────────────────────────
  const eventsPath = path.join(SOURCE_DIR, 'events.json');
  if (fs.existsSync(eventsPath)) {
    console.log('Processing events.json (expected: 9 events)...');
    const events = JSON.parse(fs.readFileSync(eventsPath, 'utf-8'));
    const { error } = await supabase.from('events').upsert(events, { onConflict: 'id' });
    if (error) console.error('⚠ events upsert error:', error.message);
    else console.log(`✓ Events complete: ${events.length} items\n`);
  }

  // ── Scenarios ──────────────────────────────────────────────────────────────
  const scenariosPath = path.join(SOURCE_DIR, 'scenarios.json');
  if (fs.existsSync(scenariosPath)) {
    console.log('Processing scenarios.json (expected: 3 scenarios)...');
    const scenarios = JSON.parse(fs.readFileSync(scenariosPath, 'utf-8'));
    const { error } = await supabase.from('scenarios').upsert(scenarios, { onConflict: 'id' });
    if (error) console.error('⚠ scenarios upsert error:', error.message);
    else console.log(`✓ Scenarios complete: ${scenarios.length} items\n`);
  }

  // ── Gaps ───────────────────────────────────────────────────────────────────
  const gapsPath = path.join(SOURCE_DIR, 'gaps.json');
  if (fs.existsSync(gapsPath)) {
    console.log('Processing gaps.json (expected: 18 gaps)...');
    const gaps = JSON.parse(fs.readFileSync(gapsPath, 'utf-8'));
    const { error } = await supabase.from('gaps').upsert(gaps, { onConflict: 'id' });
    if (error) console.error('⚠ gaps upsert error:', error.message);
    else console.log(`✓ Gaps complete: ${gaps.length} items\n`);
  }

  console.log('═══════════════════════════════════════════');
  console.log(' Brain ingestion complete                   ');
  console.log('═══════════════════════════════════════════');
  console.log('Next: verify pgvector indexes with scripts/verify-brain.ts');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
