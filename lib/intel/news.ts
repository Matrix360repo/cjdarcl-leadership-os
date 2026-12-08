// ============================================================
// DAILY INDUSTRY NEWS SCAN
// Web search per topic → keep only items whose link was actually
// retrieved and dated within the window → de-duplicate (URL + title)
// → AI scores relevance, impact and opportunity → store as events
// (event_type "industry_news"). History is kept, so it is searchable.
// ============================================================
import { webSearch, cleanUrl, hostOf } from '@/lib/web/search';
import { db, companyId, getCompanyProfile, hash, normaliseTitle, llmJSON, extractJSON, verifiedSource, todayIST } from './core';

export const NEWS_CATEGORIES = ['Policy & Regulation', 'Market & Demand', 'Fuel & Costs', 'Deals & Investments', 'Technology & EV', 'Infrastructure', 'Warehousing & Cold Chain', 'Competitors'];
export const OPPORTUNITY_TYPES = ['New business', 'Cost saving', 'Partnership', 'Risk mitigation', 'Regulatory', 'Technology', 'Investment', 'None'];

interface RawNews { headline?: string; summary?: string; source?: string; url?: string; published?: string; category?: string }
interface Assessed { i: number; relevance: number; impact: string; impactLevel: string; opportunity: string; opportunityType: string; priority: string; category: string }

const WINDOW_DAYS = 10;

function validDate(d?: string): string | null {
  if (!d) return null;
  const t = Date.parse(d);
  if (Number.isNaN(t)) return null;
  const age = (Date.now() - t) / 86400e3;
  if (age < -1 || age > WINDOW_DAYS) return null;
  return new Date(t).toISOString().slice(0, 10);
}

async function companyContext(): Promise<string> {
  const { data } = await db().from('facts').select('metric,period,value,unit')
    .in('metric', ['revenue_operations', 'ebitda_margin', 'owned_fleet', 'customers', 'warehouse_area', 'branches', 'transport_revenue_share'])
    .order('period', { ascending: false }).limit(40);
  const latest = new Map<string, string>();
  for (const f of data ?? []) if (!latest.has(f.metric)) latest.set(f.metric, `${f.metric}=${f.value} ${f.unit} (${f.period})`);
  return Array.from(latest.values()).join('; ');
}

export async function scanNews(): Promise<Record<string, unknown>> {
  const profile = await getCompanyProfile();
  const today = todayIST();
  const searches = await Promise.all(profile.newsTopics.map((topic) =>
    webSearch(
      `Today is ${today}. Find up to 5 important news items published in the last 7 days in ${profile.country} about: ${topic}. ` +
      `Only real, dated articles from credible outlets (business press, government, regulators, company releases). ` +
      `Return ONLY a JSON array, no prose: [{"headline":"...","summary":"2 sentences","source":"publication name","url":"exact article URL","published":"YYYY-MM-DD","category":"one of ${NEWS_CATEGORIES.join(' | ')}"}]`,
      { timeoutMs: 90000 }
    ).then((r) => ({ topic, r }))
  ));

  const candidates: (RawNews & { url: string; published: string })[] = [];
  let rejected = 0;
  const seen = new Set<string>();
  for (const { r } of searches) {
    if (!r) continue;
    const parsed = extractJSON<RawNews[]>(r.text) ?? [];
    const items = Array.isArray(parsed) ? parsed : [];
    const urls = await Promise.all(items.map((it) => verifiedSource(it.url, r.citations)));
    for (const [i, it] of items.entries()) {
      const url = urls[i];
      const published = validDate(it.published);
      if (!url || !published || !it.headline) { rejected++; continue; }
      const key = cleanUrl(url).replace(/[?#].*$/, '');
      const tkey = normaliseTitle(it.headline);
      if (seen.has(key) || seen.has(tkey)) continue;
      seen.add(key); seen.add(tkey);
      candidates.push({ ...it, url: cleanUrl(url), published });
    }
  }

  // De-duplicate against history (same URL or same headline)
  const ids = candidates.map((c) => `NEWS-${hash(c.url.replace(/[?#].*$/, ''))}`);
  const tids = candidates.map((c) => hash(normaliseTitle(c.headline!)));
  const { data: existing } = ids.length
    ? await db().from('events').select('id,raw').eq('event_type', 'industry_news').eq('company_id', companyId()).gte('event_date', new Date(Date.now() - 30 * 86400e3).toISOString().slice(0, 10))
    : { data: [] as { id: string; raw: { titleHash?: string } }[] };
  const known = new Set<string>((existing ?? []).flatMap((e: { id: string; raw: { titleHash?: string } }) => [e.id, e.raw?.titleHash ?? '']));
  const fresh = candidates.map((c, i) => ({ c, id: ids[i], th: tids[i] })).filter((x) => !known.has(x.id) && !known.has(x.th));
  if (!fresh.length) return { searched: profile.newsTopics.length, candidates: candidates.length, rejected, duplicates: candidates.length, stored: 0 };

  const ctx = await companyContext();
  const assessed = await llmJSON<{ items: Assessed[] }>(
    `You are the market-intelligence analyst for ${profile.name} (${profile.industry}, ${profile.country}). Company facts: ${ctx}. ` +
    `For each news item judge, specifically for this company: relevance 0-100; impactLevel High|Medium|Low; impact (1 sentence on the business effect); ` +
    `opportunity (1 concrete sentence, or "No direct opportunity"); opportunityType one of ${OPPORTUNITY_TYPES.join(', ')}; priority P1|P2|P3; ` +
    `category one of ${NEWS_CATEGORIES.join(', ')}. Be sober — generic news scores below 40. Return {"items":[{"i":index,...}]}.`,
    JSON.stringify(fresh.map((x, i) => ({ i, headline: x.c.headline, summary: x.c.summary, source: x.c.source, date: x.c.published })))
  );
  const byIndex = new Map<number, Assessed>((assessed?.items ?? []).map((a) => [a.i, a]));

  const rows = fresh.map((x, i) => {
    const a = byIndex.get(i);
    return {
      id: x.id,
      company_id: companyId(),
      event_name: x.c.headline!.slice(0, 300),
      event_type: 'industry_news',
      event_date: x.c.published,
      description: x.c.summary ?? '',
      impact: a?.impact ?? '',
      raw: {
        url: x.c.url, source: x.c.source || hostOf(x.c.url), category: a?.category || x.c.category || 'Market & Demand',
        relevance: Math.max(0, Math.min(100, Math.round(a?.relevance ?? 0))), impactLevel: a?.impactLevel ?? 'Low',
        opportunity: a?.opportunity ?? '', opportunityType: a?.opportunityType ?? 'None', priority: a?.priority ?? 'P3',
        titleHash: x.th, capturedAt: new Date().toISOString(), assessed: !!a,
      },
    };
  });
  const { error } = await db().from('events').upsert(rows);
  if (error) throw new Error('news store failed: ' + error.message);
  return { searched: profile.newsTopics.length, candidates: candidates.length, rejected, duplicates: candidates.length - fresh.length, stored: rows.length };
}
