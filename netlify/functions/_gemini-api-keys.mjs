/**
 * Server-only Gemini API key rotation.
 * Configure GEMINI_API_KEY (primary) and GEMINI_API_KEY_BACKUP (backup).
 * Optional GEMINI_API_KEYS accepts a comma/newline-separated ordered list.
 * Never expose key values to browser code, logs, or API responses.
 */
export function getGeminiApiKeys(env = process.env) {
  const values = [env.GEMINI_API_KEY, env.GEMINI_API_KEY_BACKUP, ...String(env.GEMINI_API_KEYS || "").split(/[,\n\r]+/)];
  const seen = new Set();
  return values.map(value => String(value || "").trim())
    .filter(value => value && !/^YOUR_|^<|>$/.test(value))
    .filter(value => { if (seen.has(value)) return false; seen.add(value); return true; });
}
function shouldRotate(error) {
  const message = String(error?.message || error || "");
  const status = Number(error?.status || 0);
  const nested = Array.isArray(error?.failures) ? error.failures : [];
  if (nested.some(item => [400,401,403,408,429,500,502,503,504].includes(Number(item?.status)))) return true;
  return [400,401,403,408,429,500,502,503,504].includes(status) ||
    /API_KEY_INVALID|API key not valid|invalid api key|unauthorized|permission.?denied|quota|rate.?limit|temporar|timeout|unavailable/i.test(message);
}
export async function withGeminiApiKey(operation, { keys = getGeminiApiKeys(), label = "Gemini" } = {}) {
  if (!keys.length) throw new Error(`${label} is not configured. Set GEMINI_API_KEY and optionally GEMINI_API_KEY_BACKUP in Netlify environment variables.`);
  const failures = [];
  for (let index = 0; index < keys.length; index++) {
    try {
      const result = await operation(keys[index], index);
      return { value: result, keySlot: index === 0 ? "primary" : index === 1 ? "backup" : `key-${index + 1}` };
    } catch (error) {
      failures.push(error);
      if (!shouldRotate(error) || index === keys.length - 1) {
        if (failures.length > 1) {
          const finalError = new Error(`${label} failed after trying ${failures.length} configured API keys. Last error: ${String(error?.message || error).slice(0,500)}`);
          finalError.status = error?.status; finalError.code = error?.code;
          finalError.failures = failures.map(item => ({status:item?.status||0,message:String(item?.message||item).slice(0,300)}));
          throw finalError;
        }
        throw error;
      }
    }
  }
  throw failures[failures.length - 1] || new Error(`${label} failed.`);
}
