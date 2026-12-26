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
function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function quarterKey(date) {
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
}

async function searchPibRecent({ startDate, endDate, apiKey, model, fetchImpl, timeoutMs }) {
  const prompt = `Use Gemini Google Search grounding to find official Government of India Press Information Bureau (PIB) press releases relevant to UPSC Civil Services Prelims General Studies. Search ONLY pib.gov.in. Exact publication date window: ${startDate} through ${endDate}, inclusive. Return 12 to 30 DISTINCT useful PIB releases published inside this exact window, if available. Do not return releases outside this window. Do not use newspapers, coaching sites, social media, other government domains or general web sources. Return JSON only: {"releases":[{"date":"YYYY-MM-DD","url":"exact official PIB press-release URL from search results","summary":"2-4 factual sentences describing facts explicitly present in that release"}]}. Do not invent URLs, titles, dates or release details. Return fewer if fewer can be verified; never pad or fabricate coverage.`;
  const response = await fetchImpl(`${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": String(apiKey).trim() },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.1, maxOutputTokens: 5000 } }),
    signal: AbortSignal.timeout(timeoutMs)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = cleanText(payload?.error?.message || `Gemini PIB-grounded search failed (HTTP ${response.status}).`, 500);
    const quota = response.status === 429 || /quota|rate.?limit|billing/i.test(message);
    throw Object.assign(new Error(`${quota ? "Gemini quota/rate limit" : "PIB search"}: ${message}`), { status: response.status, quota });
  }
  const candidate = payload?.candidates?.[0];
  const output = candidate?.content?.parts?.map(part => part.text || "").join("\n").trim();
  if (!output) throw new Error("Gemini returned no PIB-grounded current-affairs results.");
  const grounded = new Map();
  for (const chunk of candidate?.groundingMetadata?.groundingChunks || []) {
    const web = chunk?.web || {}, url = safePibUrl(web.uri);
    if (url) grounded.set(url, { title: cleanText(web.title, 240) || "Official PIB press release", url });
  }
  const parsed = parseJson(output), releases = [], seen = new Set();
  for (const item of Array.isArray(parsed?.releases) ? parsed.releases : []) {
    const url = safePibUrl(item?.url), source = url && grounded.get(url);
    const date = String(item?.date || ""), summary = cleanText(item?.summary, 1600);
    if (!source || !validIsoDate(date) || date < startDate || date > endDate || summary.length < 80 || seen.has(url)) continue;
    seen.add(url); releases.push({ title: source.title, url, date, summary, quarter: quarterKey(date) });
  }
  if (releases.length < 2) throw new Error(`Only ${releases.length}/2 distinct date-valid, Gemini-grounded PIB releases were verified for ${startDate} to ${endDate}.`);
  return releases;
}

/** One grounded PIB search per daily bank, restricted to the configured coverage period. */
export async function fetchPibCurrentAffairs({
  startDate, endDate = new Date().toISOString().slice(0, 10), windowDays = 7,
  apiKey = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL || "gemini-3.8-flash",
  fetchImpl = fetch, timeoutMs = 20000
} = {}) {
  if (!validIsoDate(endDate)) throw new Error("Invalid PIB current-affairs end date.");
  const from = startDate || (Number.isInteger(windowDays) && windowDays >= 1 && windowDays <= 14 ? addDays(endDate, -(windowDays - 1)) : "");
  if (!validIsoDate(from) || from > endDate) throw new Error("Invalid PIB current-affairs date window.");
  const spanDays = Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1;
  if (spanDays > 430) throw new Error("PIB current-affairs coverage window exceeds the 430-day safety limit.");
  if (!String(apiKey || "").trim()) throw new Error("Gemini is not configured for PIB-grounded current affairs.");
  if (!/^[A-Za-z0-9._-]{3,80}$/.test(String(model || ""))) throw new Error("Invalid Gemini model for PIB current-affairs search.");
  const releases = await searchPibRecent({ startDate: from, endDate, apiKey, model, fetchImpl, timeoutMs });
  return releases.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
}

/** Coverage periods are keyed by the IST month in which the daily bank is generated. */
export function currentAffairsCoverageForGenerationDate(generationDate) {
  if (!validIsoDate(generationDate)) throw new Error("Invalid current-affairs generation date.");
  const month = generationDate.slice(0, 7);
  const coverage = {
    "2026-12": ["2026-01-01", "2026-01-31"],
    "2027-01": ["2026-02-01", "2026-06-30"],
    "2027-02": ["2026-06-01", "2026-09-30"],
    "2027-03": ["2026-09-01", "2027-01-31"],
    "2027-04": ["2027-01-01", "2027-03-31"]
  };
  const range = coverage[month];
  if (!range) throw new Error(`No approved Current Affairs coverage period is configured for generation month ${month}.`);
  return { startDate: range[0], endDate: range[1], generationMonth: month };
}

export { safePibUrl, addDays, quarterKey };
