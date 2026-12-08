// ============================================================
// CJD LEADERSHIP OS — LIVE WEB SEARCH
// ------------------------------------------------------------
// Uses OpenAI's web search tool (Responses API) to fetch current,
// dated information from the internet with source URLs.
// Used by the agents (time-sensitive questions) and by the daily
// stats refresh job.
// ============================================================

export interface WebCitation {
  url: string;
  title?: string;
}

export interface WebResult {
  text: string;
  citations: WebCitation[];
  retrievedAt: string;
}

/** Strip tracking parameters OpenAI adds, so URLs are clean and comparable. */
export function cleanUrl(url: string): string {
  try {
    const u = new URL(url);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach((p) => u.searchParams.delete(p));
    return u.toString().replace(/\?$/, '').replace(/\?#/, '#');
  } catch {
    return url;
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export async function webSearch(
  prompt: string,
  opts: { model?: string; timeoutMs?: number } = {}
): Promise<WebResult | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 30000);

  try {
    const resp = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: opts.model ?? process.env.OPENAI_MODEL_WEB ?? 'gpt-4o',
        tools: [{ type: 'web_search_preview', user_location: { type: 'approximate', country: 'IN' } }],
        input: prompt,
      }),
    });
    if (!resp.ok) {
      console.error('webSearch failed', resp.status, (await resp.text()).slice(0, 300));
      return null;
    }
    const data = await resp.json();
    const messages = (data.output ?? []).filter((o: { type: string }) => o.type === 'message');
    let text = '';
    const seen = new Set<string>();
    const citations: WebCitation[] = [];
    for (const m of messages) {
      for (const c of m.content ?? []) {
        if (c.type !== 'output_text') continue;
        text += (text ? '\n' : '') + (c.text ?? '');
        for (const a of c.annotations ?? []) {
          if (a.type !== 'url_citation' || !a.url) continue;
          const url = cleanUrl(a.url);
          if (seen.has(url)) continue;
          seen.add(url);
          citations.push({ url, title: a.title });
        }
      }
    }
    // Clean tracking params inside the text too
    text = text.replace(/\?utm_source=openai/g, '').replace(/&utm_source=openai/g, '');
    if (!text.trim()) return null;
    return { text: text.trim(), citations, retrievedAt: new Date().toISOString() };
  } catch (err) {
    console.error('webSearch error', err instanceof Error ? err.message : err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
