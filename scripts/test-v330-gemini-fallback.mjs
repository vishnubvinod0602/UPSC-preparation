import assert from 'node:assert/strict';
import { generateWithGeminiSdk, getGeminiSdkDiagnostics, setGeminiSdkForTests } from '../netlify/functions/_gemini-sdk.mjs';

const originalFetch = globalThis.fetch;
let calls = 0;
setGeminiSdkForTests(null);
globalThis.fetch = async (url, init) => {
  calls++;
  assert.match(String(url), /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-test:generateContent/);
  assert.equal(init.method, 'POST');
  const body = JSON.parse(init.body);
  assert.ok(body.contents);
  assert.ok(body.generationConfig);
  return new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: '{"ok":true}' }] }, groundingMetadata: { groundingChunks: [] } }],
    usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 4 }
  }), { status: 200, headers: { 'content-type': 'application/json' } });
};
try {
  const result = await generateWithGeminiSdk({
    apiKey: 'test-key', model: 'gemini-test',
    contents: [{ role: 'user', parts: [{ text: 'test' }] }],
    config: { responseMimeType: 'application/json', maxOutputTokens: 100 },
    systemInstruction: 'stable test instruction', timeoutMs: 2000, cache: false
  });
  assert.equal(calls, 1);
  assert.equal(result.output, '{"ok":true}');
  assert.equal(result.cacheMode, 'uncached-rest-fallback');
  assert.equal(result.usage.promptTokens, 20);
  assert.equal(getGeminiSdkDiagnostics().sdk, '@google/genai');
  console.log('v330 missing-SDK REST fallback regression passed');
// The Google GenAI API rejects manually configured deadlines below 10 seconds.
let observedSdkTimeout = 0;
class FakeGoogleGenAI {
  constructor(options) { observedSdkTimeout = options?.httpOptions?.timeout || 0; this.models = { generateContent: async () => ({ text: '{"sdk":true}', candidates: [{ content: { parts: [{ text: '{"sdk":true}' }] } }], usageMetadata: {} }) };
    this.caches = { create: async () => ({ name: 'test-cache' }) };
  }
}
try {
  setGeminiSdkForTests(FakeGoogleGenAI);
  const sdkResult = await generateWithGeminiSdk({ apiKey: 'test-key', model: 'gemini-4-test', contents: [{ role: 'user', parts: [{ text: 'test' }] }], timeoutMs: 2000, cache: false });
  assert.equal(sdkResult.output, '{"sdk":true}');
  assert.ok(observedSdkTimeout >= 10000, `SDK timeout must be at least 10000ms (received ${observedSdkTimeout})`);
} finally {
  setGeminiSdkForTests(null);
}

} finally {
  globalThis.fetch = originalFetch;
  setGeminiSdkForTests(undefined);
}
