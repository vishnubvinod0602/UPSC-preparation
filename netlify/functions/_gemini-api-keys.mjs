/**
 * Server-only Gemini credential pool.
 * Supports separate Google AI Studio accounts using ordered independent keys:
 * GEMINI_API_KEY (primary), GEMINI_API_KEY_BACKUP, GEMINI_API_KEYS, and
 * GEMINI_CSAT_API_KEY (legacy CSAT credential, also eligible for GS generation).
 * Optional labels: GEMINI_API_ACCOUNT_LABELS=Primary,Backup 1,Backup 2,...
 * Labels are descriptive only; account identity is not inferred from an API key.
 */
function cleanKey(value) {
  const key = String(value || "").trim();
  return key && !/^(?:YOUR_|<|>)/i.test(key) ? key : "";
}
function cleanLabel(value, fallback) {
  return String(value || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 64) || fallback;
}
export function getGeminiApiKeyEntries(env = process.env) {
  const labels = String(env.GEMINI_API_ACCOUNT_LABELS || "").split(/[,\n\r]+/).map(x => x.trim());
  const raw = [
    [env.GEMINI_API_KEY, "primary", "Primary AI Studio account"],
    [env.GEMINI_API_KEY_BACKUP, "backup-1", "Backup AI Studio account 1"],
    ...String(env.GEMINI_API_KEYS || "").split(/[,\n\r]+/).map((key, i) => [key, `backup-${i + 2}`, `Backup AI Studio account ${i + 2}`])
    , [env.GEMINI_CSAT_API_KEY, "csat-credential", "CSAT credential (shared GS fallback)"]
  ];
  const seen = new Set();
  const entries = [];
  for (const [value, keySlot, fallback] of raw) {
    const key = cleanKey(value);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    entries.push({ key, keySlot, accountLabel: cleanLabel(labels[entries.length], fallback) });
  }
  return entries;
}
export function getGeminiApiKeys(env = process.env) {
  return getGeminiApiKeyEntries(env).map(entry => entry.key);
}
function shouldRotate(error) {
  const message = String(error?.message || error || "");
  const status = Number(error?.status || 0);
  const nested = Array.isArray(error?.failures) ? error.failures : [];
  if (nested.some(item => [400, 401, 403, 408, 429, 500, 502, 503, 504].includes(Number(item?.status)))) return true;
  return [400, 401, 403, 408, 429, 500, 502, 503, 504].includes(status) ||
    /API_KEY_INVALID|API key not valid|invalid api key|unauthorized|permission.?denied|quota|rate.?limit|temporar|timeout|unavailable/i.test(message);
}
export async function withGeminiApiKey(operation, { keys, label = "Gemini", budgetMs = 0, deadline = 0, onAccountResult = null } = {}) {
  const entries = (keys === undefined ? getGeminiApiKeyEntries() : keys.map((item, index) =>
    typeof item === "string"
      ? { key: cleanKey(item), keySlot: index === 0 ? "primary" : index === 1 ? "backup-1" : `backup-${index}`, accountLabel: `AI Studio account ${index + 1}` }
      : { key: cleanKey(item?.key), keySlot: String(item?.keySlot || `account-${index + 1}`), accountLabel: cleanLabel(item?.accountLabel, `AI Studio account ${index + 1}`) }
  )).filter(item => item.key);
  if (!entries.length) throw new Error(`${label} is not configured. Set GEMINI_API_KEY, GEMINI_API_KEY_BACKUP and/or GEMINI_API_KEYS in Netlify environment variables.`);
  const failures = [];
  const sharedDeadline = Number(deadline) > 0 ? Number(deadline) : (Number(budgetMs) > 0 ? Date.now() + Number(budgetMs) : 0);
  for (let index = 0; index < entries.length; index++) {
    if (sharedDeadline && Date.now() >= sharedDeadline) {
      const timeout = new Error(`${label} exhausted its shared ${Math.ceil((Number(budgetMs) || 60000) / 1000)}-second deadline before another AI Studio account could be attempted.`);
      timeout.status = 504; timeout.code = "GEMINI_SHARED_DEADLINE_EXCEEDED";
      timeout.failures = failures.map(item => ({ accountSlot: item.accountSlot, status: item.status || 0, message: String(item.message || item).slice(0, 300) }));
      throw timeout;
    }
    const entry = entries[index];
    const accountStartedAt = Date.now();
    // Divide the remaining wall-clock budget fairly across the remaining
    // credentials. A slow first account must not consume the entire scheduler
    // window and prevent independent backup accounts from being attempted.
    const accountsRemaining = entries.length - index;
    const remainingMs = sharedDeadline ? Math.max(0, sharedDeadline - accountStartedAt) : 0;
    const perAccountMs = sharedDeadline
      ? Math.max(10000, Math.floor(remainingMs / Math.max(1, accountsRemaining)))
      : 0;
    const accountDeadline = sharedDeadline
      ? Math.min(sharedDeadline, accountStartedAt + perAccountMs)
      : 0;
    try {
      const result = await operation(entry.key, index, accountDeadline || sharedDeadline, {
        keySlot: entry.keySlot, accountLabel: entry.accountLabel, attempt: index + 1,
        totalAccounts: entries.length, accountDeadline, sharedDeadline
      });
      const accountResult = { keySlot: entry.keySlot, accountLabel: entry.accountLabel, status: 200, ok: true, durationMs: Date.now() - accountStartedAt, result };
      if (typeof onAccountResult === "function") Promise.resolve().then(() => onAccountResult(accountResult)).catch(logError => console.warn("[gemini-usage] success usage log failed:", String(logError?.message || logError).slice(0, 160)));
      return { value: result, keySlot: entry.keySlot, accountLabel: entry.accountLabel, attempts: index + 1, totalAccounts: entries.length,
        failedAccounts: failures.map(item => ({ accountSlot: item.accountSlot, status: item.status || 0 })) };
    } catch (error) {
      failures.push({ accountSlot: entry.keySlot, status: Number(error?.status || 0), message: String(error?.message || error).slice(0, 300) });
      if (typeof onAccountResult === "function") Promise.resolve().then(() => onAccountResult({ keySlot: entry.keySlot, accountLabel: entry.accountLabel, status: Number(error?.status || 0), durationMs: Date.now() - accountStartedAt, ok: false, error: String(error?.message || error).slice(0, 300), usage: null })).catch(logError => console.warn("[gemini-usage] failure usage log failed:", String(logError?.message || logError).slice(0, 160)));
      if (!shouldRotate(error) || index === entries.length - 1) {
        if (failures.length > 1) {
          const finalError = new Error(`${label} failed after trying ${failures.length} independent AI Studio account(s). Last error: ${String(error?.message || error).slice(0, 500)}`);
          finalError.status = error?.status; finalError.code = error?.code; finalError.failures = failures; throw finalError;
        }
        throw error;
      }
    }
  }
  throw new Error(`${label} failed after exhausting configured AI Studio accounts.`);
}
