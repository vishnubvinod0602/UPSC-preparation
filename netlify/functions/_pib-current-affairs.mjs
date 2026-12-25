const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
const PIB_HOST = /(^|\.)pib\.gov\.in$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validIsoDate(value) {
  const s = String(value || "");
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function cleanText(value, max = 1200) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function safePibUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || !PIB_HOST.test(url.hostname) || !/^\/(?:PressReleasePage|PressReleaseDetail)\.aspx$/i.test(url.pathname)) return "";
    return url.toString();
  } catch { return ""; }
}
function parseJson(text) {
  const raw = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(raw); } catch {}
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start >= 0 && end > start) return JSON.parse(raw.slice(start, end + 1));
  throw new Error("Gemini PIB search did not return valid structured source results.");
}
function quarterWindows(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00Z`), end = new Date(`${endDate}T00:00:00Z`);
  const windows = [];
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), Math.floor(start.getUTCMonth() / 3) * 3, 1));
  while (cursor <= end) {
    const qStart = new Date(cursor);
    const qEnd = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 3, 0));
    const from = new Date(Math.max(qStart.getTime(), start.getTime()));
    const through = new Date(Math.min(qEnd.getTime(), end.getTime()));
    windows.push({
      key: `${cursor.getUTCFullYear()}-Q${Math.floor(cursor.getUTCMonth() / 3) + 1}`,
      start: from.toISOString().slice(0, 10), end: through.toISOString().slice(0, 10)
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 3);
  }
  return windows;
}
async function searchPibQuarter({ window, apiKey, model, fetchImpl, timeoutMs }) {
  const prompt = `Use Gemini Google Search grounding for THIS QUARTER ONLY. Find official Government of India Press Information Bureau (PIB) press releases relevant to UPSC Civil Services Prelims General Studies. Search ONLY pib.gov.in. Exact publication date window: ${window.start} through ${window.end}, inclusive. Return at least 2 and up to 6 DISTINCT useful PIB releases published inside this exact window. Do not return releases from another quarter. Do not use newspapers, coaching sites, social media, other government domains or general web sources. Return JSON only: {"releases":[{"date":"YYYY-MM-DD","url":"exact official PIB press-release URL from search results","summary":"2-4 factual sentences describing facts explicitly present in that release"}]}. Do not invent URLs, titles, dates or release details. If fewer than 2 can be verified, return fewer; never pad or fabricate coverage.`;
  const response = await fetchImpl(`${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": String(apiKey).trim() },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.1, maxOutputTokens: 3500 } }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = cleanText(payload?.error?.message || `Gemini PIB-grounded search failed (HTTP ${response.status}).`, 500);
    throw Object.assign(new Error(`${window.key}: ${message}`), { status: response.status });
  }
  const candidate = payload?.candidates?.[0];
  const output = candidate?.content?.parts?.map(part => part.text || "").join("\n").trim();
  if (!output) throw new Error(`${window.key}: Gemini returned no PIB-grounded current-affairs results.`);
  const grounded = new Map();
  for (const chunk of candidate?.groundingMetadata?.groundingChunks || []) {
    const web = chunk?.web || {}, url = safePibUrl(web.uri);
    if (url) grounded.set(url, { title: cleanText(web.title, 240) || "Official PIB press release", url });
  }
  const parsed = parseJson(output), releases = [], seen = new Set();
  for (const item of Array.isArray(parsed?.releases) ? parsed.releases : []) {
    const url = safePibUrl(item?.url), source = url && grounded.get(url);
    const date = String(item?.date || ""), summary = cleanText(item?.summary, 1600);
    if (!source || !validIsoDate(date) || date < window.start || date > window.end || summary.length < 80 || seen.has(url)) continue;
    seen.add(url); releases.push({ title: source.title, url, date, summary, quarter: window.key });
  }
  if (releases.length < 2) throw new Error(`${window.key}: only ${releases.length}/2 distinct date-valid, Gemini-grounded PIB releases were verified.`);
  return releases;
}

/**
 * Uses separate Gemini Google Search grounding calls for every quarter in the
 * requested window. No PIB archive or RSS pages are fetched by this function.
 * A release is accepted only when its exact PIB URL appears in grounding metadata.
 */
export async function fetchPibCurrentAffairs({
  startDate = "2026-01-01", endDate = new Date().toISOString().slice(0, 10),
  apiKey = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL || "gemini-3.8-flash",
  fetchImpl = fetch, timeoutMs = 16000
} = {}) {
  if (startDate !== "2026-01-01" || !validIsoDate(endDate) || endDate < startDate) throw new Error("Invalid PIB current-affairs date window.");
  if (!String(apiKey || "").trim()) throw new Error("Gemini is not configured for PIB-grounded current affairs.");
  if (!/^[A-Za-z0-9._-]{3,80}$/.test(String(model || ""))) throw new Error("Invalid Gemini model for PIB current-affairs search.");
  const windows = quarterWindows(startDate, endDate);
  // Run quarter searches concurrently to stay within the scheduled function budget.
  const results = await Promise.all(windows.map(window => searchPibQuarter({ window, apiKey, model, fetchImpl, timeoutMs })));
  const unique = new Map();
  for (const release of results.flat()) if (!unique.has(release.url)) unique.set(release.url, release);
  const releases = [...unique.values()].sort((a, b) => b.date.localeCompare(a.date));
  const missing = windows.filter(window => releases.filter(r => r.quarter === window.key).length < 2).map(window => window.key);
  if (missing.length) throw new Error(`Insufficient independently grounded PIB coverage for quarter(s): ${missing.join(", ")}. Refusing to generate a current-affairs bank.`);
  return releases.slice(0, 30);
}

export { safePibUrl, quarterWindows };
