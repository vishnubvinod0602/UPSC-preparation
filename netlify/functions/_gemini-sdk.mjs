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
const digest = value => createHash('sha256').update(String(value)).digest('hex');
const isGemini4 = model => /^gemini-4(?:[.-]|$)/i.test(String(model));
const isExplicitCacheCandidate = model => /^gemini-3(?:[.-]|$)/i.test(String(model));

async function getSdk() {
  sdkPromise ||= import('@google/genai').then(mod => mod.GoogleGenAI);
  return sdkPromise;
}
function getStatus(error) {
  const status = Number(error?.status || error?.code || error?.response?.status || 0);
  return status >= 400 && status <= 599 ? status : 503;
}
function rememberUsage(response) {
  const usage = response?.usageMetadata || {};
  const prompt = Number(usage.promptTokenCount || 0);
  const cached = Number(usage.cachedContentTokenCount || 0);
  stats.promptTokens += prompt;
  stats.cachedInputTokens += cached;
  return { promptTokens: prompt, cachedInputTokens: cached, cacheHit: cached > 0 };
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
  const ai = new GoogleGenAI({ apiKey: String(apiKey).trim(), httpOptions: { timeout: Math.max(1000, timeoutMs) } });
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
