/**
 * Production-pinned Apps Script endpoint resolver.
 *
 * This project has one approved Apps Script deployment URL. The Netlify
 * environment variable is retained for deployment visibility/compatibility,
 * but it cannot silently redirect production traffic to a different script.
 * To migrate deployments, update PINNED_APPS_SCRIPT_URL deliberately and
 * redeploy this project.
 */
export const PINNED_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxOhgLIYdJ69ysYPkf-Sp5DYxf_y2CMLG5ixqgsLltTI47f4inqio1wQqxblXlTm74/exec";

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

  return { valid: true, reason: "valid", hostname, pathname: parsed.pathname, url: candidate };
}

export function getAppsScriptConfig() {
  const pinned = validateAppsScriptUrl(PINNED_APPS_SCRIPT_URL);
  if (!pinned.valid) throw new Error("The pinned Apps Script Web App URL is invalid.");

  const configuredValue = cleanCandidate(process.env.APPS_SCRIPT_URL);
  const configured = configuredValue ? validateAppsScriptUrl(configuredValue) : null;
  const matchesPinned = !!(configured && configured.valid && configured.url === pinned.url);

  if (configuredValue && !matchesPinned) {
    console.warn(
      "[Apps Script configuration] APPS_SCRIPT_URL does not exactly match the approved production deployment; using the pinned URL."
    );
  }

  return {
    url: pinned.url,
    source: "pinned-production-deployment",
    configuredUrlPresent: !!configuredValue,
    configuredUrlValid: matchesPinned,
    validation: configured || { valid: false, reason: "not_set", hostname: "", pathname: "" }
  };
}

export function getAppsScriptSecret() {
  const secret = String(process.env.NETLIFY_API_SECRET || "").trim();
  if (secret.length < 32) {
    throw new Error("[Apps Script configuration] NETLIFY_API_SECRET must contain at least 32 characters.");
  }
  return secret;
}
