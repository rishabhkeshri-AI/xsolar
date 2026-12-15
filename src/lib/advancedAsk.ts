import { getBody } from '../data/bodies';

export interface ChatMessage { role: 'user' | 'assistant'; content: string; sources?: SourceRef[]; usedWeb?: boolean; }
export interface SourceRef { title: string; url: string; }
export interface AdvancedResult { text: string; sources: SourceRef[]; usedWeb: boolean; }

// One owner-provided OpenRouter key powers "Ask Advanced AI" for every
// visitor (browser -> OpenRouter directly). The key and model are supplied
// via VITE_OPENROUTER_API_KEY / VITE_OPENROUTER_MODEL (see .env.example) so
// they never live in the committed source. NOTE: because the call happens
// in the browser, the key is visible in the page bundle — the owner accepts
// this for classroom use; set a spend limit + domain restrictions on the
// key at openrouter.ai.
const KEY = (import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined)?.trim();
const MODEL = ((import.meta.env.VITE_OPENROUTER_MODEL as string | undefined)?.trim()) || 'openai/gpt-4o-mini';

export function isAdvancedConfigured() { return !!KEY; }

async function postChat(body: Record<string, unknown>, timeoutMs: number) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'X Solar',
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error('Advanced AI took too long to respond. Please try again (turn Deep research off for a faster answer).');
    }
    throw e;
  } finally { clearTimeout(timer); }
}

async function assertOk(res: Response) {
  if (res.ok) return;
  let detail = '';
  try { detail = (await res.json())?.error?.message ?? ''; } catch { /* keep status-only message */ }
  throw new Error(res.status === 401 || res.status === 403
    ? `OpenRouter rejected the API key (HTTP ${res.status}). ${detail}`.trim()
    : `Advanced AI request failed (HTTP ${res.status}). ${detail}`.trim());
}

function parseSources(data: unknown): SourceRef[] {
  const anns = (data as { choices?: { message?: { annotations?: { type?: string; url_citation?: { title?: string; url?: string } }[] } }[] })?.choices?.[0]?.message?.annotations ?? [];
  const seen = new Set<string>(); const out: SourceRef[] = [];
  for (const a of anns) {
    const url = a?.url_citation?.url; const title = a?.url_citation?.title;
    if (url && !seen.has(url)) { seen.add(url); out.push({ title: title || url, url }); }
  }
  return out;
}

export async function askAdvanced(question: string, ctxId: string | null, mode: string, history: ChatMessage[], deep: boolean): Promise<AdvancedResult> {
  if (!KEY) throw new Error('Advanced AI is not configured on this deployment yet. Add VITE_OPENROUTER_API_KEY to the site environment.');
  const body = ctxId ? getBody(ctxId) : undefined;
  const system = [
    'You are the Advanced AI tutor inside X Solar, an interactive 3D Solar System classroom app.',
    'Answer clearly and accurately for school and college students. Prefer short paragraphs or brief bullet lists.',
    'Use SI units, give both metric and familiar comparisons when useful, and say when a number is approximate.',
    mode ? `The student is currently in the "${mode}" view of the app.` : '',
    body ? `The student has selected ${body.name}.` : '',
    deep
      ? 'Deep research is ON: use the web search tool to look this up on the real internet before answering, especially for current facts, news, dates, or anything after your training. Prefer authoritative sources (NASA, ESA, universities, official agencies). Cite sources as markdown links like [NASA](https://…) using the domain name, and base key claims on what the search results actually say.'
      : 'If the question is unrelated to astronomy/space science, still answer helpfully but briefly steer back to space topics where natural.',
  ].filter(Boolean).join(' ');

  const messages = [
    { role: 'system', content: system },
    ...history.slice(-10).map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: question },
  ];

  if (deep) {
    // Deep research: OpenRouter's built-in web-search server tool (Exa
    // "deep-lite" engine). The model searches the web itself, possibly
    // several times, then answers grounded in the results with citations.
    // Costs a few cents of credits per answer — plain answers stay free.
    try {
      const res = await postChat({
        model: MODEL, messages, temperature: 0.5,
        tools: [{ type: 'openrouter:web_search', parameters: { engine: 'exa', mode: 'deep-lite', max_results: 6, max_total_results: 18, max_uses: 3 } }],
      }, 150000);
      await assertOk(res);
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('empty');
      const sources = parseSources(data);
      return { text, sources, usedWeb: sources.length > 0 };
    } catch (deepErr) {
      // Fall back to a normal answer so the student still gets help, and
      // say so honestly instead of pretending the web was searched.
      const res = await postChat({ model: MODEL, messages, temperature: 0.7 }, 90000);
      await assertOk(res);
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('Advanced AI returned an empty answer. Try again.');
      const why = deepErr instanceof Error ? deepErr.message : 'web search failed';
      return { text: `${text}\n\n(Note: web search was unavailable this time — ${why} Answered from model knowledge instead.)`, sources: [], usedWeb: false };
    }
  }

  const res = await postChat({ model: MODEL, messages, temperature: 0.7 }, 90000);
  await assertOk(res);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Advanced AI returned an empty answer. Try again.');
  return { text, sources: [], usedWeb: false };
}
