/**
 * Apps Script endpoint configuration.
 * The endpoint is supplied only through Netlify's APPS_SCRIPT_URL environment
 * variable. Never commit the deployment URL or any credential to source control.
 */
function cleanCandidate(value) {
  return String(value || "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();
}

export function validateAppsScriptUrl(value) {
  const candidate = cleanCandidate(value);
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, reason: candidate ? "not_absolute_url" : "missing", hostname: "", pathname: "" };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const allowedHost = hostname === "script.google.com" || hostname === "script.googleusercontent.com";
  const validPath = /^\/macros\/s\/[^/]+\/exec\/?$/.test(parsed.pathname);

  if (parsed.protocol !== "https:") return { valid: false, reason: "https_required", hostname, pathname: parsed.pathname };
  if (!allowedHost) return { valid: false, reason: "google_apps_script_host_required", hostname, pathname: parsed.pathname };
  if (!validPath) return { valid: false, reason: "deployed_exec_path_required", hostname, pathname: parsed.pathname };
  if (parsed.search || parsed.hash) return { valid: false, reason: "query_or_fragment_not_allowed", hostname, pathname: parsed.pathname };

  return { valid: true, reason: "valid", hostname, pathname: parsed.pathname, url: candidate };
}

export function getAppsScriptConfig() {
  const configuredValue = cleanCandidate(process.env.APPS_SCRIPT_URL);
  const validation = validateAppsScriptUrl(configuredValue);
  if (!validation.valid) {
    throw new Error(`[Apps Script configuration] APPS_SCRIPT_URL is missing or invalid (${validation.reason}). Set the deployed Google Apps Script Web App /exec URL in Netlify environment variables.`);
  }
  return { url: validation.url, source: "netlify-environment", validation };
}

export function getAppsScriptSecret() {
  const secret = String(process.env.NETLIFY_API_SECRET || "").trim();
  if (secret.length < 32) {
    throw new Error("[Apps Script configuration] NETLIFY_API_SECRET must contain at least 32 characters.");
  }
  return secret;
}
