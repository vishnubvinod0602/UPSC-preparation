/** Server-side Google Gen AI SDK adapter with safe, account-isolated context caching.
 * Explicit cached-content resources are attempted only on Gemini 3.x models.
 * Gemini 4 models use stable-prefix implicit caching (best effort) instead.
 * Cache failures never block generation; raw credentials/context are never logged.
 */
import { createHash } from 'node:crypto';

const CACHE_TTL_SECONDS = 3600;
const MIN_EXPLICIT_CACHE_TOKENS = 4096;
const cacheEntries = new Map();
const stats = { sdkCalls: 0, explicitCacheHits: 0, explicitCacheCreates: 0, implicitCacheEligibleCalls: 0, cacheFallbacks: 0, cacheCreateFailures: 0, cachedInputTokens: 0, promptTokens: 0 };
let sdkPromise;
let sdkTestOverride;
const digest = value => createHash('sha256').update(String(value)).digest('hex');
const isGemini4 = model => /^gemini-4(?:[.-]|$)/i.test(String(model));
const isExplicitCacheCandidate = model => /^gemini-3(?:[.-]|$)/i.test(String(model));

async function getSdk() {
  if (sdkTestOverride !== undefined) return sdkTestOverride;
  sdkPromise ||= import('@google/genai').then(mod => mod.GoogleGenAI).catch(error => {
    // Keep local regression tests and emergency deployments functional when the
    // optional SDK package cannot be installed. Production deployments should
    // install the declared dependency and will use the SDK path above.
    if (error?.code === 'ERR_MODULE_NOT_FOUND' || /Cannot find package ['\"]@google\/genai/.test(String(error?.message || ''))) return null;
    throw error;
  });
  return sdkPromise;
}
async function generateWithRestFallback({ apiKey, model, contents, config, systemInstruction, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1000, timeoutMs));
  try {
    const { systemInstruction: configSystemInstruction, cachedContent, tools, ...generationConfig } = config || {};
    const body = { contents, generationConfig };
    const instruction = systemInstruction || configSystemInstruction;
    if (instruction) body.systemInstruction = typeof instruction === 'string' ? { parts: [{ text: instruction }] } : instruction;
    if (tools) body.tools = tools;
    // REST fallback deliberately skips explicit cache resources; generation is
    // still available and the SDK path remains preferred whenever installed.
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(String(payload?.error?.message || `Gemini REST fallback failed (HTTP ${response.status}).`).slice(0, 700));
      error.status = response.status; error.code = 'GEMINI_REST_FALLBACK_ERROR'; throw error;
    }
    const candidate = payload?.candidates?.[0] || null;
    return { output: String(candidate?.content?.parts?.map(part => part?.text || '').join('') || '').trim(), response: payload, candidates: payload?.candidates || [], candidate, groundingMetadata: candidate?.groundingMetadata || null, usage: rememberUsage(payload), cacheMode: 'uncached-rest-fallback' };
  } finally { clearTimeout(timer); }
}
function getStatus(error) {
  const status = Number(error?.status || error?.code || error?.response?.status || 0);
  return status >= 400 && status <= 599 ? status : 503;
}
function rememberUsage(response) {
  const usage = response?.usageMetadata || {};
  const prompt = Number(usage.promptTokenCount || 0);
  const cached = Number(usage.cachedContentTokenCount || 0);
  const output = Number(usage.candidatesTokenCount || usage.outputTokenCount || 0);
  const total = Number(usage.totalTokenCount || (prompt + output));
  stats.promptTokens += prompt;
  stats.cachedInputTokens += cached;
  return { promptTokens: prompt, outputTokens: output, totalTokens: total, cachedInputTokens: cached, cacheHit: cached > 0 };
}
async function getExplicitCache(ai, model, accountId, systemInstruction) {
  if (!systemInstruction || !isExplicitCacheCandidate(model)) return null;
  const key = `${accountId}:${model}:${digest(systemInstruction)}`;
  const current = cacheEntries.get(key);
  if (current && current.expiresAt > Date.now() + 30000) {
    stats.explicitCacheHits++;
    return current.name;
  }
  try {
    const count = await ai.models.countTokens({ model, contents: systemInstruction });
    const tokenCount = Number(count?.totalTokens || 0);
    if (tokenCount < MIN_EXPLICIT_CACHE_TOKENS) return null;
    const created = await ai.caches.create({
      model,
      config: {
        displayName: `upsc-context-${digest(key).slice(0, 12)}`,
        systemInstruction,
        ttl: `${CACHE_TTL_SECONDS}s`
      }
    });
    if (!created?.name) throw new Error('Gemini cache creation returned no resource name.');
    cacheEntries.set(key, { name: created.name, expiresAt: Date.now() + CACHE_TTL_SECONDS * 1000 });
    stats.explicitCacheCreates++;
    return created.name;
  } catch {
    stats.cacheCreateFailures++;
    stats.cacheFallbacks++;
    return null;
  }
}

export async function generateWithGeminiSdk({ apiKey, model, contents, config = {}, systemInstruction, timeoutMs = 55000, cache = true } = {}) {
  if (!String(apiKey || '').trim()) throw Object.assign(new Error('Gemini API key is missing.'), { status: 401 });
  const GoogleGenAI = await getSdk();
  if (!GoogleGenAI) return generateWithRestFallback({ apiKey: String(apiKey).trim(), model, contents, config, systemInstruction, timeoutMs });
  // Gemini API rejects manually configured deadlines below 10 seconds. Clamp SDK HTTP timeout to its documented minimum; callers still enforce their own shared generation budget.
  const sdkTimeoutMs = Math.max(10000, Number(timeoutMs) || 55000);
  const ai = new GoogleGenAI({ apiKey: String(apiKey).trim(), httpOptions: { timeout: sdkTimeoutMs } });
  const accountId = digest(apiKey).slice(0, 24);
  const effectiveConfig = { ...config };
  const stableContext = systemInstruction || config.systemInstruction;
  if (stableContext) effectiveConfig.systemInstruction = stableContext;

  if (cache && stableContext) {
    if (isGemini4(model)) {
      // Gemini 4 does not accept explicit cachedContents; stable prefixes enable implicit caching.
      stats.implicitCacheEligibleCalls++;
    } else if (isExplicitCacheCandidate(model)) {
      const cachedContent = await getExplicitCache(ai, model, accountId, stableContext);
      if (cachedContent) {
        effectiveConfig.cachedContent = cachedContent;
        delete effectiveConfig.systemInstruction; // system instruction is part of cached content.
      }
    }
  }

  try {
    stats.sdkCalls++;
    const response = await ai.models.generateContent({
      model,
      contents,
      config: effectiveConfig
    });
    const usage = rememberUsage(response);
    const candidates = response?.candidates || [];
    const candidate = candidates[0] || null;
    const output = String(response?.text || candidate?.content?.parts?.map(part => part?.text || '').join('') || '').trim();
    return {
      output,
      response,
      candidates,
      candidate,
      groundingMetadata: candidate?.groundingMetadata || null,
      usage,
      cacheMode: effectiveConfig.cachedContent ? 'explicit' : (isGemini4(model) && stableContext ? 'implicit-best-effort' : 'none')
    };
  } catch (error) {
    const status = getStatus(error);
    const wrapped = new Error(String(error?.message || 'Gemini SDK request failed.').slice(0, 700));
    wrapped.status = status;
    wrapped.code = error?.name === 'AbortError' ? 'GEMINI_SDK_TIMEOUT' : (error?.code || 'GEMINI_SDK_ERROR');
    throw wrapped;
  }
}

export function getGeminiSdkDiagnostics() {
  return {
    sdk: '@google/genai',
    cacheStrategy: 'Gemini 3.x explicit cache when stable context is >=4096 tokens; Gemini 4 stable-prefix implicit cache; uncached fallback',
    cacheTtlSeconds: CACHE_TTL_SECONDS,
    minimumExplicitCacheTokens: MIN_EXPLICIT_CACHE_TOKENS,
    activeWarmCacheResources: cacheEntries.size,
    ...stats,
    cachedInputTokenRatio: stats.promptTokens ? Number((stats.cachedInputTokens / stats.promptTokens).toFixed(4)) : 0
  };
}

/** Test seam: inject a fake SDK constructor, or null to force REST fallback. */
export function setGeminiSdkForTests(value) { sdkTestOverride = value; }
